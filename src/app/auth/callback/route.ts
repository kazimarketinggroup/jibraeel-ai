import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point for OAuth, email confirmation and magic links.
 *
 * Exchanges the code for a session, then works out where the person belongs:
 * platform staff go to the console, brand-new owners go through onboarding,
 * and everyone else lands in their workspace.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const inviteToken = searchParams.get("invite");
  const errorDescription = searchParams.get("error_description");

  // The provider itself can bounce us back with an error (denied consent, etc).
  if (errorDescription) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Sign-in link was invalid or expired")}`
    );
  }

  const supabase = createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Could not complete sign-in")}`
    );
  }

  // Platform staff never belong inside a customer workspace.
  const { data: admin } = await supabase
    .from("platform_admins")
    .select("id")
    .eq("id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (admin) return NextResponse.redirect(`${origin}/admin`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id, name")
    .eq("id", user.id)
    .maybeSingle();

  // An OAuth signup arriving through an invite link: the token never reached
  // the signup trigger, so redeem it here instead.
  if (inviteToken && profile) {
    await redeemInvite(supabase, user.id, inviteToken, profile.org_id);
  }

  // A social signup gets a profile from the trigger but no company name —
  // send them through onboarding to finish setting the workspace up.
  if (profile?.org_id) {
    const { data: org } = await supabase
      .from("organizations")
      .select("onboarded")
      .eq("id", profile.org_id)
      .maybeSingle();

    if (org && !org.onboarded) {
      return NextResponse.redirect(`${origin}/onboarding`);
    }
  }

  if (next) return NextResponse.redirect(`${origin}${next}`);
  return NextResponse.redirect(`${origin}/dashboard`);
}

/**
 * Move a user into the inviting organization. Signing in with Google skips
 * the signup trigger's invite handling, so we redo it here: the throwaway
 * organization created for them is removed and they join the real one.
 */
async function redeemInvite(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  token: string,
  currentOrgId: string | null
) {
  const { data: invite } = await supabase
    .from("invites")
    .select("*")
    .eq("token", token)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!invite || invite.org_id === currentOrgId) return;

  const { error } = await supabase
    .from("profiles")
    .update({ org_id: invite.org_id, org_role: invite.org_role })
    .eq("id", userId);

  if (error) return;

  await supabase
    .from("invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id);

  // Clean up the empty organization signup created a moment ago.
  if (currentOrgId) {
    await supabase.from("organizations").delete().eq("id", currentOrgId);
  }
}
