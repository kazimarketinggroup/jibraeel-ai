import { supabase, unwrap, type Row } from "./db";

export interface UpdateProfileInput {
  name?: string;
  title?: string;
  avatarUrl?: string | null;
}

/** Update the signed-in user's own profile row. */
export async function updateMyProfile(patch: UpdateProfileInput): Promise<Row> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new Error("You're not signed in");

  return unwrap(
    await supabase
      .from("profiles")
      .update({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.title !== undefined && { title: patch.title || null }),
        ...(patch.avatarUrl !== undefined && { avatar_url: patch.avatarUrl }),
      })
      .eq("id", userRes.user.id)
      .select("*")
      .single()
  );
}

/**
 * Upload a profile picture to the public `avatars` bucket and save its URL to
 * the profile, so EVERY teammate sees it (in chat, team, mentions) — not just
 * the uploader's own browser. Path is keyed by user id.
 */
export async function uploadMyAvatar(file: File): Promise<string> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new Error("You're not signed in");

  const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${userRes.user.id}/avatar-${Date.now()}.${ext || "png"}`;

  const { error } = await supabase.storage.from("avatars").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || undefined,
  });
  if (error) {
    throw new Error(
      /bucket/i.test(error.message)
        ? "Avatar storage isn't set up. Create a public 'avatars' bucket in Supabase → Storage."
        : error.message
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(path);

  await updateMyProfile({ avatarUrl: publicUrl });
  return publicUrl;
}

/**
 * Changing an email address needs the new one confirmed, so Supabase sends a
 * verification link. Until SMTP is connected that mail never arrives — the
 * caller checks `emailChangeAvailable` before offering it.
 */
export async function updateMyEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ email });
  if (error) throw new Error(error.message);
}

/**
 * Permanently delete the current user's organization.
 *
 * Everything hangs off `organizations` with ON DELETE CASCADE, so removing
 * that row takes the whole workspace with it — deals, clients, invoices,
 * tasks, projects and every member's profile.
 *
 * The `auth.users` rows survive (only the service role can remove those), but
 * with no profile they can't reach any workspace, and signing up again gives
 * them a fresh one.
 */
export async function deleteMyOrganization(): Promise<void> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) throw new Error("You're not signed in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id, org_role")
    .eq("id", userRes.user.id)
    .maybeSingle();

  if (!profile?.org_id) throw new Error("No workspace found");
  if (profile.org_role !== "owner") {
    throw new Error("Only the workspace owner can delete it");
  }

  const { error } = await supabase
    .from("organizations")
    .delete()
    .eq("id", profile.org_id);

  if (error) throw new Error(error.message);
}
