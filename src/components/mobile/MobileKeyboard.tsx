const ROW1 = "qwertyuiop".split("");
const ROW2 = "asdfghjkl".split("");
const ROW3 = "zxcvbnm".split("");

type Props = {
  canBackspace: boolean;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onGiveUp: () => void;
  onRevealMore: () => void;
};

export function MobileKeyboard({
  canBackspace,
  onLetter,
  onBackspace,
  onGiveUp,
  onRevealMore,
}: Props) {
  return (
    <div className="w-full max-w-md mx-auto space-y-1.5 select-none">
      <Row keys={ROW1} onLetter={onLetter} />
      <Row keys={ROW2} onLetter={onLetter} pad />

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onGiveUp}
          className="flex-[1.5] min-w-0 rounded-lg border border-pokered/40 bg-ink-800/80
            text-pokered text-[10px] font-display leading-tight
            active:scale-95 transition"
        >
          GIVE
          <br />
          UP
        </button>
        {ROW3.map((letter) => (
          <Key key={letter} letter={letter} onLetter={onLetter} />
        ))}
        <button
          type="button"
          onClick={onBackspace}
          disabled={!canBackspace}
          aria-label="Backspace"
          className="flex-[1.5] min-w-0 rounded-lg border border-ink-700 bg-ink-800/80
            text-ink-200 text-lg
            active:scale-95 transition disabled:opacity-30"
        >
          ⌫
        </button>
      </div>

      <button
        type="button"
        onClick={onRevealMore}
        className="w-full h-11 rounded-lg border border-ink-700 bg-ink-800/80
          text-ink-100 font-mono text-sm
          active:scale-[0.98] transition"
      >
        Reveal more <span className="opacity-60">−1 pt</span>
      </button>
    </div>
  );
}

function Row({
  keys,
  onLetter,
  pad,
}: {
  keys: string[];
  onLetter: (letter: string) => void;
  pad?: boolean;
}) {
  return (
    <div className={`flex gap-1.5 ${pad ? "px-4" : ""}`}>
      {keys.map((letter) => (
        <Key key={letter} letter={letter} onLetter={onLetter} />
      ))}
    </div>
  );
}

function Key({
  letter,
  onLetter,
}: {
  letter: string;
  onLetter: (letter: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onLetter(letter)}
      className="flex-1 min-w-0 h-11 rounded-lg border border-ink-700 bg-ink-800/80
        font-mono text-sm uppercase text-ink-50 active:scale-95 transition"
    >
      {letter}
    </button>
  );
}
