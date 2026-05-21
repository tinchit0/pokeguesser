/// <reference lib="webworker" />

import { reconstructRank, svd } from "../lib/svd";

const IMG_SIZE = 256;
const M = IMG_SIZE; // rows — grayscale image height
const N = IMG_SIZE; // cols — grayscale image width

export type WorkerRequest =
  | {
      type: "init";
      pixels: Uint8ClampedArray; // length = IMG_SIZE * IMG_SIZE (grayscale)
      maxRank: number;
    }
  | { type: "render"; rank: number };

export type WorkerResponse =
  | { type: "ready"; rank: number; pixels: Uint8ClampedArray; durationMs: number }
  | { type: "rendered"; rank: number; pixels: Uint8ClampedArray; durationMs: number };

type Cache = {
  u: Float64Array;
  q: Float64Array;
  v: Float64Array;
  maxRank: number;
};

let cache: Cache | null = null;

function asFloat64(pixels: Uint8ClampedArray): Float64Array {
  const a = new Float64Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) a[i] = pixels[i];
  return a;
}

function render(rank: number): Uint8ClampedArray {
  if (!cache) throw new Error("SVD worker not initialized");
  const out = new Uint8ClampedArray(M * N);
  reconstructRank(cache.u, cache.q, cache.v, M, N, rank, out);
  return out;
}

self.addEventListener("message", (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;

  if (msg.type === "init") {
    const t0 = performance.now();
    const a = asFloat64(msg.pixels);
    const { u, q, v } = svd(a, M, N);
    cache = { u, q, v, maxRank: msg.maxRank };
    const pixels = render(1);
    const durationMs = performance.now() - t0;
    const response: WorkerResponse = {
      type: "ready",
      rank: 1,
      pixels,
      durationMs,
    };
    (self as DedicatedWorkerGlobalScope).postMessage(response, [pixels.buffer]);
    return;
  }

  if (msg.type === "render") {
    const t0 = performance.now();
    const pixels = render(msg.rank);
    const durationMs = performance.now() - t0;
    const response: WorkerResponse = {
      type: "rendered",
      rank: msg.rank,
      pixels,
      durationMs,
    };
    (self as DedicatedWorkerGlobalScope).postMessage(response, [pixels.buffer]);
    return;
  }
});

export {};
