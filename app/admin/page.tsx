'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { LogOut, Package, Settings as SettingsIcon, Save } from 'lucide-react';

export default function AdminPage() {
  const supabase = useMemo(
    () =>
      createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<'orders' | 'settings'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [settings, setSettings] = useState({
    shipping_fee: 0,
    shipping_label: '包順豐站 / 順豐智能櫃寄送',
    pickup_enabled: true,
    whatsapp_number: '85293792716',
  });
  const [saveMsg, setSaveMsg] = useState('');

  const loadAdminData = async () => {
    const [{ data: ordersData }, { data: settingsData }] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('store_settings').select('*').eq('id', 1).single(),
    ]);
    if (ordersData) setOrders(ordersData);
    if (settingsData) setSettings(settingsData);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session) loadAdminData();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) loadAdminData();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError('電郵或密碼錯誤');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const updateOrderStatus = async (
    orderId: string,
    fulfillment_status: string,
    tracking_number: string
  ) => {
    await supabase
      .from('orders')
      .update({ fulfillment_status, tracking_number })
      .eq('id', orderId);
    loadAdminData();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg('');
    const { error } = await supabase
      .from('store_settings')
      .update({
        shipping_fee: Number(settings.shipping_fee),
        shipping_label: settings.shipping_label,
        pickup_enabled: settings.pickup_enabled,
        whatsapp_number: settings.whatsapp_number,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    setSaveMsg(error ? '儲存失敗：' + error.message : '已儲存！前台將於 1 分鐘內自動更新。');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF8E7]">
        載入中...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FDF8E7] px-4 text-[#3D3126]">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-[#EAE0C3] bg-[#FFFDF6] p-8 shadow-sm"
        >
          <h1 className="text-center text-xl font-bold">商店管理後台登入</h1>
          <input
            type="email"
            required
            placeholder="管理員電郵"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[#DED2B3] px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            placeholder="密碼"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-[#DED2B3] px-3 py-2 text-sm"
          />
          {loginError && <p className="text-xs text-red-600">{loginError}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-[#C88A2E] py-2.5 text-sm font-semibold text-white hover:bg-[#B27722]"
          >
            安全登入
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF8E7] p-4 text-[#3D3126] md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DAC0] pb-4">
          <h1 className="text-2xl font-bold">Purple Stargate 訂單管理後台</h1>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-[#DED2B3] bg-white px-4 py-2 text-sm hover:bg-[#FAF3DC]"
          >
            <LogOut className="h-4 w-4" /> 登出
          </button>
        </div>

        <div className="mb-6 flex gap-2">
          <button
            onClick={() => setTab('orders')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
              tab === 'orders'
                ? 'bg-[#4A3B2C] text-white'
                : 'border border-[#E5DAC0] bg-[#FFFDF6]'
            }`}
          >
            <Package className="h-4 w-4" /> 訂單列表 ({orders.length})
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
              tab === 'settings'
                ? 'bg-[#4A3B2C] text-white'
                : 'border border-[#E5DAC0] bg-[#FFFDF6]'
            }`}
          >
            <SettingsIcon className="h-4 w-4" /> 運費與自取設定
          </button>
        </div>

        {tab === 'orders' ? (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-xl bg-[#FFFDF6] p-8 text-center text-sm text-[#7B6955]">
                暫時未有訂單紀錄
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-[#EAE0C3] bg-[#FFFDF6] p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E7CD] pb-3">
                    <div>
                      <span className="font-bold text-[#9E6A1E]">{order.order_number}</span>
                      <span className="ml-3 text-xs text-[#7B6955]">
                        {new Date(order.created_at).toLocaleString('zh-HK')}
                      </span>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <span
                        className={`rounded-full px-3 py-1 font-medium ${
                          order.payment_status === 'paid'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {order.payment_status === 'paid' ? '已付款' : '待付款'}
                      </span>
                      <span className="rounded-full bg-[#FAF3DC] px-3 py-1 font-medium">
                        {order.delivery_method === 'pickup' ? '到店自取' : '順豐寄送'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="space-y-1 text-sm">
                      <p><strong>姓名：</strong>{order.customer_name}</p>
                      <p><strong>電話：</strong>{order.customer_phone}</p>
                      <p><strong>電郵：</strong>{order.customer_email}</p>
                      <p><strong>地址／點碼：</strong>{order.shipping_address}</p>
                    </div>
                    <div className="text-sm">
                      <p className="font-semibold">購買項目：</p>
                      <ul className="mt-1 list-disc pl-5 text-[#5C4B3B]">
                        {(order.items as any[])?.map((i, idx) => (
                          <li key={idx}>
                            {i.title} × {i.qty} (HK${i.price * i.qty})
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 font-bold">總額：HK${order.total_hkd}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0E7CD] pt-3 text-sm">
                    <select
                      defaultValue={order.fulfillment_status}
                      id={`status-${order.id}`}
                      className="rounded-lg border border-[#DED2B3] bg-white px-3 py-1.5"
                    >
                      <option value="pending">待處理</option>
                      <option value="shipped">已出貨</option>
                      <option value="picked_up">已自取</option>
                    </select>
                    <input
                      type="text"
                      id={`track-${order.id}`}
                      defaultValue={order.tracking_number || ''}
                      placeholder="順豐單號（選填）"
                      className="rounded-lg border border-[#DED2B3] bg-white px-3 py-1.5"
                    />
                    <button
                      onClick={() => {
                        const s = (document.getElementById(`status-${order.id}`) as HTMLSelectElement).value;
                        const t = (document.getElementById(`track-${order.id}`) as HTMLInputElement).value;
                        updateOrderStatus(order.id, s, t);
                      }}
                      className="rounded-lg bg-[#C88A2E] px-4 py-1.5 text-white hover:bg-[#B27722]"
                    >
                      更新狀態
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <form
            onSubmit={saveSettings}
            className="max-w-lg space-y-4 rounded-xl border border-[#EAE0C3] bg-[#FFFDF6] p-6"
          >
            <div>
              <label className="mb-1 block text-sm font-medium">寄送運費 (HK$，0 為免運費)</label>
              <input
                type="number"
                value={settings.shipping_fee}
                onChange={(e) => setSettings({ ...settings, shipping_fee: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#DED2B3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">前台寄送說明文字</label>
              <input
                type="text"
                value={settings.shipping_label}
                onChange={(e) => setSettings({ ...settings, shipping_label: e.target.value })}
                className="w-full rounded-lg border border-[#DED2B3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">WhatsApp 預約號碼（加區號 852）</label>
              <input
                type="text"
                value={settings.whatsapp_number}
                onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                className="w-full rounded-lg border border-[#DED2B3] px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.pickup_enabled}
                onChange={(e) => setSettings({ ...settings, pickup_enabled: e.target.checked })}
              />
              開放客人選擇「到店自取」
            </label>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-[#C88A2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B27722]"
            >
              <Save className="h-4 w-4" /> 儲存設定
            </button>
            {saveMsg && <p className="text-sm text-green-700">{saveMsg}</p>}
          </form>
        )}
      </div>
    </div>
  );
}

