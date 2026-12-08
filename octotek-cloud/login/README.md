# OctoTEK login service

Sign-in and settings sync for the OctoTEK desktop app. It speaks the same
`/v1/desktop/auth/*` contract the app already uses (inherited from upstream
Orca Cloud), backed by [Supabase Auth](https://supabase.com/docs/guides/auth),
and adds `/v1/octotek/settings` for settings sync. It runs as one Vercel
function.

## What it does

| Endpoint | Purpose |
| --- | --- |
| `GET /v1/desktop/auth/authorize` | Sign-in page: email code, plus GitHub/Google if enabled |
| `POST /v1/desktop/auth/session` | Swaps the one-time code (with PKCE) for tokens, profile and capabilities |
| `POST /v1/desktop/auth/refresh` | Renews tokens (Supabase refresh token rotation) |
| `POST /v1/desktop/auth/capabilities` | Profile, personal workspace and feature flags |
| `POST /v1/desktop/auth/profile`, `/org` | Rename yourself; one personal workspace per person |
| `POST /v1/desktop/auth/logout` | Revokes the session |
| `POST /v1/desktop/auth/relay-token`, `/connector-token` | `501` until phases 2 and 4 |
| `GET`/`PUT /v1/octotek/settings` | Synced settings, newest change wins per setting |

The app's access token is the Supabase access token, so settings reads and
writes run as that user under row level security.

## Set up (about 20 minutes)

1. **Supabase project.** Create a project at supabase.com. In *SQL Editor*, run
   `supabase/migrations/0001_octotek_login.sql`.
2. **Email code template.** In *Authentication > Emails > Magic Link*, make the
   body show the code, for example `Your OctoTEK sign-in code is {{ .Token }}`.
   For real users, add your own SMTP sender in *Authentication > Emails > SMTP*
   (the built-in one is rate limited).
3. **Optional GitHub/Google.** In *Authentication > Sign In / Providers*, turn on
   GitHub and/or Google with an OAuth app from each. In *Authentication > URL
   Configuration*, add `https://<your login address>/v1/desktop/auth/oauth-callback**`
   to the redirect allow list.
4. **Vercel project.** Import this repository in Vercel, set *Root Directory* to
   `octotek-cloud/login`, framework *Other*. Add these environment variables:

   | Name | Value |
   | --- | --- |
   | `OCTOTEK_PUBLIC_URL` | The deployment's https address, e.g. `https://octotek-login.vercel.app` |
   | `SUPABASE_URL` | *Project Settings > API > Project URL* |
   | `SUPABASE_ANON_KEY` | *Project Settings > API > anon public* |
   | `SUPABASE_SERVICE_ROLE_KEY` | *Project Settings > API > service_role* (secret) |
   | `OCTOTEK_CODE_SECRET` | A long random string, e.g. `openssl rand -base64 48` (secret) |
   | `OCTOTEK_OAUTH_PROVIDERS` | Optional: `github,google` |

5. **Check it.** `https://<address>/v1/health` answers `{"ok":true}`.
6. **Point the app at it.** Set `OCTOTEK_LOGIN_URL` in
   `src/shared/branding/cloud-sign-in.ts` to the address, then build a release.
   That one change turns on the Sign in button and settings sync.

Free plans cover personal use. Supabase pauses free projects after about a week
without traffic; settings checks from a running app keep it awake, or move to
Pro to rule it out.

## Develop

```sh
npm install
npm test
npm run typecheck
```

To try the app against a local or preview deployment without changing the
constant, run an unpackaged build with `ORCA_CLOUD_API_URL=<address>` and
`ORCA_CLOUD_CLIENT_ID=octotek-desktop` after setting `OCTOTEK_LOGIN_URL` to the
same address.
