# Deploying with the Vercel CLI

No GitHub involved — deploy straight from this folder.

---

## 1. Install and sign in (once)

```bash
npm i -g vercel
vercel login
```

---

## 2. Link the project (once)

From the project root:

```bash
vercel link
```

- Set up a new project? **Yes**
- Project name: `dealflow` (or whatever you prefer)
- Directory: `./` — accept the default
- Auto-detected settings: **Yes** (Next.js)

This creates a `.vercel/` folder, which is gitignored.

---

## 3. Environment variables — do this BEFORE deploying

`.env.local` never leaves your machine, so Vercel needs its own copy. Without
these the app builds but every page fails at runtime.

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL production
# paste: https://bjyzchulzbcyjcdbqxjp.supabase.co

vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production
# paste: sb_publishable_pHjQzFTG0Qa6qWB-mEhwyA_yX0XTkH5
```

Add them for previews too, so `vercel` (without `--prod`) works as well:

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL preview
vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY preview
```

Check what's set:

```bash
vercel env ls
```

---

## 4. Deploy

```bash
vercel --prod
```

You'll get a URL like `https://dealflow.vercel.app`.

---

## 5. Point Supabase at that URL

Login redirects break without this.

**Supabase → Authentication → URL Configuration**

- **Site URL**
  ```
  https://dealflow.vercel.app
  ```

- **Redirect URLs** — add every one you use:
  ```
  https://dealflow.vercel.app/auth/callback
  https://dealflow.vercel.app/**
  http://localhost:3000/auth/callback
  ```

  The `/**` wildcard covers Vercel preview deployments, which get their own
  URLs on every deploy.

---

## 6. Storage bucket

Logo upload needs a **public** `logos` bucket. The schema creates it, but
confirm under **Supabase → Storage**. If it's missing the app says so plainly
when you try to upload.

---

## Redeploying after changes

```bash
vercel --prod
```

That's it — it uploads the current folder each time.

> Changed an environment variable? Redeploy afterwards. Vercel bakes
> `NEXT_PUBLIC_*` values in at build time, so existing deployments keep the old
> ones.

---

## Troubleshooting

**"Your project's URL and Key are required"**
Step 3 wasn't done, or was done after deploying. Add the variables, then
`vercel --prod` again.

**Deploys, but login bounces or 404s after sign-in**
Step 5 — the deployed URL isn't in Supabase's redirect list.

**Build fails on fonts**
Shouldn't happen; Inter and Outfit are self-hosted in `public/fonts/`. Make
sure both `.woff2` files are present.

**Logo upload fails**
Step 6 — the `logos` bucket is missing or not public.
