import type { Generation } from "../data/pokemon";

const KEY = "pokeguesser:settings:v1";

export type ColorMode = "color" | "grayscale";

export type GameSettings = {
  generations: Generation[];
  colorMode: ColorMode;
};

const DEFAULT_SETTINGS: GameSettings = {
  generations: [1],
  colorMode: "grayscale",
};

function isGeneration(n: unknown): n is Generation {
  return n === 1 || n === 2 || n === 3;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const generations = Array.isArray(parsed.generations)
      ? parsed.generations.filter(isGeneration)
      : [];
    return {
      generations: generations.length > 0 ? generations : DEFAULT_SETTINGS.generations,
      colorMode: parsed.colorMode === "color" ? "color" : "grayscale",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}
