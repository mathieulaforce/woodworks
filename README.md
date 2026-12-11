# Woodworks

Design, plan and build woodworking and furniture projects. For hobbyists who
want to take it to the next level.

- **Web** (`apps/web`): preparation, design, detailed status, photos. Installable on a phone.
- **Mobile** (`apps/mobile`, Expo): in the shop. Todo list, quick measurements, shopping list.

## Getting started

Requires Node 22 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev:web      # web app on http://localhost:5173
pnpm dev:mobile   # Expo dev server, open with Expo Go
```

The web app runs in **demo mode** out of the box: everything is stored in your
browser. To use a real backend:

1. Create a Supabase project (EU region) and run the files in
   `supabase/migrations/` in order (SQL editor, or `supabase db push` with the CLI).
2. In Authentication > URL configuration, add `http://localhost:5173` (and your
   Cloudflare Pages URL) to the redirect URLs.
3. Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in the project
   URL and publishable key. Sign in with the emailed link.
4. For the mobile app, copy `apps/mobile/.env.example` to `apps/mobile/.env.local`
   with the same values, and add `{{ .Token }}` to the Magic Link email template
   (Authentication > Emails) so the email contains a code the app can use.

Checks, run from the root for every app and package:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Layout

```
apps/        runnable apps (web, mobile, more later)
packages/    shared code (core domain types, units and cut list; geometry; data store)
supabase/    database migrations
docs/        product, architecture and decision records
```

Start with [docs/README.md](docs/README.md).
