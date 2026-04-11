# QuickPOS

Point of Sale frontend (React + Vite) backed by **Supabase** (Postgres, Auth, Edge Functions). Payments use **Paystack** on the client.

## Setup

See **[SUPABASE_SETUP.md](./SUPABASE_SETUP.md)** for linking the project, running migrations, creating users, and deploying the `manage-users` function.

```bash
npm install
npm run dev
```

## Scripts

| Command | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run setup:users` | Create default staff via Supabase Admin API |
