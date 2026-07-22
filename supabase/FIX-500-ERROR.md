# Fixing the 500 on signup

## What's actually wrong

Not the template, not the trigger, and not the redirect URL. Both signup **and**
password recovery fail identically:

```
POST /auth/v1/signup    →  500  "Error sending confirmation email"
POST /auth/v1/recover   →  500  "Error sending recovery email"
```

Two different flows, two different templates, same failure — so the problem is
**email delivery itself** on this project. Tested with and without metadata,
with gmail/outlook addresses, and with the exact `redirect_to` the browser
sends. Same 500 every time.

Because the send happens inside the signup transaction, a failed email rolls
the whole thing back — which is why no account is created.

This is normal on a new project: Supabase's built-in sender is a shared testing
service, heavily rate limited (a couple of messages per hour across the entire
project) and frequently unavailable.

---

## Option 1 — turn confirmation off (30 seconds, do this now)

**Authentication → Providers → Email → Confirm email → OFF** → Save

Signup then creates the account with no email involved and goes straight to
onboarding. The app handles both paths already.

After this everything works: accounts, roles, invites, the full app. You simply
don't get a confirmation email, which you don't need while building.

---

## Option 2 — connect your own SMTP (before launch)

You need this regardless — the shared sender can't be used for real customers.
Once it's connected, both the confirmation email and password reset work, using
your branded template.

**Resend** is the quickest (free tier, ~5 minutes):

1. Sign up at [resend.com](https://resend.com)
2. **Domains → Add domain** → `kazimarketinggroup.co.uk`
3. Add the SPF + DKIM DNS records it gives you, wait for verification
4. **API Keys → Create API key**, copy it
5. Supabase → **Project Settings → Authentication → SMTP Settings** →
   enable custom SMTP:

   | Field | Value |
   |---|---|
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | your API key |
   | Sender email | `noreply@kazimarketinggroup.co.uk` |
   | Sender name | `DealFlow` |

6. Save, then turn **Confirm email** back ON

Postmark and SendGrid work the same way.

---

## Also: the port

The failing URL showed `localhost:3001`, not `3000` — the app had started on a
different port because 3000 was already taken by a stale dev server.

That matters because Supabase only redirects back to URLs you've whitelisted.
To avoid it entirely:

**Authentication → URL Configuration → Redirect URLs** — add all of these:

```
http://localhost:3000/auth/callback
http://localhost:3001/auth/callback
http://localhost:3002/auth/callback
```

And if a port is stuck, free it before starting:

```powershell
# see what's holding it
netstat -ano | findstr :3000
# then stop that PID
taskkill /PID <pid> /F
```

Set **Site URL** to `http://localhost:3000` for now, and your real domain when
you deploy.

---

## Your template is fine

The one you pasted is correct — `{{ .ConfirmationURL }}` and nothing else.
Keep it; it will render as soon as SMTP is connected. A copy lives at
`supabase/email-template.html`.

Just make sure the **Subject** field isn't empty:

```
Confirm your DealFlow account
```

---

## Confirming it's fixed

After signing up through the app, run this in the SQL Editor:

```sql
select u.email,
       u.email_confirmed_at,
       p.org_role,
       o.name   as organization,
       s.status as subscription
from auth.users u
left join public.profiles      p on p.id = u.id
left join public.organizations o on o.id = p.org_id
left join public.subscriptions s on s.org_id = o.id
order by u.created_at desc
limit 5;
```

A healthy signup shows `org_role = 'owner'` and `subscription = 'trialing'`.
With confirmation off, `email_confirmed_at` is filled in immediately.
