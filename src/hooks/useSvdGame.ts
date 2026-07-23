import { useCallback, useEffect, useRef, useState } from "react";
import { POKEMON, normalize } from "../data/pokemon";
import { loadPokemonPixels } from "../lib/image";
import { loadStats, saveStats } from "../lib/storage";
import type { WorkerRequest, WorkerResponse } from "../workers/svd.worker";

export type GameStatus = "idle" | "loading" | "playing" | "won" | "revealed";

export type Message = {
  text: string;
  variant: "info" | "success" | "error" | "neutral";
};

const MAX_RANK = 256;
const MAX_ATTEMPTS_FOR_POINTS = 10; // matches original: score = max(0, 11 - N)

export function useSvdGame() {
  const [status, setStatus] = useState<GameStatus>("idle");
  const [target, setTarget] = useState<string | null>(null);
  const [rank, setRank] = useState(0);
  const [pixels, setPixels] = useState<Uint8ClampedArray | null>(null);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const [stats, setStats] = useState(() => loadStats());
  const [message, setMessage] = useState<Message>({
    text: "Press ↵ to start a new game",
    variant: "info",
  });
  const [computeDurationMs, setComputeDurationMs] = useState<number | null>(
    null,
  );
  const [shakeToken, setShakeToken] = useState(0);

  const workerRef = useRef<Worker | null>(null);
  const solutionPixelsRef = useRef<Uint8ClampedArray | null>(null);
  // Last few targets, to avoid back-to-back repeats
  const recentRef = useRef<string[]>([]);

  useEffect(() => {
    const w = new Worker(
      new URL("../workers/svd.worker.ts", import.meta.url),
      { type: "module" },
    );
    workerRef.current = w;
    return () => {
      w.terminate();
      workerRef.current = null;
    };
  }, []);

  const pickTarget = useCallback((): string => {
    const recent = new Set(recentRef.current);
    const pool = POKEMON.filter((p) => !recent.has(p));
    const choice = pool[Math.floor(Math.random() * pool.length)];
    recentRef.current = [choice, ...recentRef.current].slice(0, 8);
    return choice;
  }, []);

  const newGame = useCallback(async () => {
    if (status === "loading") return;
    const w = workerRef.current;
    if (!w) return;

    setStatus("loading");
    setWrongGuesses([]);
    setRank(1);
    setComputeDurationMs(null);
    setMessage({ text: "Loading new Pokémon…", variant: "neutral" });

    const choice = pickTarget();
    setTarget(choice);

    try {
      const original = await loadPokemonPixels(choice);
      solutionPixelsRef.current = original;

      const onMsg = (e: MessageEvent<WorkerResponse>) => {
        const msg = e.data;
        if (msg.type === "ready") {
          w.removeEventListener("message", onMsg);
          setPixels(msg.pixels);
          setComputeDurationMs(msg.durationMs);
          setStatus("playing");
          setMessage({ text: "Go!", variant: "info" });
        }
      };
      w.addEventListener("message", onMsg);

      const initMsg: WorkerRequest = {
        type: "init",
        pixels: original.slice(), // worker takes ownership of buffer
        maxRank: MAX_RANK,
      };
      w.postMessage(initMsg, [initMsg.pixels.buffer]);
    } catch (err) {
      console.error(err);
      setStatus("idle");
      setMessage({
        text: "Could not load Pokémon. Try again.",
        variant: "error",
      });
    }
  }, [pickTarget, status]);

  const renderAtRank = useCallback((newRank: number) => {
    const w = workerRef.current;
    if (!w) return;

    const onMsg = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === "rendered" && msg.rank === newRank) {
        w.removeEventListener("message", onMsg);
        setPixels(msg.pixels);
      }
    };
    w.addEventListener("message", onMsg);

    const req: WorkerRequest = { type: "render", rank: newRank };
    w.postMessage(req);
  }, []);

  const submitGuess = useCallback(
    (guess: string) => {
      if (status !== "playing" || !target) return;

      if (normalize(guess) === normalize(target)) {
        const score = Math.max(0, MAX_ATTEMPTS_FOR_POINTS + 1 - rank);
        if (solutionPixelsRef.current) setPixels(solutionPixelsRef.current);
        setStatus("won");
        const nextStats = {
          gamesPlayed: stats.gamesPlayed + 1,
          totalScore: stats.totalScore + score,
          bestRound: Math.max(stats.bestRound, score),
        };
        setStats(nextStats);
        saveStats(nextStats);
        setMessage({
          text: `It's ${target}! +${score} points · total ${nextStats.totalScore}`,
          variant: "success",
        });
        return;
      }

      // Wrong
      setWrongGuesses((prev) =>
        prev.includes(guess) ? prev : [...prev, guess],
      );
      setShakeToken((x) => x + 1);
      const nextRank = Math.min(rank + 1, MAX_RANK);
      setRank(nextRank);
      renderAtRank(nextRank);
      setMessage({ text: `Not ${guess}. Try again.`, variant: "error" });
    },
    [rank, renderAtRank, stats, status, target],
  );

  const revealMore = useCallback(() => {
    if (status !== "playing") return;
    const nextRank = Math.min(rank + 1, MAX_RANK);
    setRank(nextRank);
    renderAtRank(nextRank);
    setMessage({
      text: `Revealed +1 singular value (−1 potential point)`,
      variant: "neutral",
    });
  }, [rank, renderAtRank, status]);

  const giveUp = useCallback(() => {
    if (status !== "playing" || !target) return;
    if (solutionPixelsRef.current) setPixels(solutionPixelsRef.current);
    setStatus("revealed");
    const nextStats = { ...stats, gamesPlayed: stats.gamesPlayed + 1 };
    setStats(nextStats);
    saveStats(nextStats);
    setMessage({
      text: `It was ${target}. +0 points.`,
      variant: "error",
    });
  }, [status, stats, target]);

  const potentialScore = Math.max(0, MAX_ATTEMPTS_FOR_POINTS + 1 - rank);
  const isOver = status === "won" || status === "revealed";
  const isPlaying = status === "playing";
  const displayStats = {
    total: stats.totalScore,
    average: stats.gamesPlayed > 0 ? stats.totalScore / stats.gamesPlayed : 0,
    best: stats.bestRound,
  };

  return {
    status,
    target,
    rank,
    maxRank: MAX_RANK,
    pixels,
    wrongGuesses,
    stats: displayStats,
    message,
    computeDurationMs,
    potentialScore,
    isOver,
    isPlaying,
    shakeToken,
    newGame,
    submitGuess,
    revealMore,
    giveUp,
  };
}

export type SvdGame = ReturnType<typeof useSvdGame>;
