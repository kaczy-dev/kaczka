import { useA11ySettings } from "@/hooks/useA11ySettings";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";

export function AccessibilityPanel() {
  const { settings, toggleHighContrast, toggleLargeText } = useA11ySettings();

  return (
    <Card className="p-3 space-y-3 border-moss/40">
      <h3 className="font-display text-base">♿ Dostępność</h3>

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
    </Card>
  );
}
