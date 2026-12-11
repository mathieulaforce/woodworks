# Architecture overview

```
apps/web     React + Vite, PWA        ─┐
apps/mobile  Expo (React Native)      ─┤── packages/core      domain types, units, cut list
                                       ├── packages/geometry  3D transform stack
                                       ├── packages/data      store: Supabase or local (demo)
                                       └── Supabase: Auth, Postgres (RLS), Storage
supabase/    database migrations
docs/        product, architecture, decisions
```

## Monorepo

pnpm workspaces + Turborepo. Shared packages are plain TypeScript source
(`exports` points at `src/index.ts`); Vite and Metro compile them directly, so
there is no package build step. `.npmrc` uses `node-linker=hoisted` because
React Native's tooling expects a flat `node_modules`.

Adding something new:

- **A new app** (e.g. a docs site or an admin panel): `apps/<name>` with a
  `package.json` named `@woodworks/<name>` and the scripts it supports
  (`dev`, `build`, `lint`, `typecheck`, `test`). Turborepo picks it up.
- **A new shared package:** `packages/<name>`, same pattern as
  `packages/core`. Add it as `"@woodworks/<name>": "workspace:*"` where used.

## Data and tenancy

One shared Postgres database. Every tenant row has a `workspace_id`; Row Level
Security only lets members of that workspace read or write it
(`public.is_member`). A workspace can be one person, a household, a club or a
school. See [the initial migration](../../supabase/migrations/20261005000000_init.sql).

Key tables: `projects`, `parts`, `project_photos` (files in the private
`photos` bucket under `<workspace_id>/<project_id>/`), `drawings` (3D model + `transform_steps`),
`materials`, `assets`, `contacts` (registered users or typed-in names),
`loans`, `availability_windows` (recurring weekly slots) and `bookings`
(an exclusion constraint prevents double booking a machine).

## Data access

Apps go through `WoodworksStore` from `@woodworks/data`, never through
Supabase directly ([ADR 0003](../decisions/0003-data-store-and-demo-mode.md)).
Without Supabase keys the web app runs in demo mode on `localStorage`.

## Web app

`apps/web/src`: `router.tsx` (TanStack Router, code-based routes),
`components/Shell.tsx` (auth gate, workspace, navigation, unit switch),
`routes/` (one file per page), `lib/queries.ts` (TanStack Query hooks over
the store). Lengths are typed and shown in the unit picked in the top bar
(mm, cm or inch fractions) and stored in mm.

## Mobile app

`apps/mobile` uses Expo Router (`src/app/`). Three tabs work on the project
picked at the top: **Today** (todo list from `tasks`), **Measure** (quick
`measurements`, typed in mm, cm or inch fractions) and **Shopping**
(`shopping_items`, with "add wood from the cut list" plus 20% waste).
`expo-sqlite/localStorage/install` gives React Native a synchronous
`localStorage`, so the same local store and the Supabase session storage work
on the phone. Sign-in on mobile uses a 6-digit email code instead of a link;
the Supabase "Magic Link" email template must include `{{ .Token }}`.

## Hosting

- Web: Cloudflare Pages (free tier allows commercial use), deployed by
  GitHub Actions. See [deploying](../operations/deploy.md).
- Backend: Supabase, EU region (free tier to start).
- Mobile: Expo EAS builds; App Store and Play Store accounts needed to publish.
