import { pokemonImageUrl } from "../data/pokemon";

export const IMG_SIZE = 256;

export type ColorMode = "color" | "grayscale";

/**
 * Decode a Pokémon PNG to 256×256 and alpha-composite it over white so the
 * image reads as a clean silhouette instead of keeping transparency. Returns
 * the three color channels as separate flat, row-major byte matrices.
 */
async function decodeOverWhite(
  name: string,
): Promise<{ r: Uint8ClampedArray; g: Uint8ClampedArray; b: Uint8ClampedArray }> {
  const img = await loadImage(pokemonImageUrl(name));
  const canvas =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(IMG_SIZE, IMG_SIZE)
      : Object.assign(document.createElement("canvas"), {
          width: IMG_SIZE,
          height: IMG_SIZE,
        });
  const ctx = (canvas as OffscreenCanvas | HTMLCanvasElement).getContext("2d");
  if (!ctx) throw new Error("Could not get 2D context");
  (ctx as CanvasRenderingContext2D).drawImage(
    img as CanvasImageSource,
    0,
    0,
    IMG_SIZE,
    IMG_SIZE,
  );
  const rgba = (ctx as CanvasRenderingContext2D).getImageData(
    0,
    0,
    IMG_SIZE,
    IMG_SIZE,
  ).data;

  const r = new Uint8ClampedArray(IMG_SIZE * IMG_SIZE);
  const g = new Uint8ClampedArray(IMG_SIZE * IMG_SIZE);
  const b = new Uint8ClampedArray(IMG_SIZE * IMG_SIZE);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const a = rgba[i + 3] / 255;
    r[p] = rgba[i] * a + 255 * (1 - a);
    g[p] = rgba[i + 1] * a + 255 * (1 - a);
    b[p] = rgba[i + 2] * a + 255 * (1 - a);
  }
  return { r, g, b };
}

/**
 * Load a Pokémon PNG as SVD-ready channels: a single Rec. 601 luma channel in
 * `"grayscale"` mode (identical to the game's original pixels), or the three
 * raw R/G/B channels in `"color"` mode, each run through its own SVD later.
 */
export async function loadPokemonChannels(
  name: string,
  mode: ColorMode,
): Promise<Uint8ClampedArray[]> {
  const { r, g, b } = await decodeOverWhite(name);
  if (mode === "color") return [r, g, b];

  const gray = new Uint8ClampedArray(IMG_SIZE * IMG_SIZE);
  for (let p = 0; p < gray.length; p++) {
    gray[p] = 0.299 * r[p] + 0.587 * g[p] + 0.114 * b[p];
  }
  return [gray];
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
}

/**
 * Paint 1 (grayscale, replicated into R=G=B) or 3 (R/G/B) channel matrices
 * (each length = width·height) into a canvas element.
 */
export function paintChannels(
  canvas: HTMLCanvasElement,
  channels: Uint8ClampedArray[],
  width = IMG_SIZE,
  height = IMG_SIZE,
): void {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [c0, c1, c2] = channels;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let p = 0, i = 0; p < c0.length; p++, i += 4) {
    if (channels.length === 3) {
      rgba[i] = c0[p];
      rgba[i + 1] = c1[p];
      rgba[i + 2] = c2[p];
    } else {
      const v = c0[p];
      rgba[i] = v;
      rgba[i + 1] = v;
      rgba[i + 2] = v;
    }
    rgba[i + 3] = 255;
  }
  // Cast: TS 5.7 typed-array generics are stricter than the runtime API.
  const data = new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, width, height);
  ctx.putImageData(data, 0, 0);
}
