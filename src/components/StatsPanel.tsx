type Props = {
  rank: number;
  maxRank: number;
  attempts: number;
  potentialScore: number;
  wrongGuesses: readonly string[];
  computeDurationMs: number | null;
};

const FULL_BYTES = 256 * 256 * 4; // 262144

export function StatsPanel({
  rank,
  maxRank,
  attempts,
  potentialScore,
  wrongGuesses,
  computeDurationMs,
}: Props) {
  const dataShown = rank * (256 + 256 * 4 + 1);
  const compressionPct = ((1 - dataShown / FULL_BYTES) * 100).toFixed(2);

  return (
    <div className="panel p-5 space-y-5 text-sm">
      <Section title="SVD">
        <Row k="Singular values" v={`${rank} / ${maxRank}`} highlight />
        <Row k="Data shown" v={`${formatBytes(dataShown)}`} />
        <Row k="vs. full image" v={`${formatBytes(FULL_BYTES)}`} muted />
        <Row k="Compression" v={`${compressionPct}%`} />
        {computeDurationMs !== null && (
          <Row k="SVD time" v={`${computeDurationMs.toFixed(0)} ms`} muted />
        )}
      </Section>

      <Section title="Score">
        <Row k="Attempts" v={`${attempts}`} />
        <Row
          k="Potential score"
          v={`${potentialScore}`}
          highlight={potentialScore > 0}
        />
      </Section>

      {wrongGuesses.length > 0 && (
        <Section title={`Wrong guesses (${wrongGuesses.length})`}>
          <ul className="flex flex-wrap gap-1.5">
            {wrongGuesses.map((g) => (
              <li
                key={g}
                className="px-2 py-1 rounded-md text-xs bg-pokered/10 text-pokered border border-pokered/30"
              >
                {g}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Physical-keyboard shortcuts don't apply on touch; the mobile
          layout has its own on-screen keyboard instead. */}
      <Section title="Keyboard" className="hidden lg:block">
        <KbdRow keys={["↵"]} label="New game / Submit guess" />
        <KbdRow keys={["↑", "↓"]} label="Navigate suggestions" />
        <KbdRow keys={["Tab"]} label="Autocomplete" />
        <KbdRow keys={["⎋"]} label="Clear search" />
        <KbdRow keys={["/"]} label="Focus search" />
        <KbdRow keys={["Alt+R"]} label="Reveal more (−1 pt)" />
        <KbdRow keys={["Alt+G"]} label="Give up & reveal" />
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-2">
        {title}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Row({
  k,
  v,
  highlight,
  muted,
}: {
  k: string;
  v: string;
  highlight?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={muted ? "text-ink-400" : "text-ink-200"}>{k}</span>
      <span
        className={`font-mono tabular-nums ${
          highlight ? "text-pokeyellow font-bold" : muted ? "text-ink-400" : "text-ink-50"
        }`}
      >
        {v}
      </span>
    </div>
  );
}

function KbdRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink-200">{label}</span>
      <span className="flex gap-1">
        {keys.map((k) => (
          <kbd key={k} className="kbd">
            {k}
          </kbd>
        ))}
      </span>
    </div>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} kB`;
}
