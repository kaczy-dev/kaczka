import { useA11ySettings } from "@/hooks/useA11ySettings";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function AccessibilityPanel() {
  const { settings, toggleHighContrast, toggleLargeText } = useA11ySettings();

  return (
    <TooltipProvider delayDuration={150}>
      <Card className="p-3 space-y-3 border-moss/40">
        <h3 className="font-display text-base">♿ Dostępność</h3>

        <Tooltip>
          <TooltipTrigger asChild>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex-1">
                <div className="font-semibold text-sm">🌓 Wysoki kontrast</div>
                <div className="text-xs text-muted-foreground">
                  Mocniejsze kolory tła i tekstu, wyraźniejsze obramowania.
                </div>
              </div>
              <Switch
                checked={settings.highContrast}
                onCheckedChange={toggleHighContrast}
                aria-label="Wysoki kontrast"
              />
            </label>
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-[260px] text-xs leading-relaxed">
            Zamienia bagienną paletę na czarno-biało-żółtą z grubszymi obramowaniami
            kart, przycisków i pasków HP/XP. Wyłącza dekoracyjne poświaty i cienie,
            żeby wszystko było wyraźnie odróżnialne — pomocne przy słabym wzroku
            lub jasnym świetle ekranu.
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="flex-1">
                <div className="font-semibold text-sm">🔠 Większa czcionka</div>
                <div className="text-xs text-muted-foreground">
                  Powiększa tekst w całej grze o ok. 18% dla lepszej czytelności.
                </div>
              </div>
              <Switch
                checked={settings.largeText}
                onCheckedChange={toggleLargeText}
                aria-label="Większa czcionka"
              />
            </label>
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-[260px] text-xs leading-relaxed">
            Zwiększa bazowy rozmiar fontu o ~18% — wszystkie etykiety, statystyki,
            log i wartości HP/XP stają się większe. Idealne na małych ekranach
            telefonów lub gdy chcesz grać z większej odległości.
          </TooltipContent>
        </Tooltip>

        <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
          💡 Najedź kursorem (lub przytrzymaj palec) na przełącznik, aby zobaczyć szczegóły.
        </p>
      </Card>
    </TooltipProvider>
  );
}
