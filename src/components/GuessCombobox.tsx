import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { POKEMON, normalize } from "../data/pokemon";

export type GuessComboboxHandle = {
  focus: () => void;
  clear: () => void;
};

type Props = {
  disabled: boolean;
  onGuess: (name: string) => void;
};

const MAX_SUGGESTIONS = 6;

/** Score a candidate; lower is better. -1 means no match. */
function scoreMatch(candidate: string, query: string): number {
  if (!query) return 0;
  const idx = candidate.indexOf(query);
  if (idx === -1) return -1;
  // Prefer prefix matches, then earlier matches, then shorter names.
  return idx * 100 + candidate.length;
}

function highlight(name: string, query: string): React.ReactNode {
  if (!query) return name;
  const nName = normalize(name);
  const nQuery = normalize(query);
  const idx = nName.indexOf(nQuery);
  if (idx === -1) return name;

  // Map normalized index back to original-name index by walking both
  // strings together (since normalize() only removes characters).
  let origStart = -1;
  let origEnd = -1;
  let nPos = 0;
  for (let i = 0; i < name.length; i++) {
    const norm = normalize(name[i]);
    if (norm.length === 0) continue;
    if (nPos === idx && origStart === -1) origStart = i;
    nPos += norm.length;
    if (nPos === idx + nQuery.length) {
      origEnd = i + 1;
      break;
    }
  }
  if (origStart === -1 || origEnd === -1) return name;

  return (
    <>
      {name.slice(0, origStart)}
      <mark className="bg-pokeyellow/30 text-pokeyellow rounded px-0.5">
        {name.slice(origStart, origEnd)}
      </mark>
      {name.slice(origEnd)}
    </>
  );
}

export const GuessCombobox = forwardRef<GuessComboboxHandle, Props>(
  function GuessCombobox({ disabled, onGuess }, ref) {
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      clear: () => setQuery(""),
    }));

    const normQuery = useMemo(() => normalize(query), [query]);

    const suggestions = useMemo(() => {
      if (!normQuery) return [];
      const scored: Array<{ name: string; score: number }> = [];
      for (const name of POKEMON) {
        const score = scoreMatch(normalize(name), normQuery);
        if (score >= 0) scored.push({ name, score });
      }
      scored.sort((a, b) => a.score - b.score);
      return scored.slice(0, MAX_SUGGESTIONS).map((s) => s.name);
    }, [normQuery]);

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
                <span>{highlight(name, query)}</span>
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
