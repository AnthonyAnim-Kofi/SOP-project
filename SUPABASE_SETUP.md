# QuickPOS – Supabase Setup Guide

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Choose a name (e.g. `quickpos`) and a strong database password
3. Select the region closest to you
4. Wait ~2 minutes for provisioning

## 2. Get Your API Keys

In your project dashboard → **Project Settings → API**:

| Key | Where to use |
|---|---|
| **Project URL** | `VITE_SUPABASE_URL` and `SUPABASE_URL` in `.env` |
| **anon / public** key | `VITE_SUPABASE_ANON_KEY` in `.env` |
| **service_role / secret** key | `SUPABASE_SERVICE_ROLE_KEY` in `.env` |

Edit `.env` in the project root and fill in all values your app needs (including Paystack keys if you use them).

> Never commit `.env` or expose the `service_role` key in client-side code.

## 3. Database schema and migrations

Schema lives in **`supabase/migrations/`**. From the project root, with the Supabase CLI logged in:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

This applies all migrations (tables, RLS, RPCs, etc.).

Optional: to load demo products in the SQL Editor, run **`supabase/seed.sql`** (after migrations).

## 4. Default staff users

Do **not** insert users by hand into `auth.users`. Use:

```bash
npm run setup:users
```

This uses the Admin API (`scripts/create-default-users.js`) to create `admin`, `manager`, and `cashier` (see script output for passwords).

If login returns HTTP 500, run **`supabase/cleanup_bad_users.sql`** in the SQL Editor (only if you had broken `@quickpos.internal` users), then run `npm run setup:users` again.

## 5. Edge Function (user management)

Deploy the `manage-users` function (needed for Settings → User Management):

```bash
supabase functions deploy manage-users --no-verify-jwt
```

## 6. Run the app

```bash
npm install
npm run dev
```

Log in with the admin account created by `npm run setup:users`.

## Architecture (summary)

- **React (Vite)** talks to **Supabase** (Auth, Postgres with RLS, Realtime for scan relay).
- **Edge Function `manage-users`** handles admin user CRUD (service role on the server).
- **PostgreSQL RPCs** handle sales, inventory adjustments, and backup import/reset.

## Troubleshooting

**Missing env vars** — Fill in `.env` and restart the dev server.

**Login fails** — Confirm the user exists under Authentication → Users and email is `username@quickpos.internal`.

**Empty data** — Run migrations (`supabase db push`) and optionally `supabase/seed.sql`.

**User management errors** — Deploy `manage-users` and ensure the logged-in user has role `admin`.
