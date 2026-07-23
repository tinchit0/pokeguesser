# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

PokéGuesser (SVD edition) — guess the Pokémon from a low-rank SVD
reconstruction of its sprite. Every wrong guess unlocks one more singular
value, sharpening the image but lowering the potential score. Pure
React + TypeScript SPA (Vite), no backend, no API — all game state is
client-side and only aggregate stats (total score, games played, best
round) are persisted, in `localStorage`.

## Commands

```bash
npm install
npm run dev          # Vite dev server, http://localhost:5173
npm run build         # tsc -b (project references) + vite build -> dist/
npm run preview       # serve dist/ at :4173
npm run typecheck     # tsc -b --noEmit
```

There is no lint script and no test suite configured in this repo —
don't assume `npm test` or `npm run lint` exist.

Docker / deploy:

```bash
docker build -t pokeguesser .
docker run --rm -p 8080:80 pokeguesser
```

`scripts/deploy` builds the image, ships it to `$DEPLOY_HOST` over
`docker save | ssh ... docker load`, copies `compose.yml`, and runs
`docker compose up -d` remotely. Requires `DEPLOY_HOST` and
`DEPLOY_PATH` env vars. Treat this as a real deployment action, not a
routine dev command.

## Architecture

### The SVD pipeline (the core mechanic)

1. `src/lib/image.ts` loads a Pokémon PNG (`public/img/<Name>.png`),
   composites it over white, and converts it to a flat 256×256 grayscale
   byte matrix (Rec. 601 luma). This matrix is the `A` in `A = U·Σ·Vᵀ`.
2. `src/lib/svd.ts` is the actual linear algebra: a cyclic-Jacobi
   symmetric eigendecomposition (`jacobiEig`) is run on the small n×n
   covariance matrix `AᵀA`, then `U = A·V·diag(1/q)` gives the thin SVD.
   `reconstructRank` builds a rank-N approximation from cached
   `{u, q, v}` — this is the cheap part, safe to call on every guess.
3. `src/workers/svd.worker.ts` runs both steps inside a dedicated Web
   Worker so the expensive full decomposition (done once per Pokémon,
   on `init`) never blocks the main thread. Reconstructions for a new
   rank (`render`) are near-instant against the cached factorization.
   Pixel buffers are transferred (not copied) both ways via
   `postMessage(msg, [buffer])`.
4. `src/hooks/useSvdGame.ts` owns all game state (status, target,
   current rank, wrong guesses, aggregate stats, message banner) and is
   the single source of truth. It talks to the worker directly via
   `postMessage`/event listeners rather than a request/response
   wrapper — matching on `msg.type` and, for renders, on `msg.rank` to
   discard stale in-flight responses.

When changing scoring, reveal behavior, or the win/lose flow, that
hook is almost always the right place — UI components are dumb
consumers of the `SvdGame` object it returns.

### UI shell selection

`src/App.tsx` calls `useSvdGame()` once and picks between
`DesktopGame` and `MobileGame` based on `useMediaQuery("(pointer:
coarse) and (max-width: 639px)")`. Both shells receive the same
`game: SvdGame` object as a prop (no context) and independently render
`Header`/`ImagePanel`/`StatsPanel`, so a change to game state shape
must be reflected in both shells (`src/components/DesktopGame.tsx` and
`src/components/mobile/MobileGame.tsx`).

- Desktop: real `<input>`-driven `GuessCombobox` (autocomplete,
  arrow-key navigation) plus global `keydown` shortcuts wired directly
  in `DesktopGame.tsx` (`/` focus search, `Enter` context-sensitive,
  `N` new game, `Alt+R` reveal, `Alt+G` give up — Alt is used
  specifically because it doesn't collide with typing a Pokémon name
  while the input is focused).
- Mobile: no OS keyboard. `MobileKeyboard` is a custom on-screen
  keyboard driving a `query` string in `MobileGame.tsx`; a visually
  hidden `<input>` (`sr-only`) exists only to receive real keyboard
  events for arrow/enter/escape handling and accessibility. Layout is a
  fixed top bar + flexible viewing area + anchored bottom dock so the
  keyboard/CTA never shift regardless of image or suggestion-chip
  height (see the comment in `MobileGame.tsx` above the viewing area).
  Extra game info (aggregate stats/full stats) lives behind
  `MobileInfoDrawer`, opened from an ⓘ button, since the mobile layout
  has no room for a persistent header.

### Data

- `src/data/pokemon.ts` holds the static roster (the 152 Gen-1
  Pokémon), `normalize()` (lowercase, strip diacritics/punctuation, for
  fuzzy guess matching), and `pokemonImageUrl()`.
- `public/img/*.png` are the sprites referenced by that URL builder.
- `data/pokemon.csv` is a Kaggle-style Pokémon stats dataset sitting in
  the repo but **not read by the app at runtime** — treat it as
  reference data only, not a dependency to wire through.

### Persistence

`src/lib/storage.ts` is a thin `localStorage` wrapper around a single
`Stats` record (`gamesPlayed`, `totalScore`, `bestRound`) computed in
`useSvdGame.ts` — a win adds its score to `totalScore` and bumps
`bestRound` if it's a new high; a give-up only bumps `gamesPlayed`
(worth 0). Per-game average is derived (`totalScore / gamesPlayed`),
not stored. If you add new persisted stats, extend `Stats` there
rather than adding parallel `localStorage` keys elsewhere.

### Styling

Tailwind with a small custom theme in `tailwind.config.js`: a `ink`
neutral scale plus `pokeyellow`/`pokered`/`pokeblue` accents, a pixel
display font (`font-display`) for headings/scores, and a monospace
body font. `.pixelated` (in `src/index.css`) forces crisp, non-blurred
sprite scaling and should be applied to any new pixel-art image
element.
