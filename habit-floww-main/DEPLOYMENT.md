# Deployment Guide

This app is built with **React + Vite + TypeScript** and uses **Lovable Cloud** for the backend (database, auth, edge functions). Below are instructions for deploying to Vercel, Netlify, or the built-in Lovable publish flow.

---

## 1. Environment Variables

The app requires two environment variables at build time:

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Lovable Cloud / Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The public anon key (safe to expose) |

> These values can be found in **Lovable → Settings → Cloud → Project API**.  
> The anon key is safe to commit — it is protected by Row-Level Security policies on every table.

---

## 2. One-click Deploy via Lovable (Recommended)

The simplest option — no external accounts needed:

1. Open your project in [Lovable](https://lovable.dev)
2. Click **Publish** (top-right on desktop, bottom-right on mobile)
3. Done. Your app is live on a `*.lovable.app` subdomain.

To add a **custom domain**: Project → Settings → Domains → Connect Domain.

---

## 3. Deploy to Vercel

### Steps

1. Push the repo to GitHub (Settings → GitHub in Lovable).
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the GitHub repo.
3. Set the **Framework Preset** to `Vite`.
4. Under **Environment Variables**, add:
   ```
   VITE_SUPABASE_URL        = <your project URL>
   VITE_SUPABASE_PUBLISHABLE_KEY = <your anon key>
   ```
5. Click **Deploy**.

`vercel.json` (already in the repo) handles SPA routing and security headers automatically.

### CLI (optional)

```bash
npm i -g vercel
vercel --prod
```

---

## 4. Deploy to Netlify

### Steps

1. Push the repo to GitHub.
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** → import from GitHub.
3. Build settings are picked up automatically from `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Under **Site configuration → Environment variables**, add:
   ```
   VITE_SUPABASE_URL        = <your project URL>
   VITE_SUPABASE_PUBLISHABLE_KEY = <your anon key>
   ```
5. Click **Deploy site**.

### CLI (optional)

```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

---

## 5. Local Production Build

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

Output is in the `dist/` folder — serve it with any static host.

---

## 6. Production Checklist

- [ ] Environment variables set in the deployment platform
- [ ] Custom domain configured (optional)
- [ ] Verify auth redirect URLs include your production domain  
      (Lovable Cloud → Auth → URL Configuration → Redirect URLs)
- [ ] Confirm RLS policies are enabled on all tables (they are by default)
- [ ] Test signup, login, and habit creation on the live URL
