import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { namesForGenerations, normalize } from "../data/pokemon";
import { loadPokemonChannels } from "../lib/image";
import type { GameSettings } from "../lib/settings";
import { DEFAULT_STATS, loadStats, saveStats } from "../lib/storage";
import type { WorkerRequest, WorkerResponse } from "../workers/svd.worker";

export type GameStatus = "idle" | "loading" | "playing" | "won" | "revealed";

export type Message = {
  text: string;
  variant: "info" | "success" | "error" | "neutral";
};

const MAX_RANK = 256;
const MAX_ATTEMPTS_FOR_POINTS = 10; // matches original: score = max(0, 11 - N)

export function useSvdGame(settings: GameSettings) {
  const [status, setStatus] = useState<GameStatus>("idle");
  const [target, setTarget] = useState<string | null>(null);
  const [rank, setRank] = useState(0);
  const [channels, setChannels] = useState<Uint8ClampedArray[] | null>(null);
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
  const solutionChannelsRef = useRef<Uint8ClampedArray[] | null>(null);
  // Last few targets, to avoid back-to-back repeats
  const recentRef = useRef<string[]>([]);

  const pool = useMemo(
    () => namesForGenerations(new Set(settings.generations)),
    [settings.generations],
  );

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

  // Accepts an optional settings override so a "start" triggered in the same
  // tick as a settings change (home screen -> game) doesn't race React's
  // render cycle and use the previous generations/colorMode.
  const newGame = useCallback(
    async (overrideSettings?: GameSettings) => {
      if (status === "loading") return;
      const w = workerRef.current;
      if (!w) return;

      const active = overrideSettings ?? settings;
      const activePool = namesForGenerations(new Set(active.generations));

      setStatus("loading");
      setWrongGuesses([]);
      setRank(1);
      setComputeDurationMs(null);
      setMessage({ text: "Loading new Pokémon…", variant: "neutral" });

      const recent = new Set(recentRef.current);
      const candidates = activePool.filter((p) => !recent.has(p));
      const choice = candidates[Math.floor(Math.random() * candidates.length)];
      recentRef.current = [choice, ...recentRef.current].slice(0, 8);
      setTarget(choice);

      try {
        const original = await loadPokemonChannels(choice, active.colorMode);
        solutionChannelsRef.current = original;

        const onMsg = (e: MessageEvent<WorkerResponse>) => {
          const msg = e.data;
          if (msg.type === "ready") {
            w.removeEventListener("message", onMsg);
            setChannels(msg.channels);
            setComputeDurationMs(msg.durationMs);
            setStatus("playing");
            setMessage({ text: "Go!", variant: "info" });
          }
        };
        w.addEventListener("message", onMsg);

        const initMsg: WorkerRequest = {
          type: "init",
          channels: original.map((c) => c.slice()), // worker takes ownership of buffers
          maxRank: MAX_RANK,
        };
        w.postMessage(
          initMsg,
          initMsg.channels.map((c) => c.buffer),
        );
      } catch (err) {
        console.error(err);
        setStatus("idle");
        setMessage({
          text: "Could not load Pokémon. Try again.",
          variant: "error",
        });
      }
    },
    [settings, status],
  );

  const renderAtRank = useCallback((newRank: number) => {
    const w = workerRef.current;
    if (!w) return;

    const onMsg = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === "rendered" && msg.rank === newRank) {
        w.removeEventListener("message", onMsg);
        setChannels(msg.channels);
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
        if (solutionChannelsRef.current) setChannels(solutionChannelsRef.current);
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
    if (solutionChannelsRef.current) setChannels(solutionChannelsRef.current);
    setStatus("revealed");
    const nextStats = { ...stats, gamesPlayed: stats.gamesPlayed + 1 };
    setStats(nextStats);
    saveStats(nextStats);
    setMessage({
      text: `It was ${target}. +0 points.`,
      variant: "error",
    });
  }, [status, stats, target]);

  const resetStats = useCallback(() => {
    setStats(DEFAULT_STATS);
    saveStats(DEFAULT_STATS);
  }, []);

  const returnToMenu = useCallback(() => {
    setStatus("idle");
    setTarget(null);
    setChannels(null);
    setRank(0);
    setWrongGuesses([]);
    setMessage({ text: "Press ↵ to start a new game", variant: "info" });
  }, []);

  const potentialScore = Math.max(0, MAX_ATTEMPTS_FOR_POINTS + 1 - rank);
  const isOver = status === "won" || status === "revealed";
  const isPlaying = status === "playing";
  const displayStats = {
    games: stats.gamesPlayed,
    average: stats.gamesPlayed > 0 ? stats.totalScore / stats.gamesPlayed : 0,
    best: stats.bestRound,
  };

  return {
    status,
    target,
    rank,
    maxRank: MAX_RANK,
    channels,
    pool,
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
    returnToMenu,
    resetStats,
  };
}

export type SvdGame = ReturnType<typeof useSvdGame>;
