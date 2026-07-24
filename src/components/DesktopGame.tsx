import { useEffect, useRef } from "react";
import { Header } from "./Header";
import { ImagePanel } from "./ImagePanel";
import { GuessCombobox, type GuessComboboxHandle } from "./GuessCombobox";
import { StatsPanel } from "./StatsPanel";
import { MessageBanner } from "./MessageBanner";
import type { SvdGame } from "../hooks/useSvdGame";

export function DesktopGame({
  game,
  onBack,
}: {
  game: SvdGame;
  onBack: () => void;
}) {
  const comboboxRef = useRef<GuessComboboxHandle>(null);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.key === "Escape") {
        e.preventDefault();
        onBack();
        return;
      }

      // '/' focuses the search from anywhere
      if (e.key === "/" && !inInput) {
        e.preventDefault();
        comboboxRef.current?.focus();
        return;
      }

      // Alt+letter combos work even while the guess input has focus: Alt
      // suppresses normal character insertion, so they never collide with
      // typing a Pokémon name.
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === "r") {
          if (game.isPlaying) {
            e.preventDefault();
            game.revealMore();
          }
          return;
        }
        if (key === "g") {
          if (game.isPlaying) {
            e.preventDefault();
            game.giveUp();
          }
          return;
        }
      }

      if (inInput) return;

      if (e.key === "Enter") {
        e.preventDefault();
        if (game.isPlaying) {
          comboboxRef.current?.focus();
        } else {
          void game.newGame();
        }
        return;
      }
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        void game.newGame();
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, onBack]);

  // When a game starts/restarts, focus the input
  useEffect(() => {
    if (game.isPlaying) {
      comboboxRef.current?.focus();
    }
  }, [game.isPlaying]);

  return (
    <div className="min-h-full px-4 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <Header stats={game.stats} onBack={onBack} />

        <main className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <section className="space-y-4">
            <ImagePanel
              channels={game.channels}
              idle={game.status === "idle"}
              loading={game.status === "loading"}
              shakeToken={game.shakeToken}
            />

            <GuessCombobox
              ref={comboboxRef}
              disabled={!game.isPlaying}
              onGuess={game.submitGuess}
              pool={game.pool}
            />

            <MessageBanner
              text={game.message.text}
              variant={game.message.variant}
            />

            <div className="text-center">
              <button
                type="button"
                onClick={() => void game.newGame()}
                className="font-display text-xs px-5 py-3 rounded-xl
                  bg-pokered text-white border border-pokered/60
                  hover:brightness-110 active:scale-[0.98] transition
                  shadow-[0_10px_30px_-10px_rgba(239,68,68,0.7)]"
              >
                {game.status === "idle" ? "START" : "NEW GAME"}{" "}
                <span className="opacity-60 ml-2">↵</span>
              </button>
            </div>
          </section>

          <aside>
            <StatsPanel
              rank={game.rank}
              maxRank={game.maxRank}
              attempts={game.wrongGuesses.length}
              potentialScore={game.potentialScore}
              wrongGuesses={game.wrongGuesses}
              computeDurationMs={game.computeDurationMs}
            />
          </aside>
        </main>

        <footer className="text-center text-[10px] uppercase tracking-[0.2em] text-ink-500 mt-10">
          Built with React · SVD computed live in a Web Worker
        </footer>
      </div>
    </div>
  );
}
