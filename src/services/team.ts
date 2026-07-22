import type { OrgRole, TeamMember } from "@/lib/types";
import { supabase, unwrap } from "./db";
import { toTeamMember } from "./mappers";

const SELECT = "*";

export async function getTeam(): Promise<TeamMember[]> {
  const rows = unwrap(
    await supabase.from("profiles").select(SELECT).order("joined_at")
  );
  return rows.map(toTeamMember);
}

export interface InviteResult {
  member: TeamMember;
  /** Share this with the person you invited — it carries the token. */
  inviteUrl: string;
  token: string;
  /** Whether the invitation email went out. */
  emailSent: boolean;
  /** Why it didn't, when it didn't — shown alongside the manual link. */
  emailError?: string;
}

/**
 * Ask the server to email an invite. Sending lives in an API route so the
 * Resend key stays server-side.
 */
export async function sendInviteEmail(inviteId: string): Promise<void> {
  const res = await fetch("/api/invites/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inviteId }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Could not send the invitation email");
  }
}

/**
 * Creates an invite row and returns the join link.
 *
 * There's no transactional email provider wired up yet, so nothing is
 * delivered automatically — the owner shares this link. Once a provider is
 * connected, send `inviteUrl` from an Edge Function and this stays the same.
 *
 * The seat-limit trigger rejects the insert when the plan is full.
 */
export async function inviteMember(
  email: string,
  orgRole: OrgRole
): Promise<InviteResult> {
  const { data: userRes } = await supabase.auth.getUser();

  const invite = unwrap(
    await supabase
      .from("invites")
      .insert({
        email,
        org_role: orgRole,
        invited_by: userRes.user?.id ?? null,
      })
      .select("*")
      .single()
  );

  const name = email
    .split("@")[0]
    .split(/[.\-_]/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  // Send the email, but never let a delivery problem undo the invite — the
  // row stands and the link can be shared by hand.
  let emailSent = false;
  let emailError: string | undefined;

  try {
    await sendInviteEmail(invite.id);
    emailSent = true;
  } catch (err) {
    emailError = err instanceof Error ? err.message : "Could not send the email";
  }

  return {
    member: {
      id: invite.id,
      name,
      email,
      orgRole,
      status: "pending",
      joinedAt: invite.created_at,
    },
    token: invite.token,
    inviteUrl: `${origin}/invite/${invite.token}`,
    emailSent,
    emailError,
  };
}

export async function updateMember(
  id: string,
  patch: Partial<TeamMember>
): Promise<TeamMember> {
  const row = unwrap(
    await supabase
      .from("profiles")
      .update({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.title !== undefined && { title: patch.title }),
        ...(patch.orgRole !== undefined && { org_role: patch.orgRole }),
        ...(patch.status !== undefined && { status: patch.status }),
        ...(patch.avatarUrl !== undefined && { avatar_url: patch.avatarUrl }),
      })
      .eq("id", id)
      .select(SELECT)
      .single()
  );
  return toTeamMember(row);
}

/**
 * Removes someone from the workspace. Pending invites live in a different
 * table, so try both.
 */
export async function removeMember(id: string): Promise<void> {
  const { error } = await supabase.from("profiles").delete().eq("id", id);
  if (error) {
    const { error: inviteError } = await supabase.from("invites").delete().eq("id", id);
    if (inviteError) throw new Error(error.message);
  }
}

/** Pending invites, shown alongside active members. */
export async function getPendingInvites(): Promise<TeamMember[]> {
  const rows = unwrap(
    await supabase
      .from("invites")
      .select("*")
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
  );

  return rows.map((r: { id: string; email: string; org_role: OrgRole; created_at: string }) => ({
    id: r.id,
    name: r.email.split("@")[0],
    email: r.email,
    orgRole: r.org_role,
    status: "pending" as const,
    joinedAt: r.created_at,
  }));
}
