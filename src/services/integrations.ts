import type { IntegrationConnection } from "@/lib/types";
import { currentUserId, supabase, unwrap, unwrapMaybe } from "./db";
import { toIntegration } from "./mappers";

const SELECT = "*";

export async function getIntegrations(): Promise<IntegrationConnection[]> {
  const rows = unwrap(await supabase.from("integration_connections").select(SELECT));
  return rows.map(toIntegration);
}

/**
 * Connect or disconnect a provider. One row per (org, provider). We update an
 * existing row when there is one, else insert (org_id is stamped by trigger).
 * Disconnecting flips the flag rather than deleting, so who/when survives.
 */
export async function setIntegrationConnected(
  provider: string,
  connected: boolean
): Promise<IntegrationConnection> {
  const existing = unwrapMaybe(
    await supabase
      .from("integration_connections")
      .select("id")
      .eq("provider", provider)
      .maybeSingle()
  );

  if (existing) {
    const row = unwrap(
      await supabase
        .from("integration_connections")
        .update({ connected, connected_by: await currentUserId() })
        .eq("id", existing.id)
        .select(SELECT)
        .single()
    );
    return toIntegration(row);
  }

  const row = unwrap(
    await supabase
      .from("integration_connections")
      .insert({ provider, connected, connected_by: await currentUserId() })
      .select(SELECT)
      .single()
  );
  return toIntegration(row);
}
