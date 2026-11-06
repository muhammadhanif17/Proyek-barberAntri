import { createBrowserClient } from "@supabase/ssr";

import { getSupabaseEnv } from "./env";

/** Klien Supabase untuk komponen yang jalan di browser ("use client"). */
export function createClient() {
  const { url, key } = getSupabaseEnv();
  return createBrowserClient(url, key);
}
