/**
 * Invite email, as inline HTML.
 *
 * Email clients are stuck decades behind the web — no flexbox, no external
 * stylesheets, patchy CSS support — so this uses tables and inline styles
 * rather than the app's Tailwind classes. The visual language still follows
 * the Jibraeel.ai theme: near-black, generous whitespace, a pill button.
 */

export interface InviteEmailInput {
  organizationName: string;
  inviterName?: string;
  role: "owner" | "admin" | "employee";
  acceptUrl: string;
  expiresAt?: string;
}

const ROLE_COPY: Record<InviteEmailInput["role"], string> = {
  owner: "an owner",
  admin: "an admin",
  employee: "a team member",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Escape anything that lands inside the HTML. */
function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function inviteEmailSubject(organizationName: string) {
  return `You've been invited to join ${organizationName} on Jibraeel.ai`;
}

export function inviteEmailHtml({
  organizationName,
  inviterName,
  role,
  acceptUrl,
  expiresAt,
}: InviteEmailInput): string {
  const org = esc(organizationName);
  const inviter = inviterName ? esc(inviterName) : null;
  const url = esc(acceptUrl);

  const intro = inviter
    ? `<strong style="color:#111111;">${inviter}</strong> has invited you to join
       <strong style="color:#111111;">${org}</strong> on Jibraeel.ai as ${ROLE_COPY[role]}.`
    : `You've been invited to join <strong style="color:#111111;">${org}</strong>
       on Jibraeel.ai as ${ROLE_COPY[role]}.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(inviteEmailSubject(organizationName))}</title>
</head>
<body style="margin:0;padding:0;background-color:#f6f7f9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f6f7f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background-color:#ffffff;border-radius:16px;border:1px solid #e8eaed;">
          <tr>
            <td style="padding:40px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">

              <!-- brand -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td style="width:36px;height:36px;background-color:#111111;border-radius:10px;text-align:center;vertical-align:middle;color:#ffffff;font-size:16px;font-weight:700;line-height:36px;">D</td>
                  <td style="padding-left:10px;font-size:18px;font-weight:600;color:#111111;letter-spacing:-0.3px;">Jibraeel.ai</td>
                </tr>
              </table>

              <h1 style="margin:0 0 12px 0;font-size:24px;font-weight:600;color:#111111;letter-spacing:-0.5px;line-height:1.25;">
                You're invited to ${org}
              </h1>

              <p style="margin:0 0 28px 0;font-size:15px;line-height:1.6;color:#5f6368;">
                ${intro}
              </p>

              <!-- CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background-color:#111111;border-radius:999px;">
                    <a href="${url}"
                       style="display:inline-block;padding:13px 30px;font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;">
                      Accept invitation
                    </a>
                  </td>
                </tr>
              </table>

              ${
                expiresAt
                  ? `<p style="margin:24px 0 0 0;font-size:13px;line-height:1.6;color:#80868b;">
                       This invitation expires on ${esc(formatDate(expiresAt))}.
                     </p>`
                  : ""
              }

              <p style="margin:20px 0 0 0;font-size:13px;line-height:1.6;color:#80868b;">
                If the button doesn't work, paste this into your browser:<br />
                <span style="color:#5f6368;word-break:break-all;">${url}</span>
              </p>

              <hr style="border:none;border-top:1px solid #e8eaed;margin:32px 0 20px 0;" />

              <p style="margin:0;font-size:12px;line-height:1.6;color:#9aa0a6;">
                If you weren't expecting this, you can ignore this email.
              </p>
              <p style="margin:12px 0 0 0;font-size:12px;color:#9aa0a6;">
                Jibraeel.ai — a Kazi Marketing Group product
              </p>

            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Plain-text alternative — improves deliverability and helps screen readers. */
export function inviteEmailText({
  organizationName,
  inviterName,
  role,
  acceptUrl,
  expiresAt,
}: InviteEmailInput): string {
  const intro = inviterName
    ? `${inviterName} has invited you to join ${organizationName} on Jibraeel.ai as ${ROLE_COPY[role]}.`
    : `You've been invited to join ${organizationName} on Jibraeel.ai as ${ROLE_COPY[role]}.`;

  return [
    `You're invited to ${organizationName}`,
    "",
    intro,
    "",
    `Accept your invitation: ${acceptUrl}`,
    expiresAt ? `\nThis invitation expires on ${formatDate(expiresAt)}.` : "",
    "",
    "If you weren't expecting this, you can ignore this email.",
    "Jibraeel.ai — a Kazi Marketing Group product",
  ]
    .filter(Boolean)
    .join("\n");
}
