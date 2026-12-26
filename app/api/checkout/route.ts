import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getServiceSupabase } from '@/lib/supabase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia' as any,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      items,
      customerName,
      customerEmail,
      customerPhone,
      deliveryMethod,
      shippingAddress,
    } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: '購物車不能為空' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 1. 由資料庫安全讀取真實產品價錢
    const productIds = items.map((i: { id: string }) => i.id);
    const { data: dbProducts, error: prodErr } = await supabase
      .from('products')
      .select('id, title, price_hkd')
      .in('id', productIds);

    if (prodErr || !dbProducts || dbProducts.length === 0) {
      return NextResponse.json({ error: '找不到相關產品資料' }, { status: 400 });
    }

    // 2. 讀取最新運費設定
    const { data: settings } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .single();

    const shippingFeeHkd =
      deliveryMethod === 'sf_express' ? Number(settings?.shipping_fee || 0) : 0;

    // 3. 組合 Stripe 付款項目及計算小計
    let subtotalHkd = 0;
    const orderItems: { title: string; price: number; qty: number }[] = [];

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map(
      (reqItem: { id: string; qty: number }) => {
        const dbProduct = dbProducts.find((p) => p.id === reqItem.id);
        if (!dbProduct) throw new Error('無效的產品項目');
        const qty = Math.max(1, Math.floor(Number(reqItem.qty) || 1));
        subtotalHkd += dbProduct.price_hkd * qty;
        orderItems.push({
          title: dbProduct.title,
          price: dbProduct.price_hkd,
          qty,
        });

        return {
          price_data: {
            currency: 'hkd',
            product_data: { name: dbProduct.title },
            unit_amount: dbProduct.price_hkd * 100, // Stripe 以仙計算
          },
          quantity: qty,
        };
      }
    );

    if (shippingFeeHkd > 0) {
      lineItems.push({
        price_data: {
          currency: 'hkd',
          product_data: {
            name: settings?.shipping_label || '順豐寄送運費',
          },
          unit_amount: shippingFeeHkd * 100,
        },
        quantity: 1,
      });
    }

    // 4. 預先建立待付款訂單編號 (存入 Supabase)
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(100 + Math.random() * 900);
    const orderNumber = `PSG-${dateStr}-${rand}`;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.purplestargate.com';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail,
      line_items: lineItems,
      success_url: `${siteUrl}/product/success?order=${orderNumber}&method=${deliveryMethod}`,
      cancel_url: `${siteUrl}/product`,
      metadata: {
        order_number: orderNumber,
        delivery_method: deliveryMethod,
      },
    });

    // 將訂單先寫入資料庫（狀態：pending）
    await supabase.from('orders').insert({
      order_number: orderNumber,
      stripe_session_id: session.id,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      delivery_method: deliveryMethod,
      shipping_address: shippingAddress,
      items: orderItems,
      subtotal_hkd: subtotalHkd,
      shipping_fee_hkd: shippingFeeHkd,
      total_hkd: subtotalHkd + shippingFeeHkd,
      payment_status: 'pending',
      fulfillment_status: 'pending',
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Checkout API Error:', err);
    return NextResponse.json(
      { error: err.message || '建立結帳失敗' },
      { status: 500 }
    );
  }
}

