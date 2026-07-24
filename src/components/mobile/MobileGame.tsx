import { useCallback, useMemo, useRef, useState } from "react";
import { ImagePanel } from "../ImagePanel";
import { StatsPanel } from "../StatsPanel";
import { MobileKeyboard } from "./MobileKeyboard";
import { MobileInfoDrawer } from "./MobileInfoDrawer";
import { getSuggestions, highlightMatch } from "../../lib/suggestions";
import type { SvdGame } from "../../hooks/useSvdGame";

const ACTION_BUTTON_CLASS =
  "shrink-0 font-display text-xs px-5 py-4 rounded-xl bg-pokered text-white " +
  "border border-pokered/60 active:scale-[0.98] transition " +
  "shadow-[0_10px_30px_-10px_rgba(239,68,68,0.7)]";

export function MobileGame({
  game,
  onBack,
}: {
  game: SvdGame;
  onBack: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const srInputRef = useRef<HTMLInputElement>(null);
  const infoButtonRef = useRef<HTMLButtonElement>(null);

  const suggestions = useMemo(
    () => getSuggestions(query, game.pool),
    [query, game.pool],
  );
  const isTyping = query.length > 0;

  const updateQuery = useCallback((next: string) => {
    setQuery(next);
    setActiveIndex(0);
  }, []);

  const submit = useCallback(
    (name: string) => {
      game.submitGuess(name);
      updateQuery("");
    },
    [game, updateQuery],
  );

  const onLetter = useCallback(
    (letter: string) => updateQuery(query + letter),
    [query, updateQuery],
  );
  const onBackspace = useCallback(
    () => updateQuery(query.slice(0, -1)),
    [query, updateQuery],
  );

  const onSrKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (suggestions.length) setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (suggestions.length)
        setActiveIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (suggestions.length) submit(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      if (query) {
        e.preventDefault();
        updateQuery("");
      } else {
        e.currentTarget.blur();
      }
    }
  };

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    infoButtonRef.current?.focus();
  }, []);

  const isPlaying = game.status === "playing";
  const isOver = game.status === "won" || game.status === "revealed";

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden">
      <div className="shrink-0 flex justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to menu"
          className="h-9 w-9 rounded-full border border-ink-700 bg-ink-800/80
            text-ink-300 active:scale-95 transition"
        >
          ←
        </button>
        <button
          ref={infoButtonRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Game info"
          className="h-9 w-9 rounded-full border border-ink-700 bg-ink-800/80
            text-ink-300 active:scale-95 transition"
        >
          ⓘ
        </button>
      </div>

      {/* Viewing area: absorbs all leftover height above the anchored dock
          below, so the keyboard/CTA never move — only this area resizes,
          and only by however much the chip row actually costs. */}
      <div className="flex-1 min-h-0 flex flex-col items-center gap-2 px-4">
        {isPlaying && (
          <p className="shrink-0 text-center font-mono text-sm text-ink-100 px-2">
            {game.message.variant === "info"
              ? "Which Pokémon is this?"
              : game.message.text}
          </p>
        )}

        <div className="flex-1 min-h-0 min-w-0 w-full flex items-center justify-center">
          <ImagePanel
            channels={game.channels}
            idle={game.status === "idle"}
            loading={game.status === "loading"}
            shakeToken={game.shakeToken}
            sizeClassName={
              isPlaying && isTyping
                ? "w-full max-w-[min(88vw,30vh)] mx-auto"
                : "w-full max-w-[min(88vw,50vh)] mx-auto"
            }
          />
        </div>

        {isPlaying && isTyping && suggestions.length > 0 && (
          <div className="shrink-0 w-full flex gap-2 overflow-x-auto pb-1">
            {suggestions.map((name, i) => (
              <button
                key={name}
                type="button"
                onClick={() => submit(name)}
                className={`shrink-0 px-3 py-1.5 rounded-full border font-mono text-sm
                  whitespace-nowrap transition active:scale-95 ${
                    i === activeIndex
                      ? "border-pokeyellow bg-pokeyellow/10 text-pokeyellow"
                      : "border-ink-700 bg-ink-800/80 text-ink-100"
                  }`}
              >
                {highlightMatch(name, query)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom dock: fixed content, always flush against the screen's
          bottom edge regardless of what the viewing area above is doing. */}
      <div className="shrink-0 flex flex-col gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        {game.status === "idle" && (
          <>
            <p className="text-center font-mono text-sm text-ink-100 px-2">
              Guess the Pokémon from its low-rank SVD approximation.
            </p>
            <button
              type="button"
              onClick={() => void game.newGame()}
              className={ACTION_BUTTON_CLASS}
            >
              START
            </button>
          </>
        )}

        {game.status === "loading" && (
          <p className="text-center font-mono text-sm text-ink-100 px-2">
            {game.message.text}
          </p>
        )}

        {isPlaying && (
          <>
            <div
              className="shrink-0 h-11 flex items-center px-4 rounded-xl border border-ink-700
                bg-ink-800/80 font-mono text-base text-ink-50 overflow-hidden"
            >
              {query || <span className="text-ink-500">Type a Pokémon…</span>}
              <span className="inline-block w-[2px] h-5 bg-pokeblue ml-0.5 animate-caret-blink" />
            </div>

            <MobileKeyboard
              canBackspace={query.length > 0}
              onLetter={onLetter}
              onBackspace={onBackspace}
              onGiveUp={game.giveUp}
              onRevealMore={game.revealMore}
            />

            <input
              ref={srInputRef}
              className="sr-only"
              value={query}
              onChange={(e) => updateQuery(e.target.value)}
              onKeyDown={onSrKeyDown}
              aria-label="Type a Pokémon guess"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </>
        )}

        {isOver && (
          <>
            <p className="text-center font-mono text-sm text-ink-100 px-2">
              {game.message.text}
            </p>
            <button
              type="button"
              onClick={() => void game.newGame()}
              className={ACTION_BUTTON_CLASS}
            >
              NEW GAME
            </button>
          </>
        )}
      </div>

      <MobileInfoDrawer open={drawerOpen} onClose={closeDrawer}>
        <div className="flex gap-2 mb-4">
          <MiniStat label="Total" value={game.stats.total} accent="text-pokeyellow" />
          <MiniStat
            label="Avg"
            value={game.stats.average.toFixed(1)}
            accent="text-pokeblue"
          />
          <MiniStat label="Best" value={game.stats.best} accent="text-pokered" />
        </div>
        <StatsPanel
          rank={game.rank}
          maxRank={game.maxRank}
          attempts={game.wrongGuesses.length}
          potentialScore={game.potentialScore}
          wrongGuesses={game.wrongGuesses}
          computeDurationMs={game.computeDurationMs}
        />
      </MobileInfoDrawer>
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
