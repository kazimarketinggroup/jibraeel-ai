import { NextResponse, type NextRequest } from "next/server";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";
import {
  inviteEmailHtml,
  inviteEmailSubject,
  inviteEmailText,
} from "@/lib/email/invite-template";

// Runs on the server only, so RESEND_API_KEY never reaches the browser.
export const runtime = "nodejs";

/**
 * Emails an existing invite.
 *
 * The invite row is created by the client (RLS restricts that to admins);
 * this route only sends the message. Failing to send never removes the row —
 * the share link stays available as a manual fallback.
 */
export async function POST(request: NextRequest) {
  try {
    const { inviteId } = (await request.json()) as { inviteId?: string };

    if (!inviteId) {
      return NextResponse.json({ error: "inviteId is required" }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !from) {
      return NextResponse.json(
        {
          error:
            "Email isn't configured yet. Set RESEND_API_KEY and RESEND_FROM_EMAIL, then try again.",
        },
        { status: 503 }
      );
    }

    // Read as the signed-in user: RLS makes sure they can only reach invites
    // belonging to their own organization.
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const { data: invite, error: inviteError } = await supabase
      .from("invites")
      .select("id, email, org_role, token, expires_at, accepted_at, org_id, invited_by")
      .eq("id", inviteId)
      .maybeSingle();

    if (inviteError) {
      return NextResponse.json({ error: inviteError.message }, { status: 500 });
    }
    if (!invite) {
      return NextResponse.json({ error: "Invite not found" }, { status: 404 });
    }
    if (invite.accepted_at) {
      return NextResponse.json(
        { error: "That invitation has already been accepted" },
        { status: 409 }
      );
    }

    // Organisation name and inviter name make the email make sense.
    const [{ data: org }, { data: inviter }] = await Promise.all([
      supabase.from("organizations").select("name").eq("id", invite.org_id).maybeSingle(),
      invite.invited_by
        ? supabase.from("profiles").select("name").eq("id", invite.invited_by).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      request.nextUrl.origin;

    const payload = {
      organizationName: org?.name ?? "your team",
      inviterName: inviter?.name ?? undefined,
      role: invite.org_role as "owner" | "admin" | "employee",
      acceptUrl: `${siteUrl}/invite/${invite.token}`,
      expiresAt: invite.expires_at ?? undefined,
    };

    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from,
      to: invite.email,
      subject: inviteEmailSubject(payload.organizationName),
      html: inviteEmailHtml(payload),
      text: inviteEmailText(payload),
    });

    if (error) {
      console.error("[invites/send] Resend rejected the message:", error);
      return NextResponse.json({ error: friendlyResendError(error) }, { status: 502 });
    }

    return NextResponse.json({ ok: true, id: data?.id });
  } catch (err) {
    console.error("[invites/send] Unexpected failure:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not send the invitation" },
      { status: 500 }
    );
  }
}

/**
 * Resend's errors are accurate but terse. The two below are near-certain
 * during setup, so name them explicitly.
 */
function friendlyResendError(error: { name?: string; message?: string }): string {
  const message = error.message ?? "Resend rejected the message";

  if (/testing emails|only send testing emails|verify a domain/i.test(message)) {
    return (
      "Resend's test sender can only email the address that owns the Resend " +
      "account. Verify a domain to email anyone else — the invite link still works."
    );
  }

  if (/rate.?limit|too many/i.test(message)) {
    return "Resend's rate limit was hit. Wait a moment and try again.";
  }

  return message;
}
