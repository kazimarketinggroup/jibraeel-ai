// Shared helpers for the Supabase-backed service layer.
//
// Every service in this folder talks to Supabase and lets RLS do the access
// control. `org_id` is stamped by database triggers, so the client never
// sends — and cannot forge — it.

import { supabase } from "@/lib/supabase/client";
import type { PostgrestError } from "@supabase/supabase-js";

export { supabase };

/**
 * A row as it comes back from Supabase. The client isn't generated against
 * generated database types, so rows are loosely shaped here and given proper
 * structure by the mappers in `mappers.ts`.
 */
export type Row = any;

/**
 * Surface Supabase errors as real Errors so React Query can catch them.
 * Returns a non-null value: a query that succeeded but produced no row is
 * itself an error at these call sites — use `unwrapMaybe` when "no row" is
 * an expected outcome.
 */
export function unwrap(result: {
  data: unknown;
  error: PostgrestError | null;
}): Row {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("No data returned");
  return result.data as Row;
}

/** Same, for queries where "no row" is a valid answer. */
export function unwrapMaybe(result: {
  data: unknown;
  error: PostgrestError | null;
}): Row | undefined {
  if (result.error) throw new Error(result.error.message);
  return (result.data as Row) ?? undefined;
}

/** The signed-in user's id, or null when signed out. */
export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** Turn empty strings into null so optional columns stay NULL, not ''. */
export function nullify<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj } as Record<string, unknown>;
  for (const key of Object.keys(out)) {
    if (out[key] === "") out[key] = null;
  }
  return out as T;
}
