[中文](develop.md) · **English**

# Run and develop

[Home](../README.en.md) · [How to play](play.en.md) · [Rankings & chat](world.en.md) · [Media rights](../THIRD_PARTY_NOTICES.en.md)

## Start locally

Use Node.js 22.17 or a compatible newer release and npm. The first install needs internet access. From the repository root, run

```sh
npm ci && npm start
```

[Open the game](http://127.0.0.1:8792/) and check that [healthz](http://127.0.0.1:8792/healthz) returns `{"ok":true}`. Press Ctrl+C to stop. Run `npm start` again after source changes. The server listens on loopback and needs no production secrets.

Wrangler simulates the Worker and Durable Objects. State lives in `.wrangler/local`. Local sessions, chat and scores are isolated from the live site. The local server skips scheduled reviews, so new messages stay pending by default. You can play without an inference service even if Wrangler warns about the AI binding. Only use fictional test data.

## Find your way around

| Feature | Entry points |
| --- | --- |
| Pointer, keyboard, touch and timed challenges | [Input and clock](../src/main.ts) · [Scoring, combos and recipes](../src/model.ts) |
| Animation and character | [Actions and impacts](../src/game.ts) · [Character layers](../src/role.ts) |
| Reactions | [Lenses](../src/glass.ts) · [Reactions](../src/reaction.ts) · [Expressions](../src/expression.ts) · [Pig mode](../src/pig.ts) |
| Presentation | [Audio](../src/audio.ts) · [Languages](../src/i18n.ts) · [Guide text](../src/guide-text.ts) · [Layout](../src/style.css) |
| Shared features | [Chat](../src/chat.ts) · [Ranking client](../src/rank.ts) · [Leaderboard UI](../src/rank-view.ts) |
| Cloud service | [Routes](../edge/index.ts) · [SQLite](../edge/store.ts) · [Score checks](../edge/rank.ts) · [Review](../edge/review.ts) · [Validation](../server/validation.ts) |

## Draw your own character

Edit the [puppet SVG](../artwork/actor.svg) and export a transparent `actor.webp` in `artwork/`. The runtime reads the WebP. On the 1024 × 1536 canvas the lens centers are near (415, 570) and (633, 562), and the nose near (520, 645). If the outline changes, update masks, hit areas and test targets together.

For a separate art pack, place `actor.webp` and a landscape background called `court.webp` in a directory outside the repository. Set `LOCAL_PACK` to that directory before building. The default courtyard is 1983 × 793. The build copies both files to `dist/pack/`. Distribute only assets you have rights to use. Keep private artwork and builds out of Git.

## Test your changes

```sh
npm run verify && npm run test:edge
```

This runs both type checks, unit tests, the frontend build, a Worker dry run, storage tests and simulated scheduled reviews. Inference is mocked and nothing is deployed.

```sh
npx playwright install chromium webkit firefox
node tests/layout.mjs
node tests/guide.mjs
node tests/pig.mjs
node tests/reaction.mjs
node tests/restore.mjs
```

Run browser checks one at a time. Each starts its own test page. The layout suite covers 45 viewport sizes and 14 languages. Test on physical phones as well as emulated touch screens.

For end-to-end tests, stop any existing development server and use a fresh test checkout with dependencies installed. In the first terminal, create a random local test secret and start the server. The command refuses to overwrite an existing file.

```sh
node -e "require('node:fs').writeFileSync('.dev.vars','MOD_KEY='+require('node:crypto').randomBytes(32).toString('hex')+'\\n',{mode:0o600,flag:'wx'})"
npm start
```

In another terminal, run these tests in order. They write fictional comments and scores to local storage.

```sh
npm run smoke
node tests/rank.mjs
node tests/combo.mjs
```

## Deploy your own instance

The [sample configuration](../wrangler.jsonc) uses a separate service name and has no production domain binding. Set your own name, update the [privacy notice](../src/privacy.ts) and replace the contact address in [index.html](../index.html). Review usage and billing settings for Workers, Durable Objects and Workers AI in your Cloudflare account before deploying.

```sh
npx wrangler login
npm run verify
npx wrangler deploy
npx wrangler secret put MOD_KEY
```

Enter the admin secret at the prompt. Keep it out of source code, issues, URLs and browser scripts. Admin requests are denied until the secret is configured. Preserve the WORLD binding and migrations. A new service or object name may point to a fresh database. The game uses same-origin endpoints and requires WebSocket support from any proxy. Verify HTTPS, the health endpoint, anonymous sessions, rankings and review after deployment.

### Review chat

Scheduled checks run every 10 minutes. Failed self-checks or uncertain classifications leave comments pending. Reports and deletion requests still need operator attention. From a trusted server, send JSON to your own `POST /api/admin` with Bearer authentication. Use `automation` for recent runs, `queue` for pending posts and `reports` for flags. See [command definitions](../edge/index.ts). Keep admin responses, reports and raw databases private.

### Back up and roll back

Stop the local server before copying `.wrangler/local` to protected storage. Test restores in an isolated copy. Durable Objects manage SQLite in production. Record the running version before deployment. Rehearse migrations and recovery in isolation before changing storage. Rolling back application code alone leaves database changes in place.
