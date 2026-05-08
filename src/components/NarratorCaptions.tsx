import { useEffect, useState } from "react";
import { subscribeCaptions, type Caption } from "@/lib/narratorCaptions";
import { useA11ySettings } from "@/hooks/useA11ySettings";

interface Props {
  /** Gdzie się renderujemy — wpływa tylko na styl tła. */
  variant?: "panel" | "inline";
  /** Wymuś pokazywanie nawet gdy narrator wyłączony (np. po Test). */
  alwaysShow?: boolean;
}

export function NarratorCaptions({ variant = "inline", alwaysShow = false }: Props) {
  const { settings } = useA11ySettings();
  const [captions, setCaptions] = useState<Caption[]>([]);

  useEffect(() => subscribeCaptions(setCaptions), []);

  const enabled = alwaysShow || settings.narrator !== "off";
  if (!enabled) return null;
  if (captions.length === 0) {
    return (
      <div
        className={`narrator-captions narrator-captions-${variant} narrator-captions-empty`}
        aria-live="polite"
        aria-atomic="false"
      >
        <span className="text-xs text-muted-foreground italic">
          🔊 Napisy narratora — pojawią się tu, gdy coś przeczyta…
        </span>
      </div>
    );
  }

  return (
    <div
      className={`narrator-captions narrator-captions-${variant}`}
      aria-live="polite"
      aria-atomic="false"
      role="log"
    >
      {captions.map((c, i) => (
        <div
          key={c.id}
          className="narrator-caption-line"
          data-latest={i === captions.length - 1}
        >
          <span aria-hidden className="narrator-caption-icon">🔊</span>
          <span className="narrator-caption-text">{c.text}</span>
        </div>
      ))}
    </div>
  );
}
