# Vercel Environment Variables

Set these variables in **Vercel → Project → Settings → Environment Variables**.
Use the current Bella's World Collection Supabase project for every Supabase
value; do not mix keys from another project.

## Required

```text
NEXT_PUBLIC_SUPABASE_URL=https://ahytoinmimoulakrhbok.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon or publishable key from this same project's API settings>
SUPABASE_SERVICE_ROLE_KEY=<service role or secret key from this same project>
NEXT_PUBLIC_APP_URL=<your production site URL>
```

The app reads `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the browser. Put the project's
current anon or publishable key in that variable. Keep the service role key
server-only and never use it as a `NEXT_PUBLIC_` variable.

## Optional delivery integration

```text
NEXT_PUBLIC_TERMINAL_AFRICA_PUBLIC_KEY=<Terminal Africa public key>
TERMINAL_AFRICA_SECRET_KEY=<Terminal Africa secret key>
```

Set the variables for the Production environment (and Preview if needed), then
redeploy. The login account must exist in the Supabase project named by
`NEXT_PUBLIC_SUPABASE_URL`; authentication users do not transfer between
projects automatically.
