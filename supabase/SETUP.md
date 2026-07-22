# Supabase setup — the dashboard bits

The schema is already applied. These few things live in the Supabase dashboard
rather than in code.

---

## 1. Email confirmation + branded email

**Authentication → Providers → Email**

- Turn **Confirm email** ON (recommended). The app now shows a "Check your
  email" screen after signup, with a resend button.
- If you'd rather people get in immediately while you're testing, turn it OFF
  and signup will go straight to onboarding.

**Authentication → URL Configuration**

- **Site URL**: `http://localhost:3000` for now — change to your real domain
  when you deploy.
- **Redirect URLs**: add both
  - `http://localhost:3000/auth/callback`
  - `https://your-domain.com/auth/callback`

**Authentication → Emails → Confirm signup**

Replace the default template with this so the email looks like DealFlow rather
than a raw Supabase message:

```html
<div style="background:#f6f7f9;padding:40px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:40px;border:1px solid #e8eaed;">

    <div style="display:flex;align-items:center;gap:10px;margin-bottom:32px;">
      <div style="width:36px;height:36px;background:#111111;border-radius:10px;display:inline-block;text-align:center;line-height:36px;color:#ffffff;font-weight:700;font-size:16px;">D</div>
      <span style="font-size:18px;font-weight:600;color:#111111;letter-spacing:-0.3px;">DealFlow</span>
    </div>

    <h1 style="margin:0 0 12px;font-size:24px;font-weight:600;color:#111111;letter-spacing:-0.5px;">
      Confirm your email
    </h1>

    <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#5f6368;">
      Welcome to DealFlow. Click the button below to activate your account and
      start setting up your workspace.
    </p>

    <a href="{{ .ConfirmationURL }}"
       style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;padding:13px 28px;border-radius:999px;font-size:15px;font-weight:500;">
      Confirm my email
    </a>

    <p style="margin:28px 0 0;font-size:13px;line-height:1.6;color:#80868b;">
      If the button doesn't work, paste this into your browser:<br />
      <span style="color:#5f6368;word-break:break-all;">{{ .ConfirmationURL }}</span>
    </p>

    <hr style="border:none;border-top:1px solid #e8eaed;margin:32px 0 20px;" />

    <p style="margin:0;font-size:12px;line-height:1.6;color:#9aa0a6;">
      You received this because someone signed up for DealFlow with this address.
      If that wasn't you, you can ignore this email.
    </p>
    <p style="margin:12px 0 0;font-size:12px;color:#9aa0a6;">
      DealFlow — a Kazi Marketing Group product
    </p>
  </div>
</div>
```

Do the same for **Invite user** and **Magic Link** if you want them consistent —
swap the heading and button label.

> Supabase's built-in email service is rate limited (a few per hour) and lands
> in spam often. For production, connect your own SMTP under
> **Project Settings → Authentication → SMTP Settings** (Resend, Postmark and
> SendGrid all work well).

---

## 2. Google sign-in

**a) Google Cloud Console** — https://console.cloud.google.com

1. Create a project (or pick an existing one)
2. **APIs & Services → OAuth consent screen**
   - User type: External
   - App name: `DealFlow`, support email: yours
   - Add scopes: `email`, `profile`, `openid`
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - Authorised redirect URI — copy this exactly from Supabase
     (**Authentication → Providers → Google** shows it):
     ```
     https://bjyzchulzbcyjcdbqxjp.supabase.co/auth/v1/callback
     ```
4. Copy the **Client ID** and **Client secret**

**b) Supabase** — **Authentication → Providers → Google**

- Enable it, paste the Client ID and Client secret, save.

---

## 3. GitHub sign-in

**a) GitHub** — https://github.com/settings/developers

1. **OAuth Apps → New OAuth App**
   - Application name: `DealFlow`
   - Homepage URL: `http://localhost:3000`
   - Authorisation callback URL:
     ```
     https://bjyzchulzbcyjcdbqxjp.supabase.co/auth/v1/callback
     ```
2. Generate a client secret, then copy the **Client ID** and **secret**

**b) Supabase** — **Authentication → Providers → GitHub**

- Enable it, paste both values, save.

### Showing the buttons

Only providers you've actually enabled should appear, otherwise clicking one
just throws. That list lives in one place:

`src/components/auth/provider-buttons.tsx`

```ts
const ENABLED: ProviderId[] = ["google"];
```

Google is on. When you enable GitHub in Supabase, add `"github"` there and the
button appears. Same for `"apple"` (which needs a paid Apple Developer
account).

### What happens on a Google sign-in

1. The person is sent to Google, then back to `/auth/callback`.
2. The session is exchanged, and the `handle_new_user` trigger creates their
   profile — using the name and picture Google supplied.
3. Because a social signup has no company name, the trigger names their
   workspace `"Alex's workspace"` as a placeholder. The callback notices the
   organization isn't onboarded yet and sends them to `/onboarding`, where
   that field starts empty so they name it properly.
4. Their Google profile picture is used as their avatar automatically — they
   can still upload a different one in Settings.

Signing in with Google through an invite link works too: the token rides along
in the callback URL and they're moved into the inviting organization.

---

## 4. Inviting teammates

Owners and admins invite from **Team → Invite member**. That creates a row in
`invites` and gives you a **share link** to send.

Automatic invite emails aren't connected yet — there's no transactional email
provider wired in. Two ways to close that gap:

- **Now:** copy the link from the dialog and send it yourself. It works fully:
  signing up through it drops them into your workspace with the role you chose.
- **Later:** add an Edge Function that emails `inviteUrl` when a row lands in
  `invites`. The link format won't change.

Either way, someone who signs up with the invited email address is matched to
their pending invite automatically, even without the link.

---

## 5. Seat limits

Plans carry a `seat_limit` (Starter 3, Pro 25, Business unlimited). Members plus
outstanding invites count against it, and the database rejects an invite that
would go over — the error shows up in the invite dialog.

Change a customer's plan from the super admin console:
**/admin → Organizations → ⋯ → Change plan**.
