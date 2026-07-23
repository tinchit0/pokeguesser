import { pokemonImageUrl } from "../data/pokemon";

export const IMG_SIZE = 256;

/**
 * Load a Pokémon PNG and return its grayscale luminance at 256×256.
 *
 * Transparent regions are composited over white so the image reads as a clean
 * silhouette, then converted to 8-bit luma via the Rec. 601 weights. The
 * result is a flat 256×256 byte matrix (row-major), so downstream SVD operates
 * on a genuine 2D image rather than an interleaved RGBA reshape.
 */
export async function loadPokemonPixels(name: string): Promise<Uint8ClampedArray> {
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

  const gray = new Uint8ClampedArray(IMG_SIZE * IMG_SIZE);
  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const a = rgba[i + 3] / 255;
    const r = rgba[i] * a + 255 * (1 - a);
    const g = rgba[i + 1] * a + 255 * (1 - a);
    const b = rgba[i + 2] * a + 255 * (1 - a);
    gray[p] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  return gray;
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

/** Paint a grayscale (length = width·height) matrix into a canvas element. */
export function paintPixels(
  canvas: HTMLCanvasElement,
  pixels: Uint8ClampedArray,
  width = IMG_SIZE,
  height = IMG_SIZE,
): void {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let p = 0, i = 0; p < pixels.length; p++, i += 4) {
    const v = pixels[p];
    rgba[i] = v;
    rgba[i + 1] = v;
    rgba[i + 2] = v;
    rgba[i + 3] = 255;
  }
  // Cast: TS 5.7 typed-array generics are stricter than the runtime API.
  const data = new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, width, height);
  ctx.putImageData(data, 0, 0);
}
