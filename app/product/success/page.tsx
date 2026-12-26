'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');

  return (
    <main className="min-h-screen bg-[#FDF8E7] px-4 py-16 text-[#3D3126]">
      <div className="mx-auto max-w-xl rounded-2xl border border-[#EAE0C3] bg-[#FFFDF6] p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#4A3B2C]">付款已確認，多謝惠顧</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#6B5A48]">
          系統已收到你嘅訂單，通知電郵會盡快發送；如選擇到店自取，可透過 WhatsApp 預約時間。
        </p>
        {sessionId && (
          <p className="mt-4 break-all rounded-lg bg-[#FAF3DC] px-3 py-2 text-xs text-[#7B6955]">
            參考編號：{sessionId}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/product"
            className="rounded-lg bg-[#C88A2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B27722]"
          >
            返回商店首頁
          </Link>
          <a
            href="https://wa.me/85293792716"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[#DED2B3] bg-white px-5 py-2.5 text-sm font-medium text-[#3D3126] hover:bg-[#FAF3DC]"
          >
            WhatsApp 預約自取
          </a>
        </div>
      </div>
    </main>
  );
}

export default function ProductSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FDF8E7] text-[#3D3126]">
          載入訂單確認中...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}

