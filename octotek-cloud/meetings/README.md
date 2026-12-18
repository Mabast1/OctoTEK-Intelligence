# Pintella™ meetings

Lets any Pintella™ colleague join a Zoom, Google Meet or Microsoft Teams call under its own
name, role and animated tile, keep a live transcript, and write notes afterwards. Bots come
from Recall.ai; nothing in the call shows Recall branding.

- Worker: `octotek-meetings`, host `meet.pintella.ai` (config in `wrangler.jsonc`).
- State: one SQLite Durable Object per Pintella™ account (`AccountObject`: settings,
  colleagues, meetings, transcripts, notes) plus one `DirectoryObject` that maps handles and
  colleague addresses to accounts. No database.
- Sign-in: the desktop app sends its connector token (minted by the login worker), checked
  against the login worker's JWKS.

## How a colleague gets into a call

1. Paste a link in the colleague's Meetings tab, or invite the colleague's address
   (`<colleague>.<handle>@meet.pintella.ai`) to a calendar event.
2. Invites from someone the owner did not allow wait under "Needs your OK".
3. A few minutes before start the account alarm creates a Recall bot whose camera is the tile
   page `/tile/<signed token>` (name, role, avatar, speaking state; nothing else).
4. Recall posts status changes to `/v1/recall/status` and live words to
   `/v1/recall/realtime/<signed token>`. The desktop app watches `/v1/meetings/live`.
5. Someone says the colleague's name ("Nova, what did we decide?"). Claude writes a short
   spoken answer, ElevenLabs reads it in the colleague's voice, and the tile plays it into the
   call with a caption. Talking over it, or "Nova, stop", cuts it off; "Nova, you can leave"
   ends its visit. Each colleague picks one of 12 voices and can be set to never speak.
6. When the call ends, Claude writes notes (summary, decisions, action items, open questions).
   The app files them in the colleague's memory as `memory/meetings/<date>-<title>.md`.

Only the transcript is kept. Recall media is deleted after the call.

## Routes

| Route                                                                                                                                        | Who               |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `GET/PUT /v1/meetings/account`, `GET /v1/meetings/colleagues`, `PUT/DELETE /v1/meetings/colleagues/:botId`, `PUT .../avatar`                 | desktop app       |
| `GET/POST /v1/meetings`, `GET/DELETE /v1/meetings/:id`, `POST /v1/meetings/:id/leave\|approve\|decline`, `GET /v1/meetings/live` (WebSocket) | desktop app       |
| `GET /v1/meetings/voices/:voiceId/preview?name=` (sample clip)                                                                               | desktop app       |
| `DELETE /v1/meetings` (every meeting of the account), `POST /v1/meetings/:id/follow-up` (`{fresh, when}`: email draft from the notes)        | desktop app       |
| `GET /tile/:token`, `/tile/:token/avatar`, `/tile/:token/live`, `/tile/font.woff2`                                                           | Recall bot camera |
| `POST /v1/recall/status`, `POST /v1/recall/realtime/:token`                                                                                  | Recall            |
| email to `*@meet.pintella.ai`                                                                                                                | calendar invites  |

## Go live (once)

1. Recall.ai: create the workspace (region `us-west-2`), copy the API key. Add a webhook
   endpoint `https://meet.pintella.ai/v1/recall/status` for bot status events and copy its
   signing secret (`whsec_...`).
2. Secrets: `npx wrangler secret put` for `RECALL_API_KEY`, `RECALL_WEBHOOK_SECRET`,
   `TILE_SECRET` (any random 32+ characters), `ANTHROPIC_API_KEY` and `ELEVENLABS_API_KEY`
   (needs text to speech access; without it colleagues stay silent and only take notes).
3. Deploy: Cloudflare Workers Builds project `octotek-meetings` (root directory
   `/octotek-cloud/meetings`, build `npm ci`, deploy `npx wrangler deploy`) deploys on each push
   to its production branch. By hand: `npm ci && npx wrangler deploy` from this folder. Either
   adds the `meet.pintella.ai` custom domain (pintella.ai is a zone in the same account).
4. Email: in Cloudflare Email Routing for `meet.pintella.ai`, turn routing on and send the
   catch-all address to the Worker `octotek-meetings`.
5. Check: `curl https://meet.pintella.ai/v1/health`.

Zoom: since 2026-02-23 bots joining Zoom calls outside your own Zoom account need an
authorizing user in the call (Zoom's OBF rule). Calls hosted by someone who signed in with our
Zoom app work; others may hold the bot in the waiting room. A Zoom app is a later step.

## Develop

`npm ci`, then `npm run typecheck` and `npx vitest run`. `npx wrangler deploy --dry-run`
checks the bundle.

## Around the call

- While a call runs, every 6 new lines (at most once a minute) Claude re-reads it and keeps a
  running list of decisions, action items and open questions (`noticed:<meeting>`), pushed to the
  app as a `noticed` live event.
- A verified invite from its organizer that lists the colleague gets an iCalendar `REPLY`
  (`PARTSTAT=ACCEPTED`) sent back with `message.reply`, so the calendar shows it coming.
- After the notes, the app turns them into Jira issues or a Slack recap through the colleague's own
  chat (as an unsent message), or a follow-up email drafted here for the owner to edit and send.
