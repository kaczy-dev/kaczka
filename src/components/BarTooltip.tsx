import { useState, type ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface Row { label: string; value: string; accent?: "primary" | "gold" | "destructive" | "muted" }

interface Props {
  title: string;
  current: number;
  max: number;
  remainingLabel?: string; // e.g. "do następnego poziomu" / "do śmierci moba"
  extraRows?: Row[];
  children: ReactNode;
}

function fmt(n: number) {
  return Math.max(0, Math.round(n)).toLocaleString();
}

export function BarTooltip({ title, current, max, remainingLabel, extraRows, children }: Props) {
  const [open, setOpen] = useState(false);
  const pct = max > 0 ? (current / max) * 100 : 0;
  const remaining = Math.max(0, max - current);

  const accentClass = (a?: Row["accent"]) =>
    a === "primary" ? "text-primary" :
    a === "gold" ? "text-gold" :
    a === "destructive" ? "text-destructive" :
    a === "muted" ? "text-muted-foreground" :
    "text-foreground";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onTouchStart={() => setOpen((o) => !o)}
          className="cursor-help"
        >
          {children}
        </div>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-60 p-3 text-sm bg-popover/95 backdrop-blur border-border shadow-xl"
      >
        <div className="font-display text-base text-primary mb-2 tracking-wide">{title}</div>
        <div className="space-y-1.5 tabular-nums">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Aktualnie</span>
            <span className="font-semibold">{fmt(current)} / {fmt(max)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Procent</span>
            <span className="font-semibold text-primary">{pct.toFixed(1)}%</span>
          </div>
          {remainingLabel && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{remainingLabel}</span>
              <span className="font-semibold text-gold">{fmt(remaining)}</span>
            </div>
          )}
          {extraRows?.map((r, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-muted-foreground">{r.label}</span>
              <span className={`font-semibold ${accentClass(r.accent)}`}>{r.value}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
