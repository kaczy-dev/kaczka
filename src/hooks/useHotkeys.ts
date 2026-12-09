import { useEffect, useRef } from "react";

type Handler = (e: KeyboardEvent) => void;
type Map = Record<string, Handler>;

/**
 * Global keyboard shortcuts. Keys are matched case-insensitively.
 * Use " " for Space. Ignored when typing in inputs/textareas/selects.
 */
export function useHotkeys(map: Map) {
  const handlers = useRef(map);
  useEffect(() => { handlers.current = map; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.defaultPrevented || target?.closest?.('[role="dialog"]')) return;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return;
        // Suwaki (np. głośność) obsługują strzałki/Home/End same — nie przechwytuj żadnych klawiszy.
        if (target.closest?.('[role="slider"]')) return;
        // Spacja/Enter na przycisku lub linku mają go aktywować, a nie atakować.
        if ((e.key === " " || e.key === "Enter") && target.closest?.('button, a, [role="button"], [role="radio"], [role="tab"]')) return;
      }
      const key = e.key.toLowerCase();
      const handler = handlers.current[key] ?? handlers.current[e.key];
      if (handler) {
        e.preventDefault();
        handler(e);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
