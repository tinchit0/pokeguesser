const KEY = "pokeguesser:v1";

type Persisted = {
  best: number;
};

export function loadBest(): number {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return 0;
    return (JSON.parse(raw) as Persisted).best ?? 0;
  } catch {
    return 0;
  }
}

export function saveBest(best: number): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ best } satisfies Persisted));
  } catch {
    /* ignore */
  }
}
