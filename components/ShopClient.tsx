'use client';

import React, { useState, useMemo } from 'react';
import { ShoppingBag, X, Plus, Minus, Truck, Store, MessageCircle } from 'lucide-react';

type Product = {
  id: string;
  slug: string;
  title: string;
  author: string | null;
  category: string;
  price_hkd: number;
  description: string | null;
  image_url: string | null;
};

type Settings = {
  shipping_fee: number;
  shipping_label: string;
  pickup_enabled: boolean;
  whatsapp_number: string;
};

type CartItem = Product & { qty: number };

export default function ShopClient({
  products,
  settings,
}: {
  products: Product[];
  settings: Settings;
}) {
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // 結帳表單狀態
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'sf_express' | 'pickup'>('sf_express');
  const [shippingAddress, setShippingAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filteredProducts =
    selectedCategory === '全部'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price_hkd * item.qty, 0);
  const shippingFee = deliveryMethod === 'sf_express' ? Number(settings.shipping_fee || 0) : 0;
  const total = subtotal + shippingFee;
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const whatsappLink = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
    '你好，我想查詢或預約到店自取易經塔羅 / 紫微斗數產品。'
  )}`;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) return setErrorMsg('購物車暫時空空如也');
    if (deliveryMethod === 'sf_express' && !shippingAddress.trim()) {
      return setErrorMsg('請填寫順豐站 / 順豐智能櫃編號或詳細收件地址');
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((i) => ({ id: i.id, qty: i.qty })),
          customerName,
          customerEmail,
          customerPhone,
          deliveryMethod,
          shippingAddress: deliveryMethod === 'sf_express' ? shippingAddress : '到店自取（WhatsApp預約）',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || '未能建立付款連結，請稍後再試');
      }
      window.location.href = data.url;
    } catch (err: any) {
      setErrorMsg(err.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF8E7] text-[#3D3126]">
      {/* 頂部導覽列 */}
      <header className="sticky top-0 z-30 border-b border-[#E9DFC0] bg-[#FDF8E7]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-wide text-[#4A3B2C]">
              易經塔羅．紫微斗數精品店
            </h1>
            <p className="text-xs text-[#7B6955]">
              {settings.shipping_label} · 支援到店自取
            </p>
          </div>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 rounded-full bg-[#C88A2E] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#B27722]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>購物車</span>
            {totalCount > 0 && (
              <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#B27722]">
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* 主要內容 */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* 分類篩選 */}
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-5 py-2 text-sm transition ${
                selectedCategory === cat
                  ? 'bg-[#4A3B2C] text-[#FDF8E7] font-medium'
                  : 'border border-[#E2D6B5] bg-[#FAF3DC] text-[#5C4B3B] hover:bg-[#F3E8C8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 產品卡片網格 */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="flex flex-col justify-between rounded-2xl border border-[#EAE0C3] bg-[#FFFDF6] p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <div className="mb-4 flex h-48 items-center justify-center overflow-hidden rounded-xl bg-[#FAF3DC]">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.title}
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <span className="text-sm text-[#9C8B74]">{product.category}</span>
                  )}
                </div>
                <span className="inline-block rounded-md bg-[#F4E9C9] px-2.5 py-0.5 text-xs text-[#6E5A43]">
                  {product.category}
                </span>
                <h2 className="mt-2 text-lg font-semibold leading-snug text-[#3D3126]">
                  {product.title}
                </h2>
                {product.author && (
                  <p className="mt-1 text-xs text-[#7B6955]">作者：{product.author}</p>
                )}
                {product.description && (
                  <p className="mt-2 text-sm leading-relaxed text-[#665646]">
                    {product.description}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#F0E7CD] pt-4">
                <span className="text-lg font-bold text-[#9E6A1E]">
                  HK${product.price_hkd}
                </span>
                <button
                  onClick={() => addToCart(product)}
                  className="rounded-lg bg-[#C88A2E] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#B27722]"
                >
                  加入購物車
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* SEO / GEO 常見問題 FAQ 區塊 */}
        <section className="mt-16 rounded-2xl border border-[#EAE0C3] bg-[#FAF3DC] p-6 md:p-8">
          <h2 className="mb-4 text-xl font-bold text-[#4A3B2C]">常見問題 (FAQ)</h2>
          <div className="space-y-4 text-sm text-[#5C4B3B]">
            <div>
              <h3 className="font-semibold text-[#3D3126]">1. 運費及送貨方式如何計算？</h3>
              <p className="mt-1">
                目前設定：{settings.shipping_label}
                {shippingFee === 0 ? '（免運費）' : `（HK$${shippingFee}）`}
                。請於結帳時填寫順豐站／順豐智能櫃編號或詳細收件地址。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#3D3126]">2. 可以到店自取嗎？</h3>
              <p className="mt-1">
                可以！請在購物車選擇「到店自取」，完成付款後可點擊 WhatsApp 按鈕與負責人預約取貨時間。
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#3D3126]">3. 付款後多久會安排出貨？</h3>
              <p className="mt-1">
                收到訂單及付款確認後，系統會即時以電郵通知我們，一般於三個工作天內寄出。
              </p>
            </div>
          </div>
          <div className="mt-6">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp 查詢／預約自取 (9379 2716)
            </a>
          </div>
        </section>
      </main>

      {/* 右側滑出式購物車抽屜 */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
          <div className="flex h-full w-full max-w-md flex-col bg-[#FFFDF6] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAE0C3] px-5 py-4">
              <h2 className="text-lg font-bold text-[#3D3126]">我的購物車 ({totalCount})</h2>
              <button
                onClick={() => setIsCartOpen(false)}
                className="rounded-full p-1 hover:bg-[#FAF3DC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#8C7A65]">
                  尚未加入任何產品
                </p>
              ) : (
                <>
                  <ul className="space-y-4">
                    {cart.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-[#EFE6CA] bg-[#FAF3DC]/50 p-3"
                      >
                        <div className="pr-3">
                          <p className="text-sm font-semibold">{item.title}</p>
                          <p className="text-xs text-[#9E6A1E]">
                            HK${item.price_hkd} × {item.qty}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="rounded border border-[#DFD2AE] bg-white p-1"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-sm">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="rounded border border-[#DFD2AE] bg-white p-1"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* 結帳資料表單 */}
                  <form id="checkout-form" onSubmit={handleCheckout} className="mt-6 space-y-4 border-t border-[#EAE0C3] pt-5">
                    <h3 className="font-semibold text-[#3D3126]">收件及聯絡資料</h3>

                    <input
                      type="text"
                      required
                      placeholder="姓名 *"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-lg border border-[#DED2B3] bg-white px-3 py-2 text-sm focus:border-[#C88A2E] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      placeholder="電郵地址（接收確認信）*"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#DED2B3] bg-white px-3 py-2 text-sm focus:border-[#C88A2E] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="聯絡電話 / WhatsApp *"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full rounded-lg border border-[#DED2B3] bg-white px-3 py-2 text-sm focus:border-[#C88A2E] focus:outline-none"
                    />

                    {/* 取貨方式選擇 */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('sf_express')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-sm ${
                          deliveryMethod === 'sf_express'
                            ? 'border-[#C88A2E] bg-[#FAF3DC] font-semibold text-[#3D3126]'
                            : 'border-[#E5DAC0] bg-white text-[#7B6955]'
                        }`}
                      >
                        <Truck className="h-4 w-4" /> 順豐寄送
                      </button>
                      {settings.pickup_enabled && (
                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('pickup')}
                          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-sm ${
                            deliveryMethod === 'pickup'
                              ? 'border-[#C88A2E] bg-[#FAF3DC] font-semibold text-[#3D3126]'
                              : 'border-[#E5DAC0] bg-white text-[#7B6955]'
                          }`}
                        >
                          <Store className="h-4 w-4" /> 到店自取
                        </button>
                      )}
                    </div>

                    {deliveryMethod === 'sf_express' ? (
                      <textarea
                        required
                        rows={2}
                        placeholder="請輸入順豐站／順豐智能櫃點碼（如 H852M...）或詳細寄送地址 *"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        className="w-full rounded-lg border border-[#DED2B3] bg-white px-3 py-2 text-sm focus:border-[#C88A2E] focus:outline-none"
                      />
                    ) : (
                      <div className="rounded-lg bg-[#FAF3DC] p-3 text-xs text-[#5C4B3B]">
                        <p className="mb-2">選擇到店自取免運費。落單付款後，請按以下按鈕預約取貨時間：</p>
                        <a
                          href={whatsappLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#25D366] px-3 py-1.5 font-medium text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp 預約 (9379 2716)
                        </a>
                      </div>
                    )}

                    {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#EAE0C3] bg-[#FAF3DC]/60 px-5 py-4">
                <div className="mb-3 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>小計</span>
                    <span>HK${subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>運費</span>
                    <span>{shippingFee === 0 ? '免運費' : `HK$${shippingFee}`}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E2D6B5] pt-2 text-base font-bold text-[#3D3126]">
                    <span>總計</span>
                    <span>HK${total}</span>
                  </div>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-[#C88A2E] py-3 text-sm font-bold text-white transition hover:bg-[#B27722] disabled:opacity-60"
                >
                  {isSubmitting ? '正前往 Stripe 付款...' : `前往付款 HK$${total}`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

