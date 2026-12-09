# OctoTEK connector

The cloud side of OctoTEK's GitHub connector, at parity with Orca Cloud's: a person mentions a
colleague in an issue or pull request comment (`@octotek-bots ranger fix the login`), the
colleague's computer picks it up and answers in the thread, GitHub events start colleague
automations, and pull request events reach the worker that opened the pull request.

It speaks the open-source wire contract in `cloud/packages/connector-contract` (read from source,
see `wrangler.jsonc`), so the desktop app needs no changes beyond its address
(`OCTOTEK_CONNECTOR_URL` in `src/shared/branding/cloud-sign-in.ts`).

- Runs on Cloudflare Workers with two SQLite Durable Objects: `AccountObject` (one per OctoTEK
  account: its machines' hellos, delivery queues, held polls, wake sockets, GitHub threads) and
  `DirectoryObject` (one, named `global`: GitHub links, connect trips, installations, webhook dedupe
  and the GitHub App's keys). No database.
- Tokens: the login worker mints them at `POST /v1/desktop/auth/connector-token` (ES256, audience
  `orca-connector`, with a wake token for `orca-connector-wake`) and this service checks them
  against the login worker's `/.well-known/jwks.json`.
- Colleagues act on GitHub through the GitHub App (replies, reactions, reads), and as their owner
  through `gh` on the owner's computer (opening and reviewing pull requests).

Not here yet: Slack, Linear and Discord (dropped), teammate sharing, access requests and hooks;
the desktop reads those routes' bare 404 as "not offered".

## Routes

| Route | What |
| --- | --- |
| `PUT /v1/connector/hello`, `POST …/poll`, `…/acks`, `…/events`, `…/replies`, `…/actions` | The machine side of the contract |
| `GET /v1/connector/wake` (WebSocket) | "Poll now" socket; idle sockets hibernate |
| `GET …/github/state`, `POST …/github/connect`, `…/connect/redeem`, `DELETE …/github/link`, `PUT …/github/default-bot`, `GET …/github/users` | Connecting GitHub from the app |
| `GET /v1/connector/links`, `DELETE /v1/connector/links/github/github.com/<id>` | Linked GitHub people |
| `POST /v1/github/webhook` | The GitHub App's webhooks |
| `GET /v1/github/callback` | GitHub sign-in and install return |
| `GET /v1/github/app/setup` | One-click creation of the GitHub App (once) |
| `GET /v1/health` | `{ ok, github }` |

## Setup

1. Cloudflare, account "Mabast@octotek.io's Account": Workers & Pages, Create, Import a
   repository, `Mabast1/octotek-intelligence`. Project name `octotek-connector`, root directory
   `octotek-cloud/connector`, build command `npm ci`, deploy command `npx wrangler deploy`. The
   custom domain `connector.octotek.io` comes from `wrangler.jsonc`. Until this folder is on
   `main`, set the production branch (Settings, Build) to the branch that holds it. Each push to
   that branch deploys.
2. Login worker: deploy the version with `/v1/desktop/auth/connector-token`.
3. Signed in to GitHub as `Mabast1`, open `https://connector.octotek.io/v1/github/app/setup` and
   press Create. GitHub creates the app "OctoTEK Bots" (`@octotek-bots`) and sends the browser back;
   the service keeps the app's keys. Nothing to paste. To use an existing app instead, set the six
   `GITHUB_*` secrets listed in `wrangler.jsonc`.
4. In OctoTEK, open a colleague's GitHub settings and connect GitHub: sign in, then install the app
   on the repositories it may work in.

`https://connector.octotek.io/v1/health` answers `{"ok":true,"github":true}` once it is ready.

## Develop

```sh
npm ci
npm test         # vitest
npm run typecheck
npx wrangler deploy --dry-run --outdir /tmp/connector
```
