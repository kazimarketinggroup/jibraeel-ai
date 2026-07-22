import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase credentials. These are public values (the anon/publishable key is
 * safe in the browser) but they still have to be present at build time.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True when the app is properly configured. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

/**
 * Supabase client for Client Components.
 *
 * During a production build Next prerenders client pages on the server, where
 * environment variables may be absent (an unconfigured Vercel project, for
 * example). Rather than throwing and failing the whole build, fall back to
 * harmless placeholder credentials — the pages still render their loading and
 * empty states, and any real request fails at runtime with a clear message.
 */
export function createClient() {
  return createBrowserClient(
    SUPABASE_URL ?? "https://placeholder.supabase.co",
    SUPABASE_KEY ?? "placeholder-anon-key"
  );
}

/** Shared singleton for the service layer. */
export const supabase = createClient();
