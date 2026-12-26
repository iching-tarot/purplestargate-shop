import type { Metadata } from 'next';
import React from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Purple Stargate | 易經塔羅、書籍與命理工具',
  description:
    'Purple Stargate 官方商店，提供書籍、牌卡套裝與命理軟件，支援順豐寄送及到店自取預約。',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-HK">
      <body className="min-h-screen bg-[#FDF8E7] text-[#3D3126] antialiased">
        {children}
      </body>
    </html>
  );
}

