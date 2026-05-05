import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Hint { keys: string[]; desc: string }

export function KeyboardHints({ hints }: { hints: Hint[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls="kbd-hints"
        className="w-full text-xs"
      >
        ⌨️ {open ? "Ukryj" : "Pokaż"} skróty klawiaturowe
      </Button>
      {open && (
        <Card id="kbd-hints" className="p-3 mt-2 border-moss/40 text-sm space-y-1.5">
          {hints.map((h, i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <span className="text-foreground/90">{h.desc}</span>
              <span className="flex gap-1">
                {h.keys.map((k, j) => (
                  <kbd
                    key={j}
                    className="px-1.5 py-0.5 rounded border border-border bg-secondary text-secondary-foreground font-mono text-[11px] tabular-nums"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
            <kbd className="px-1 border border-border rounded">Tab</kbd> / <kbd className="px-1 border border-border rounded">Shift+Tab</kbd> przechodzi między elementami.
            <kbd className="px-1 border border-border rounded ml-1">Enter</kbd> / <kbd className="px-1 border border-border rounded">Spacja</kbd> aktywuje.
          </p>
        </Card>
      )}
    </div>
  );
}
