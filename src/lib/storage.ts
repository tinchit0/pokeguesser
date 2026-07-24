const KEY = "pokeguesser:v2";

export type Stats = {
  gamesPlayed: number;
  totalScore: number;
  bestRound: number;
};

export const DEFAULT_STATS: Stats = { gamesPlayed: 0, totalScore: 0, bestRound: 0 };

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<Stats>;
    return {
      gamesPlayed: parsed.gamesPlayed ?? 0,
      totalScore: parsed.totalScore ?? 0,
      bestRound: parsed.bestRound ?? 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: Stats): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* ignore */
  }
}
