import { useEffect, useRef } from "react";
import { Header } from "./components/Header";
import { ImagePanel } from "./components/ImagePanel";
import {
  GuessCombobox,
  type GuessComboboxHandle,
} from "./components/GuessCombobox";
import { StatsPanel } from "./components/StatsPanel";
import { MessageBanner } from "./components/MessageBanner";
import { useSvdGame } from "./hooks/useSvdGame";

export function App() {
  const game = useSvdGame();
  const comboboxRef = useRef<GuessComboboxHandle>(null);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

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
  }, [game]);

  // When a game starts/restarts, focus the input
  useEffect(() => {
    if (game.isPlaying) {
      comboboxRef.current?.focus();
    }
  }, [game.isPlaying]);

  return (
    <div className="min-h-full px-4 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <Header streak={game.streak} best={game.best} />

        <main className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <section className="space-y-4">
            <ImagePanel
              pixels={game.pixels}
              idle={game.status === "idle"}
              loading={game.status === "loading"}
              shakeToken={game.shakeToken}
            />

            <GuessCombobox
              ref={comboboxRef}
              disabled={!game.isPlaying}
              onGuess={game.submitGuess}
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
