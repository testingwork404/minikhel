# MiniKhel

An offline arcade built with Next.js App Router, TypeScript, and Tailwind CSS.

Run `npm ci` and `npm run dev` for development. Run `npm run build` followed by `npm run preview` to test the production export and service worker at http://localhost:3000.

On Netlify, the included configuration builds and publishes `out/`. Set `NEXT_PUBLIC_SITE_URL` to your canonical HTTPS origin when using a custom domain. If omitted, the build uses Netlify’s primary `URL`. Set `NEXT_PUBLIC_CONTACT_EMAIL` to a monitored inbox before publishing.

For a production build outside Netlify, set `NEXT_PUBLIC_SITE_URL` before building. With no valid public origin, the build still runs locally, adds `noindex`, and leaves the sitemap empty. Netlify deploy previews also use `noindex`. The `_redirects` file preserves exported pages and sends unknown routes to the static 404.

The service worker downloads the exported pages, assets, and app icons on first visit. Once it is active, the entire game library is available offline. Scores, the six most recently played games, game statistics, daily Wordle guesses, streaks, badges, and preferences are saved locally in the current browser.

Install MiniKhel from the header when the browser offers an install prompt. Install help covers browser menu installation and Safari’s Share → Add to Home Screen flow. The install flow and service worker require HTTPS or localhost.

## AdSense placements

Ads are off by default. For manual display ads, configure `NEXT_PUBLIC_ADSENSE_CLIENT_ID` and the slot IDs you want to enable, then rebuild. Keep AdSense Auto ads off if you want placement limited to these slots.

| Environment variable | Placement |
| --- | --- |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOP_BANNER` | Home, between the streak and game library |
| `NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR` | Home, outside the game grid on wide screens |
| `NEXT_PUBLIC_ADSENSE_SLOT_BELOW_GAME` | Game pages, after the instructions |
| `NEXT_PUBLIC_ADSENSE_SLOT_GAME_OVER` | After the instructions, first eligible when a round ends |

The `game-over-modal` placement renders in the page below the game and its instructions. It becomes eligible once per page visit and remains in that position through replays. Configure publisher approval, consent where applicable, and publisher-specific `ads.txt` before serving live ads.

## Adding a game

1. Add the game’s listing, instructions, and search metadata to `src/data/games.ts`. Set `pad` if it uses the shared D-pad.
2. Implement a board with `BoardProps` and add its lazy import in `src/components/game-page.tsx`. Call `actions.play()` on real play, `actions.score(points)` to update the score, and `useRoundResult(actions, finished)` with the board’s terminal state. Use `actions.resetScore()` when resetting a board without recording a new play. Pass an optional replay handler if replay should preserve a session or change modes.

The home card, route metadata, sitemap entry, and offline export follow automatically. Card art is optional.
