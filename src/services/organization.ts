import { nullify, supabase, unwrap, type Row } from "./db";

/** The signed-in user's organization. */
export async function getMyOrganization(): Promise<Row | undefined> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return undefined;

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id")
    .eq("id", userRes.user.id)
    .maybeSingle();

  if (!profile?.org_id) return undefined;

  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", profile.org_id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? undefined;
}

export interface UpdateOrganizationInput {
  name?: string;
  logoUrl?: string | null;
  industry?: string;
  size?: string;
  address?: string;
  defaultTaxRate?: number;
  onboarded?: boolean;
}

export async function updateMyOrganization(
  patch: UpdateOrganizationInput
): Promise<Row> {
  const org = await getMyOrganization();
  if (!org) throw new Error("No organization found for this account");

  return unwrap(
    await supabase
      .from("organizations")
      .update(
        nullify({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.logoUrl !== undefined && { logo_url: patch.logoUrl }),
          ...(patch.industry !== undefined && { industry: patch.industry }),
          ...(patch.size !== undefined && { size: patch.size }),
          ...(patch.address !== undefined && { address: patch.address }),
          ...(patch.defaultTaxRate !== undefined && {
            default_tax_rate: patch.defaultTaxRate,
          }),
          ...(patch.onboarded !== undefined && { onboarded: patch.onboarded }),
        })
      )
      .eq("id", org.id)
      .select("*")
      .single()
  );
}

/** The plan and subscription state for the signed-in user's organization. */
export async function getMySubscription(): Promise<Row | undefined> {
  const org = await getMyOrganization();
  if (!org) return undefined;

  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plans(*)")
    .eq("org_id", org.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? undefined;
}

/** Upload a company logo and store its public URL on the organization. */
export async function uploadLogo(file: File): Promise<string> {
  const org = await getMyOrganization();
  if (!org) throw new Error("No organization found");

  // Keep the extension simple and safe — the filename carries a timestamp, so
  // every upload is a fresh object and never needs upsert (which would be an
  // UPDATE, and the storage policy only lets owners update their own rows).
  const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${org.id}/logo-${Date.now()}.${ext || "png"}`;

  const { error } = await supabase.storage.from("logos").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || undefined,
  });

  if (error) {
    // The most common cause is the bucket not existing yet.
    throw new Error(
      /bucket/i.test(error.message)
        ? "Logo storage isn't set up yet. Create a public 'logos' bucket in Supabase → Storage."
        : error.message
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("logos").getPublicUrl(path);

  await updateMyOrganization({ logoUrl: publicUrl });
  return publicUrl;
}
