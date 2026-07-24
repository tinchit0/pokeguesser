import { useEffect, useRef, useState } from "react";
import { IMG_SIZE, paintChannels } from "../lib/image";
import { POKEBALL_URL } from "../data/pokemon";

type Props = {
  channels: Uint8ClampedArray[] | null;
  idle: boolean;
  loading: boolean;
  shakeToken: number;
  /** Overrides the wrapper's sizing classes (width/height/margin). */
  sizeClassName?: string;
};

const DEFAULT_SIZE_CLASS =
  "w-full max-w-[min(420px,40vh)] sm:max-w-[420px] mx-auto";

export function ImagePanel({
  channels,
  idle,
  loading,
  shakeToken,
  sizeClassName = DEFAULT_SIZE_CLASS,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (channels && canvasRef.current) {
      paintChannels(canvasRef.current, channels);
    }
  }, [channels]);

  useEffect(() => {
    if (shakeToken === 0) return;
    setShaking(true);
    const t = setTimeout(() => setShaking(false), 320);
    return () => clearTimeout(t);
  }, [shakeToken]);

  return (
    <div
      className={`panel relative aspect-square overflow-hidden grid place-items-center transition-[height,max-height,width,max-width,transform] duration-300 ease-out ${sizeClassName} ${
        shaking ? "animate-pop" : ""
      }`}
    >
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(transparent 50%, white 50%), linear-gradient(90deg, transparent 50%, white 50%)",
          backgroundSize: "4px 4px",
        }}
      />

      {idle ? (
        <img
          src={POKEBALL_URL}
          alt="Pokéball"
          className="pixelated w-2/3 drop-shadow-[0_10px_30px_rgba(239,68,68,0.35)] opacity-90"
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={IMG_SIZE}
          height={IMG_SIZE}
          className="pixelated w-full h-full"
        />
      )}

      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-ink-900/60 backdrop-blur-[2px]">
          <div className="font-display text-xs text-pokeyellow animate-pulse">
            COMPUTING SVD…
          </div>
        </div>
      )}
    </div>
  );
}
