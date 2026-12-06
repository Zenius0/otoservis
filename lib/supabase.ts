import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** Ortam değişkenleri yoksa null: uygulama Demo Modu'nda çalışır. */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;
