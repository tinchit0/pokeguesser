type Variant = "info" | "success" | "error" | "neutral";

type Props = {
  text: string;
  variant: Variant;
};

const variantClass: Record<Variant, string> = {
  info: "text-ink-100 border-ink-700 bg-ink-800/60",
  success:
    "text-pokeyellow border-pokeyellow/40 bg-pokeyellow/10 shadow-[0_0_30px_-10px_rgba(255,203,5,0.6)]",
  error: "text-pokered border-pokered/40 bg-pokered/10",
  neutral: "text-ink-300 border-ink-700 bg-ink-800/40",
};

export function MessageBanner({ text, variant }: Props) {
  return (
    <div
      className={`mt-4 w-full max-w-[420px] mx-auto text-center
        rounded-xl border px-4 py-3
        font-mono text-sm sm:text-base
        transition-colors ${variantClass[variant]}`}
      role="status"
      aria-live="polite"
    >
      {text}
    </div>
  );
}
