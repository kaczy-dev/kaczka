import { useEffect, useRef, useState } from "react";
import { useA11ySettings } from "@/hooks/useA11ySettings";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type OpenId = "hc" | "lt" | null;

export function AccessibilityPanel() {
  const { settings, toggleHighContrast, toggleLargeText } = useA11ySettings();
  const [openId, setOpenId] = useState<OpenId>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on tap/click outside, on Escape, and on scroll (mobile-friendly)
  useEffect(() => {
    if (!openId) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      // Ignore taps inside our panel or inside the tooltip portal
      if (rootRef.current?.contains(target)) return;
      const el = target as HTMLElement;
      if (el.closest?.("[data-a11y-tooltip-content]")) return;
      setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
    };
    const onScroll = () => setOpenId(null);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [openId]);

  const toggle = (id: Exclude<OpenId, null>) =>
    setOpenId((curr) => (curr === id ? null : id));

  return (
    <TooltipProvider delayDuration={150}>
      <div ref={rootRef}>
        <Card className="p-3 space-y-3 border-moss/40">
          <h3 className="font-display text-base">♿ Dostępność</h3>

          <Tooltip open={openId === "hc"} onOpenChange={(o) => setOpenId(o ? "hc" : openId === "hc" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("hc")}
                onMouseLeave={() => setOpenId((c) => (c === "hc" ? null : c))}
                onFocus={() => setOpenId("hc")}
                onTouchStart={(e) => {
                  // Tap on the row (not the switch) toggles the tooltip
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) {
                    e.preventDefault();
                    toggle("hc");
                  }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm" id="a11y-hc-label">🌓 Wysoki kontrast</div>
                  <div className="text-xs text-muted-foreground" id="a11y-hc-desc">
                    Mocniejsze kolory tła i tekstu, wyraźniejsze obramowania.
                  </div>
                </div>
                <Switch
                  checked={settings.highContrast}
                  onCheckedChange={toggleHighContrast}
                  aria-labelledby="a11y-hc-label"
                  aria-describedby="a11y-hc-desc"
                  aria-label={
                    settings.highContrast
                      ? "Tryb wysokiego kontrastu jest włączony. Aktywuj, aby wyłączyć i wrócić do domyślnej, bagiennej palety kolorów."
                      : "Tryb wysokiego kontrastu jest wyłączony. Aktywuj, aby włączyć — gra przełączy się na czarno-biało-żółtą paletę z grubymi obramowaniami i bez dekoracyjnych poświat ani cieni, co poprawia czytelność przy słabym wzroku lub jasnym oświetleniu."
                  }
                />
              </label>
            </TooltipTrigger>
            <TooltipContent
              side="left"
              data-a11y-tooltip-content
              className="max-w-[260px] text-xs leading-relaxed"
              onPointerDownOutside={() => setOpenId(null)}
            >
              Zamienia bagienną paletę na czarno-biało-żółtą z grubszymi obramowaniami
              kart, przycisków i pasków HP/XP. Wyłącza dekoracyjne poświaty i cienie,
              żeby wszystko było wyraźnie odróżnialne — pomocne przy słabym wzroku
              lub jasnym świetle ekranu.
            </TooltipContent>
          </Tooltip>

          <Tooltip open={openId === "lt"} onOpenChange={(o) => setOpenId(o ? "lt" : openId === "lt" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("lt")}
                onMouseLeave={() => setOpenId((c) => (c === "lt" ? null : c))}
                onFocus={() => setOpenId("lt")}
                onTouchStart={(e) => {
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) {
                    e.preventDefault();
                    toggle("lt");
                  }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm" id="a11y-lt-label">🔠 Większa czcionka</div>
                  <div className="text-xs text-muted-foreground" id="a11y-lt-desc">
                    Powiększa tekst w całej grze o ok. 18% dla lepszej czytelności.
                  </div>
                </div>
                <Switch
                  checked={settings.largeText}
                  onCheckedChange={toggleLargeText}
                  aria-labelledby="a11y-lt-label"
                  aria-describedby="a11y-lt-desc"
                  aria-label={
                    settings.largeText
                      ? "Tryb większej czcionki jest włączony. Aktywuj, aby wyłączyć i wrócić do domyślnego rozmiaru tekstu."
                      : "Tryb większej czcionki jest wyłączony. Aktywuj, aby włączyć — bazowy rozmiar fontu wzrośnie o około 18 procent, powiększając wszystkie etykiety, statystyki, log walki oraz wartości HP i XP. Idealne na ekranach telefonów lub gdy grasz z większej odległości."
                  }
                />
              </label>
            </TooltipTrigger>
            <TooltipContent
              side="left"
              data-a11y-tooltip-content
              className="max-w-[260px] text-xs leading-relaxed"
              onPointerDownOutside={() => setOpenId(null)}
            >
              Zwiększa bazowy rozmiar fontu o ~18% — wszystkie etykiety, statystyki,
              log i wartości HP/XP stają się większe. Idealne na małych ekranach
              telefonów lub gdy chcesz grać z większej odległości.
            </TooltipContent>
          </Tooltip>

          <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
            💡 Najedź kursorem lub stuknij wiersz na telefonie, aby zobaczyć szczegóły. Stuknij obok lub naciśnij Esc, aby zamknąć.
          </p>
        </Card>
      </div>
    </TooltipProvider>
  );
}
