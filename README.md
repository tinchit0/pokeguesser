# PokéGuesser · SVD edition

Guess the Pokémon from an SVD-compressed sprite. Every wrong guess unlocks
one more singular value — the higher the rank, the sharper the image and
the lower your score.

Pure React + TypeScript SPA. The SVD is computed live in a Web Worker
using the covariance-matrix method (`AᵀA` → Jacobi eigendecomposition →
`U = A·V·diag(1/q)`), so the factorization is computed once per Pokémon
and every subsequent rank-N reconstruction is essentially free.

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

## Keyboard controls

| Key | Action |
| --- | --- |
| `↵` | New game / refocus the search |
| `↑` `↓` | Move through suggestions |
| `Tab` | Autocomplete the highlighted name |
| `⎋` | Clear the search (or blur it) |
| `/` | Focus the search from anywhere |
| `Space` | Reveal one more singular value (costs a point) |
| `G` | Give up and reveal the answer |
| `N` | New game (when the search is not focused) |

## Scoring

Score per win: `max(0, 11 − N)` where `N` is the current rank when you
guessed right. Giving up scores 0. Total score, average score per game,
and your best single round are persisted to `localStorage`.
