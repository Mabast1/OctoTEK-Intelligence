# OctoTEK relay

Lets the OctoTEK phone app reach the desktop app from anywhere. It runs Orca's open-source
relay (`cloud/apps/relay-edge`) unchanged on Cloudflare Workers with Durable Objects, so it
needs no database.

- Config: `wrangler.jsonc` in this folder.
- Hosts: `relay.octotek.io` (director, what the phone and desktop call) and
  `relay-edge.octotek.io` (the relay sockets).
- Sign-in: tokens are minted by the login worker at `/v1/desktop/auth/relay-token` and checked
  against its `/.well-known/jwks.json`.
- Deploys: Cloudflare Workers Builds project `octotek-relay`, root directory `/cloud`,
  build `pnpm install --frozen-lockfile --ignore-scripts`, deploy
  `cd apps/relay-edge && npx wrangler deploy -c ../../../octotek-cloud/relay/wrangler.jsonc`.
- Secret to set once in the dashboard: `ADMIN_SIGNING_KEY` (any random 32+ characters).
