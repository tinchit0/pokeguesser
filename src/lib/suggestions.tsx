import { normalize } from "../data/pokemon";

const MAX_SUGGESTIONS = 6;

/** Score a candidate; lower is better. -1 means no match. */
function scoreMatch(candidate: string, normQuery: string): number {
  if (!normQuery) return 0;
  const idx = candidate.indexOf(normQuery);
  if (idx === -1) return -1;
  // Prefer prefix matches, then earlier matches, then shorter names.
  return idx * 100 + candidate.length;
}

/** Top matching names from `pool` for a (possibly raw, unnormalized) query. */
export function getSuggestions(
  query: string,
  pool: readonly string[],
  max = MAX_SUGGESTIONS,
): string[] {
  const normQuery = normalize(query);
  if (!normQuery) return [];
  const scored: Array<{ name: string; score: number }> = [];
  for (const name of pool) {
    const score = scoreMatch(normalize(name), normQuery);
    if (score >= 0) scored.push({ name, score });
  }
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, max).map((s) => s.name);
}

/** Highlights the (normalized) matched substring of `query` within `name`. */
export function highlightMatch(name: string, query: string): React.ReactNode {
  if (!query) return name;
  const nName = normalize(name);
  const nQuery = normalize(query);
  const idx = nName.indexOf(nQuery);
  if (idx === -1) return name;

  // Map normalized index back to original-name index by walking both
  // strings together (since normalize() only removes characters).
  let origStart = -1;
  let origEnd = -1;
  let nPos = 0;
  for (let i = 0; i < name.length; i++) {
    const norm = normalize(name[i]);
    if (norm.length === 0) continue;
    if (nPos === idx && origStart === -1) origStart = i;
    nPos += norm.length;
    if (nPos === idx + nQuery.length) {
      origEnd = i + 1;
      break;
    }
  }
  if (origStart === -1 || origEnd === -1) return name;

  return (
    <>
      {name.slice(0, origStart)}
      <mark className="bg-pokeyellow/30 text-pokeyellow rounded px-0.5">
        {name.slice(origStart, origEnd)}
      </mark>
      {name.slice(origEnd)}
    </>
  );
}
