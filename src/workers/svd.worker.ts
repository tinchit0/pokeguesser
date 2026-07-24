/// <reference lib="webworker" />

import { reconstructRank, svd } from "../lib/svd";

const IMG_SIZE = 256;
const M = IMG_SIZE; // rows — grayscale image height
const N = IMG_SIZE; // cols — grayscale image width

export type WorkerRequest =
  | {
      type: "init";
      // 1 channel (grayscale) or 3 channels (R/G/B), each length = IMG_SIZE * IMG_SIZE
      channels: Uint8ClampedArray[];
      maxRank: number;
    }
  | { type: "render"; rank: number };

export type WorkerResponse =
  | { type: "ready"; rank: number; channels: Uint8ClampedArray[]; durationMs: number }
  | { type: "rendered"; rank: number; channels: Uint8ClampedArray[]; durationMs: number };

type ChannelCache = {
  u: Float64Array;
  q: Float64Array;
  v: Float64Array;
};

let cache: { channels: ChannelCache[]; maxRank: number } | null = null;

function asFloat64(pixels: Uint8ClampedArray): Float64Array {
  const a = new Float64Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) a[i] = pixels[i];
  return a;
}

function render(rank: number): Uint8ClampedArray[] {
  if (!cache) throw new Error("SVD worker not initialized");
  return cache.channels.map((c) => {
    const out = new Uint8ClampedArray(M * N);
    reconstructRank(c.u, c.q, c.v, M, N, rank, out);
    return out;
  });
}

self.addEventListener("message", (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;

  if (msg.type === "init") {
    const t0 = performance.now();
    const channels = msg.channels.map((pixels) => svd(asFloat64(pixels), M, N));
    cache = { channels, maxRank: msg.maxRank };
    const rendered = render(1);
    const durationMs = performance.now() - t0;
    const response: WorkerResponse = {
      type: "ready",
      rank: 1,
      channels: rendered,
      durationMs,
    };
    (self as DedicatedWorkerGlobalScope).postMessage(
      response,
      rendered.map((c) => c.buffer),
    );
    return;
  }

  if (msg.type === "render") {
    const t0 = performance.now();
    const rendered = render(msg.rank);
    const durationMs = performance.now() - t0;
    const response: WorkerResponse = {
      type: "rendered",
      rank: msg.rank,
      channels: rendered,
      durationMs,
    };
    (self as DedicatedWorkerGlobalScope).postMessage(
      response,
      rendered.map((c) => c.buffer),
    );
    return;
  }
});

export {};
