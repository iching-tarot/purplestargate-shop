import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// 前台及後台登入用（受 RLS 保護，安全）
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 後端 API / Webhook 專用（有寫入訂單權限，切勿在前端匯入）
export function getServiceSupabase() {
  return createClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

