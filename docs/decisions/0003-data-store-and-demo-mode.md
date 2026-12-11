# 0003. Apps read and write through a shared store, with a local demo mode

- Status: accepted
- Date: 2026-12-11

## Context

Web and mobile both need the same reads and writes (projects, parts,
materials, machines). Supabase returns snake_case rows with nulls, while the
domain types in `@woodworks/core` are camelCase with optional fields and all
lengths in millimetres. We also want the app to be usable before a Supabase
project exists: for local development, for tests, and to show the app to
someone without an account.

## Decision

- A source-only package `@woodworks/data` defines a `WoodworksStore`: one
  `Collection` (list, get, create, update, remove) per table plus workspace
  helpers.
- `createSupabaseStore(client)` implements it on Supabase. One mapper per
  table holds the column names (`length_mm` ↔ `length`, etc.).
- `createLocalStore(storage)` implements it on `localStorage` (or any
  key-value storage), mirroring the database cascades.
- The web app picks Supabase when `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` are set, and the local store ("demo mode")
  otherwise.
- Sign-in is an emailed magic link; the first visit creates a personal
  workspace ("My workshop") through the `create_workspace` function.

## Consequences

- Screens never import Supabase directly, so mobile can reuse the same store
  and an offline cache or sync engine can slot in behind the interface later.
- Security still lives in Postgres (RLS, constraints, triggers); the local
  store does not enforce it and is only for one person on one device.
- Queries that don't fit simple CRUD (reports, joins) get their own store
  methods rather than leaking query builders into the apps.
