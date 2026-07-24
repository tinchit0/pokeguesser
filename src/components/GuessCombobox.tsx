import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { getSuggestions, highlightMatch } from "../lib/suggestions";

export type GuessComboboxHandle = {
  focus: () => void;
  clear: () => void;
};

type Props = {
  disabled: boolean;
  onGuess: (name: string) => void;
  pool: readonly string[];
};

export const GuessCombobox = forwardRef<GuessComboboxHandle, Props>(
  function GuessCombobox({ disabled, onGuess, pool }, ref) {
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      clear: () => setQuery(""),
    }));

    const suggestions = useMemo(() => getSuggestions(query, pool), [query, pool]);

    useEffect(() => {
      setActive(0);
      setOpen(suggestions.length > 0);
    }, [suggestions]);

    useEffect(() => {
      const el = listRef.current?.children[active] as HTMLElement | undefined;
      el?.scrollIntoView({ block: "nearest" });
    }, [active]);

    const submit = useCallback(
      (name: string) => {
        onGuess(name);
        setQuery("");
        setOpen(false);
        setActive(0);
      },
      [onGuess],
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (suggestions.length === 0) return;
        setOpen(true);
        setActive((a) => (a + 1) % suggestions.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (suggestions.length === 0) return;
        setOpen(true);
        setActive((a) => (a - 1 + suggestions.length) % suggestions.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (suggestions.length > 0) submit(suggestions[active]);
      } else if (e.key === "Tab" && suggestions.length > 0 && !e.shiftKey) {
        e.preventDefault();
        setQuery(suggestions[active]);
        setOpen(false);
      } else if (e.key === "Escape") {
        if (query) {
          e.preventDefault();
          setQuery("");
          setOpen(false);
        } else {
          inputRef.current?.blur();
        }
      }
    };

    return (
      <div className="relative w-full max-w-[420px] mx-auto">
        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="go"
          disabled={disabled}
          value={query}
          placeholder={disabled ? "Press ↵ for a new game" : "Type a Pokémon…"}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(suggestions.length > 0)}
          onBlur={() => setTimeout(() => setOpen(false), 100)}
          onKeyDown={handleKeyDown}
          className="w-full bg-ink-800/80 border border-ink-700 rounded-xl px-4 py-3
            font-mono text-base text-ink-50 placeholder-ink-400
            outline-none transition
            focus:border-pokeblue focus:shadow-glow
            disabled:opacity-40 disabled:cursor-not-allowed"
        />

        {open && suggestions.length > 0 && (
          <ul
            ref={listRef}
            className="absolute z-20 top-full mt-2 w-full panel max-h-60 overflow-y-auto
              text-left divide-y divide-ink-700"
          >
            {suggestions.map((name, i) => (
              <li
                key={name}
                onMouseDown={(e) => {
                  e.preventDefault();
                  submit(name);
                }}
                onMouseEnter={() => setActive(i)}
                className={`px-4 py-2 cursor-pointer flex items-center justify-between gap-2 ${
                  i === active
                    ? "bg-pokeblue/20 text-pokeyellow"
                    : "text-ink-100 hover:bg-ink-700/40"
                }`}
              >
                <span>{highlightMatch(name, query)}</span>
                {i === active && (
                  <span className="text-[10px] text-ink-300 font-mono">↵</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  },
);
