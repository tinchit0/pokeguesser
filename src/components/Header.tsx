import { POKEBALL_URL } from "../data/pokemon";

type Props = {
  stats: {
    games: number;
    average: number;
    best: number;
  };
  onBack?: () => void;
};

export function Header({ stats, onBack }: Props) {
  return (
    <header className="flex items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            title="Back to menu (Esc)"
            className="h-9 w-9 shrink-0 rounded-full border border-ink-700 bg-ink-800/80
              text-ink-300 hover:text-ink-50 active:scale-95 transition"
          >
            ←
          </button>
        )}
        <img
          src={POKEBALL_URL}
          alt=""
          width={36}
          height={36}
          className="pixelated drop-shadow-[0_2px_8px_rgba(239,68,68,0.4)]"
        />
        <div>
          <h1 className="font-display text-base sm:text-lg text-pokeyellow tracking-tight">
            POKÉGUESSER
          </h1>
          <p className="text-[10px] sm:text-xs text-ink-400 uppercase tracking-[0.25em]">
            SVD edition
          </p>
        </div>
      </div>

      <div className="flex items-stretch gap-2 text-right">
        <Stat label="Games" value={stats.games} accent="text-pokeyellow" />
        <Stat label="Avg" value={stats.average.toFixed(1)} accent="text-pokeblue" />
        <Stat label="Best" value={stats.best} accent="text-pokered" />
      </div>
    </header>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className="panel px-3 py-1.5 min-w-[5rem]">
      <div className="text-[9px] uppercase tracking-widest text-ink-400">
        {label}
      </div>
      <div className={`font-display text-base ${accent}`}>{value}</div>
    </div>
  );
}
