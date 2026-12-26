import Link from 'next/link';
import { CheckCircle, MessageCircle } from 'lucide-react';

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; method?: string }>;
}) {
  const params = await searchParams;
  const orderNumber = params.order || '';
  const isPickup = params.method === 'pickup';

  const whatsappUrl = `https://wa.me/85293792716?text=${encodeURIComponent(
    `你好，我已喺 Purple Stargate 完成付款，訂單編號：${orderNumber}，想預約到店自取時間。`
  )}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDF8E7] px-4 text-[#3D3126]">
      <div className="w-full max-w-md rounded-2xl border border-[#EAE0C3] bg-[#FFFDF6] p-8 text-center shadow-sm">
        <CheckCircle className="mx-auto mb-4 h-12 w-12 text-[#2E7D32]" />
        <h1 className="text-2xl font-bold">付款成功，感謝支持！</h1>
        <p className="mt-2 text-sm text-[#665646]">
          訂單編號：<strong className="text-[#3D3126]">{orderNumber}</strong>
        </p>
        <p className="mt-3 text-sm text-[#665646]">
          確認電郵已發送至你的信箱，我們亦已收到通知安排處理。
        </p>

        {isPickup && (
          <div className="mt-6 rounded-xl bg-[#FAF3DC] p-4 text-sm">
            <p className="mb-3 font-medium">你選擇了「到店自取」，請聯絡我們預約時間：</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 font-medium text-white hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp 預約自取 (9379 2716)
            </a>
          </div>
        )}

        <Link
          href="/product"
          className="mt-6 inline-block rounded-lg border border-[#DED2B3] px-5 py-2 text-sm text-[#5C4B3B] hover:bg-[#FAF3DC]"
        >
          返回精品店
        </Link>
      </div>
    </div>
  );
}

