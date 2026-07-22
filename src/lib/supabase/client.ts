import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for Client Components. Safe to call repeatedly — the
 * underlying client is memoised by @supabase/ssr.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}

/** Shared singleton for the service layer. */
export const supabase = createClient();
