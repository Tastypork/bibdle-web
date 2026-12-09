# Bibdle web

One React app for the Bibdle Discord Activity and for unlimited web practice. Discord is the daily game. The website has no login and stores nothing on the server.

Puzzle text, answers, and the schedule stay on the server. This repo does not contain them.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173 for practice. Open http://127.0.0.1:5173/?activity=1 to walk the Discord shell without Discord. That preview uses `DiscordSDKMock` and the same mock API.

The dev server answers `/api/*` with a mock (MSW). Names, quotes, and passages in the mock are invented placeholder text.

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite, mock API |
| `npm test` | Unit tests |
| `npm run test:e2e` | Playwright smoke test against the mock |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run build` | Typecheck, production bundle, Netlify redirects |

`npm run dev` with `VITE_API_MODE=live` calls a real `/api` instead of the mock. Nothing proxies that locally unless you run a server on the same origin.

## Environment variables

No `.env` file is committed. Do not put tokens, client secrets, or database URLs in this repo.

| Variable | Where | Meaning |
| --- | --- | --- |
| `VITE_API_MODE` | Build / dev | `mock` or `live`. Dev defaults to `mock`. A production build defaults to `live`, and the mock is left out of that bundle. |
| `BIBDLE_API_ORIGIN` | Netlify build | HTTPS origin of bibdle-server, with no path, user, or password. The build writes `/api/*` → `{origin}/api/:splat` (status 200) into `dist/_redirects`. If it is unset, `/api/*` is not proxied. |

Set both in the Netlify UI. `BIBDLE_API_ORIGIN` is a build setting, not a secret. The Discord client secret stays on bibdle-server.

Until bibdle-server is deployed, set `VITE_API_MODE=mock` on the Netlify site so preview deploys stay playable.

## Discord Activity setup

The application id `1577068495051558932` is public and is in the client. Someone with the Discord application has to do the rest:

1. In the Developer Portal, turn on the Activity (embedded app) for this application.
2. Add a URL mapping from the Activity to the Netlify origin (the preview or production URL). The mapping has to be the exact origin the Activity iframe loads. Discord only allows mapped origins.
3. The Activity asks for OAuth scopes `identify` and `guilds.members.read`. The Embedded App SDK does the authorize step inside Discord. The client posts the code to `POST /api/auth/discord`. bibdle-server exchanges it with the client secret. Share does not add a scope.
4. This Discord app is Activity-only. It has no bot user. `POST /api/share` posts the card when the server can. When the response is `{ "share": "client" }`, the Activity opens Discord's share-moment dialog (`openShareMomentDialog` in Embedded App SDK 2.5.0) after uploading the PNG with the player's existing token. That dialog is desktop and web only. If it cannot open, or this page is the website rather than the Activity, the share text is copied instead.
5. Launch from a channel's Apps menu. `?game=classic` (or quote, emoji, verse, scripture-or-shakespeare) opens that game, which is how `/start` can deep-link.

Local `?activity=1` does not talk to Discord.

## What the client does

- Same-origin `/api/*` only. The Netlify rewrite is the proxy.
- Guess lists are fetched from `GET /api/guess-list`, not shipped as puzzle files.
- Feedback, hints, and the reveal come from the server. The client does not score points and does not show an answer early.
- Practice keeps the last 500 seen puzzle ids per game in `localStorage` and sends them to `POST /api/practice/:game/next`.
- Result cards and the day card are drawn in the browser as 1200×1200 PNGs. Share uploads that PNG to `POST /api/share`. A `{ "share": "client" }` response opens Discord's share-moment dialog; otherwise the share text is copied.
- The five-box row, share text, and card layout live in `src/share/`.
- A reveal portrait is loaded only from `reveal.portrait_url` (`/api/game/:game/portrait`, or the practice route), with the session token when the client has one. There is no `/portraits/{id}` fallback. A DM can still play; Share to channel is not offered there.

## Tests

Unit tests cover alias matching, nudges, share text, the seen list, play/reveal/review, card layout (including the streak badge on the avatar), the guess list, leaderboard rows, and the mock's tile rules.

`npm run test:e2e` runs against the mock:

- `smoke.spec.ts` plays a practice Classic game, a full activity day through to the day card, and visits the Leaderboard and Guide tabs.
- `viewports.spec.ts` plays every game at 360×640, 390×844, 412×915, 844×390, 768×1024 and 1440×900. It checks that the page never scrolls, the guess box stays on screen, Classic tiles are equal squares of at least 28px, no text is under 11px, nothing is shrunk with a transform, and no scrollbar is drawn. It also covers the keyboard-up layout, the picture-in-picture card, and reduced motion.
- `review.spec.ts` checks the game rules shown on screen and the leaderboard's empty and failed states.
- `screenshots.spec.ts` (`npm run screenshots`) saves phone and desktop pictures to `test-results/screens`. Set `BIBDLE_SHOTS` to save them somewhere else.

Mock switches, all on the page address: `?activity=1` (activity mode), `?mock_streak=12`, `?mock_avatar=<url>`, `?mock_board=empty` or `?mock_board=error`.
