import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { Resend } from 'resend';
import { getServiceSupabase } from '@/lib/supabase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia' as any,
});
const resend = new Resend(process.env.RESEND_API_KEY!);

export async function POST(req: Request) {
  const payload = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      payload,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature error:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const supabase = getServiceSupabase();

    // 1. 更新訂單為已付款
    const { data: order } = await supabase
      .from('orders')
      .update({ payment_status: 'paid' })
      .eq('stripe_session_id', session.id)
      .select()
      .single();

    if (order) {
      const itemsHtml = (order.items as { title: string; price: number; qty: number }[])
        .map(
          (i) =>
            `<li>${i.title} × ${i.qty} — <strong>HK$${i.price * i.qty}</strong></li>`
        )
        .join('');

      const deliveryLabel =
        order.delivery_method === 'pickup' ? '到店自取（需 WhatsApp 預約）' : '順豐寄送';

      const fromEmail =
        process.env.RESEND_FROM_EMAIL || 'Purple Stargate <orders@purplestargate.com>';
      const adminEmail =
        process.env.ADMIN_NOTIFY_EMAIL || 'iching.tarot.online@gmail.com';

      // 2. 即時通知你／客戶安排出貨
      await resend.emails.send({
        from: fromEmail,
        to: adminEmail,
        subject: `【新訂單通知】${order.order_number} — HK$${order.total_hkd} (${order.customer_name})`,
        html: `
          <div style="font-family: sans-serif; color: #3D3126; max-width: 600px;">
            <h2 style="color: #9E6A1E;">收到新付款訂單！</h2>
            <p><strong>訂單編號：</strong>${order.order_number}</p>
            <p><strong>客人姓名：</strong>${order.customer_name}</p>
            <p><strong>聯絡電話：</strong>${order.customer_phone}</p>
            <p><strong>客人電郵：</strong>${order.customer_email}</p>
            <p><strong>取貨方式：</strong>${deliveryLabel}</p>
            <p><strong>寄送地址／備註：</strong>${order.shipping_address}</p>
            <hr />
            <h3>購買產品：</h3>
            <ul>${itemsHtml}</ul>
            <p><strong>總金額：</strong>HK$${order.total_hkd}</p>
            <p style="font-size: 12px; color: #777;">請登入管理後台查閱並更新出貨狀態。</p>
          </div>
        `,
      });

      // 3. 寄送確認收據畀客人
      const pickupNote =
        order.delivery_method === 'pickup'
          ? `<p style="background:#FAF3DC;padding:12px;border-radius:8px;">
               你已選擇<strong>到店自取</strong>，請按此聯絡負責人預約時間：
               <a href="https://wa.me/85293792716?text=${encodeURIComponent(
                 `你好，我已完成付款，訂單編號：${order.order_number}，想預約到店自取。`
               )}" style="color:#16a34a;font-weight:bold;">WhatsApp 9379 2716</a>
             </p>`
          : `<p>我們會於收到訂單後三個工作天內安排順豐寄出至：<strong>${order.shipping_address}</strong>。</p>`;

      await resend.emails.send({
        from: fromEmail,
        to: order.customer_email,
        subject: `訂單確認 ${order.order_number} | Purple Stargate`,
        html: `
          <div style="font-family: sans-serif; color: #3D3126; max-width: 600px;">
            <h2 style="color: #9E6A1E;">感謝你的購買！</h2>
            <p>Hi ${order.customer_name}，我們已收到你的付款，訂單編號為 <strong>${order.order_number}</strong>。</p>
            <ul>${itemsHtml}</ul>
            <p><strong>已付總額：</strong>HK$${order.total_hkd}</p>
            ${pickupNote}
            <p style="font-size: 12px; color: #777; margin-top: 24px;">如有任何查詢，歡迎 WhatsApp 9379 2716。</p>
          </div>
        `,
      });
    }
  }

  return NextResponse.json({ received: true });
}

