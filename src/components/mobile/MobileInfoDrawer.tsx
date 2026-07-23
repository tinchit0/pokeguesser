import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

export function MobileInfoDrawer({ open, onClose, children }: Props) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Game info"
        aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto
          rounded-t-2xl border-t border-ink-700 bg-ink-900 p-5
          transition-transform duration-300 ease-out
          ${open ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xs text-pokeyellow">INFO</h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            aria-label="Close"
            className="h-9 w-9 rounded-lg border border-ink-700 bg-ink-800/80 text-ink-300
              active:scale-95 transition"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
