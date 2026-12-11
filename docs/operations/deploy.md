# Deploying

## Web app on Cloudflare Pages

The `Deploy web` workflow builds `apps/web` and uploads it with Wrangler:
`main` goes to production, every pull request gets its own preview URL.
Cloudflare serves `index.html` for unknown paths, so app routes like
`/projects/<id>` work on reload. `apps/web/public/_headers` stops the service
worker from being cached.

One-time setup:

1. Cloudflare dashboard > Workers & Pages > Create > Pages > **Direct upload**,
   name the project `woodworks` (upload any folder once to create it).
2. Create an API token (My Profile > API Tokens) with the
   **Cloudflare Pages: Edit** permission.
3. In GitHub, Settings > Secrets and variables > Actions:
   - secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
     (the account id is in the dashboard sidebar);
   - variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
     Leave them out to deploy the demo mode.
4. In Supabase, Authentication > URL configuration: set the site URL to
   `https://woodworks.pages.dev` (or your own domain) and add
   `https://*.woodworks.pages.dev` to the redirect URLs for previews.

Until the secrets exist the workflow skips itself, so CI stays green.

## Database

Apply new files in `supabase/migrations/` in order: `supabase db push` with
the Supabase CLI linked to the project, or paste them into the SQL editor.
