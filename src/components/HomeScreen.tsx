import { useEffect, useState } from "react";
import { POKEBALL_URL, type Generation } from "../data/pokemon";
import { saveSettings, type ColorMode, type GameSettings } from "../lib/settings";

type Props = {
  settings: GameSettings;
  stats: { games: number; average: number; best: number };
  onStart: (settings: GameSettings) => void;
  onResetStats: () => void;
};

const GENERATIONS: { value: Generation; label: string; sub: string }[] = [
  { value: 1, label: "Gen I", sub: "Kanto" },
  { value: 2, label: "Gen II", sub: "Johto" },
  { value: 3, label: "Gen III", sub: "Hoenn" },
];

export function HomeScreen({ settings, stats, onStart, onResetStats }: Props) {
  const [generations, setGenerations] = useState<Generation[]>(
    settings.generations,
  );
  const [colorMode, setColorMode] = useState<ColorMode>(settings.colorMode);

  const toggleGeneration = (gen: Generation) => {
    const next = generations.includes(gen)
      ? generations.filter((g) => g !== gen)
      : [...generations, gen].sort();
    if (next.length === 0) return; // at least one generation must stay selected
    setGenerations(next);
    saveSettings({ generations: next, colorMode });
  };

  const setMode = (mode: ColorMode) => {
    setColorMode(mode);
    saveSettings({ generations, colorMode: mode });
  };

  const start = () => onStart({ generations, colorMode });

  const resetStats = () => {
    if (window.confirm("Reset all stats? This can't be undone.")) {
      onResetStats();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") start();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [generations, colorMode]);

  return (
    <div
      className="min-h-[100dvh] flex flex-col items-center justify-center px-4
        pt-[calc(env(safe-area-inset-top)+2rem)]
        pb-[calc(env(safe-area-inset-bottom)+2rem)]"
    >
      <div className="w-full max-w-sm flex flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src={POKEBALL_URL}
            alt=""
            width={72}
            height={72}
            className="pixelated drop-shadow-[0_10px_30px_rgba(239,68,68,0.4)]"
          />
          <div>
            <h1 className="font-display text-xl text-pokeyellow tracking-tight">
              POKÉGUESSER
            </h1>
            <p className="text-xs text-ink-400 uppercase tracking-[0.25em] mt-1">
              SVD edition
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full">
          <MiniStat label="Games" value={stats.games} accent="text-pokeyellow" />
          <MiniStat
            label="Avg"
            value={stats.average.toFixed(1)}
            accent="text-pokeblue"
          />
          <MiniStat label="Best" value={stats.best} accent="text-pokered" />
        </div>

        <button
          type="button"
          onClick={resetStats}
          className="-mt-6 text-[10px] uppercase tracking-widest text-ink-500
            hover:text-pokered transition"
        >
          Reset stats
        </button>

        <div className="w-full panel p-4 space-y-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-ink-400 mb-2">
              Generation
            </p>
            <div className="flex gap-2">
              {GENERATIONS.map((g) => {
                const active = generations.includes(g.value);
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => toggleGeneration(g.value)}
                    aria-pressed={active}
                    className={`flex-1 rounded-xl border px-2 py-2 text-center transition active:scale-95 ${
                      active
                        ? "border-pokeyellow bg-pokeyellow/10 text-pokeyellow"
                        : "border-ink-700 bg-ink-800/80 text-ink-300"
                    }`}
                  >
                    <div className="font-display text-[11px]">{g.label}</div>
                    <div className="text-[10px] text-ink-400 mt-0.5">{g.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-ink-400 mb-2">
              Difficulty
            </p>
            <div className="flex gap-2">
              <ModeButton
                active={colorMode === "grayscale"}
                onClick={() => setMode("grayscale")}
                title="Grayscale"
                sub="Harder"
              />
              <ModeButton
                active={colorMode === "color"}
                onClick={() => setMode("color")}
                title="Color"
                sub="Easier"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={start}
          className="w-full font-display text-xs px-5 py-4 rounded-xl
            bg-pokered text-white border border-pokered/60
            hover:brightness-110 active:scale-[0.98] transition
            shadow-[0_10px_30px_-10px_rgba(239,68,68,0.7)]"
        >
          START <span className="opacity-60 ml-2">↵</span>
        </button>
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className="flex-1 panel px-3 py-2 text-center">
      <div className="text-[9px] uppercase tracking-widest text-ink-400">
        {label}
      </div>
      <div className={`font-display text-base ${accent}`}>{value}</div>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  title,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 rounded-xl border px-2 py-2 text-center transition active:scale-95 ${
        active
          ? "border-pokeblue bg-pokeblue/10 text-pokeblue"
          : "border-ink-700 bg-ink-800/80 text-ink-300"
      }`}
    >
      <div className="font-display text-[11px]">{title}</div>
      <div className="text-[10px] text-ink-400 mt-0.5">{sub}</div>
    </button>
  );
}
