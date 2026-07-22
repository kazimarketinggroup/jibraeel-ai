# Deploying to Vercel

## Why it wasn't deploying

The project had no git repository, so there was nothing for Vercel to pull.
That's now initialised and committed — you just need to push it somewhere
Vercel can see.

---

## 1. Push to GitHub

Create an empty repository at [github.com/new](https://github.com/new) — no
README, no .gitignore, no licence. Then:

```bash
git remote add origin https://github.com/YOUR-USERNAME/dealflow.git
git branch -M main
git push -u origin main
```

---

## 2. Import into Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import** your repository
2. Framework preset should auto-detect as **Next.js** — leave the build
   settings alone
3. **Don't deploy yet** — add the environment variables first (next step)

---

## 3. Environment variables — required

`.env.local` is gitignored (correctly — secrets don't belong in git), so Vercel
has no idea about your Supabase project. Without these the build fails.

**Vercel → Settings → Environment Variables** — add both, ticked for
**Production, Preview and Development**:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://bjyzchulzbcyjcdbqxjp.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_pHjQzFTG0Qa6qWB-mEhwyA_yX0XTkH5` |

Then hit **Deploy**.

> If you deployed before adding these, redeploy afterwards — Vercel bakes env
> vars in at build time.

---

## 4. Point Supabase at the deployed URL

Once Vercel gives you a URL (e.g. `https://dealflow.vercel.app`):

**Supabase → Authentication → URL Configuration**

- **Site URL**: `https://dealflow.vercel.app`
- **Redirect URLs** — add every one you use:
  ```
  https://dealflow.vercel.app/auth/callback
  http://localhost:3000/auth/callback
  http://localhost:3001/auth/callback
  ```

Miss this and login redirects break in production.

---

## 5. Storage buckets

The schema creates `avatars`, `logos` and `attachments`. Confirm they exist —
**Supabase → Storage**. If `logos` is missing, logo upload fails with a clear
message in the app. Create it as a **public** bucket.

---

## Troubleshooting

**Build fails on fonts**
Shouldn't happen — Inter and Outfit are self-hosted in `public/fonts/` and
committed. Make sure those two `.woff2` files are in your repository.

**Build fails: "Your project's URL and Key are required"**
The environment variables from step 3 are missing or not applied to the
environment being built.

**Deploys, but login redirects to the wrong place**
Step 4 — the deployed URL isn't in Supabase's redirect list.

**Deploys, but signup 500s**
Unrelated to Vercel. See `supabase/FIX-500-ERROR.md` — Supabase can't send the
confirmation email, so either turn confirmation off or connect your own SMTP.

---

## Everyday workflow

```bash
git add -A
git commit -m "what changed"
git push
```

Vercel builds and deploys every push to `main` automatically.
