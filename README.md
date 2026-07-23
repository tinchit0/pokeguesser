# PokéGuesser · SVD edition

Guess the Pokémon from an SVD-compressed sprite. Every wrong guess unlocks
one more singular value — the higher the rank, the sharper the image and
the lower your score.

Pure React + TypeScript SPA, no backend — the roster is the 152 Gen-1
Pokémon (`src/data/pokemon.ts`), sprites live in `public/img/`. The SVD
is computed live in a Web Worker using the covariance-matrix method
(`AᵀA` → Jacobi eigendecomposition → `U = A·V·diag(1/q)`), so the
factorization is computed once per Pokémon and every subsequent
rank-N reconstruction is essentially free.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

For a production build:

```bash
npm run build
npm run preview      # serves dist/ on :4173
```

Or with Docker:

```bash
docker build -t pokeguesser .
docker run --rm -p 8080:80 pokeguesser
```

## Keyboard controls (desktop)

| Key | Action |
| --- | --- |
| `/` | Focus the search from anywhere |
| `↵` | Submit the highlighted suggestion (search focused) · focus the search (playing, not focused) · new game (game over, not focused) |
| `↑` `↓` | Move through suggestions (search focused) |
| `Tab` | Autocomplete the highlighted name (search focused) |
| `⎋` | Clear the search, or blur it if already empty |
| `N` | New game (when the search is not focused) |
| `Alt+R` | Reveal one more singular value (costs a point) — works even while typing |
| `Alt+G` | Give up and reveal the answer — works even while typing |

On touch devices (viewport-detected, not user-agent), a mobile shell
replaces the `<input>` and keyboard shortcuts with a custom on-screen
keyboard (`MobileKeyboard`) and dedicated reveal/give-up buttons;
aggregate stats and the full stats panel move behind an ⓘ info drawer.

## Scoring

Score per win: `max(0, 11 − N)` where `N` is the current rank when you
guessed right. Giving up scores 0. Total score, average score per game,
and your best single round are persisted to `localStorage`.
