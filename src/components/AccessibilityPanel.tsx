import { GraphicsSettings } from "@/graphics/GraphicsSettings";
import { useEffect, useRef, useState } from "react";
import { useA11ySettings, A11Y_PRESETS, type Colorblind, type NarratorMode } from "@/hooks/useA11ySettings";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { NarratorCaptions } from "@/components/NarratorCaptions";
import { pushCaption } from "@/lib/narratorCaptions";
import { enqueueSpeech } from "@/lib/narratorQueue";

type OpenId = "hc" | "lt" | "rm" | "df" | null;

const COLORBLIND_OPTIONS: { value: Colorblind; label: string; desc: string }[] = [
  { value: "off", label: "Wył.", desc: "Bez korekcji" },
  { value: "protan", label: "Protan", desc: "Brak czerwonego" },
  { value: "deuter", label: "Deuter", desc: "Brak zielonego" },
  { value: "tritan", label: "Tritan", desc: "Brak niebieskiego" },
  { value: "achroma", label: "Achro", desc: "Skala szarości" },
];

const NARRATOR_OPTIONS: { value: NarratorMode; label: string; desc: string }[] = [
  { value: "off", label: "Wył.", desc: "Cisza" },
  { value: "drops", label: "Eventy", desc: "Tylko nagrody, level up, dropy" },
  { value: "full", label: "Pełna", desc: "Każdy nowy wpis logu" },
];

function notifySaved(label: string) {
  toast.success(`Zapisano ✓ ${label}`, { duration: 1400 });
}

export function AccessibilityPanel() {
  const { settings, update, applyPreset, reset, exportJson, importJson } = useA11ySettings();
  const [openId, setOpenId] = useState<OpenId>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active preset detection
  const activePreset = (Object.keys(A11Y_PRESETS) as (keyof typeof A11Y_PRESETS)[]).find(
    (k) => JSON.stringify(A11Y_PRESETS[k].state) === JSON.stringify(settings)
  );

  useEffect(() => {
    if (!openId) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      const el = target as HTMLElement;
      if (el.closest?.("[data-a11y-tooltip-content]")) return;
      setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenId(null); };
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

  const toggle = (id: Exclude<OpenId, null>) => setOpenId((c) => (c === id ? null : id));

  const onExport = () => {
    try {
      const data = exportJson();
      navigator.clipboard?.writeText(data);
      toast.success("Skopiowano JSON do schowka");
    } catch {
      toast.error("Nie udało się skopiować");
    }
  };
  const onImportClick = () => fileInputRef.current?.click();
  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    if (importJson(text)) toast.success("Wczytano ustawienia");
    else toast.error("Nieprawidłowy plik JSON");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const speakTest = () => {
    if (!("speechSynthesis" in window)) {
      toast.error("Twoja przeglądarka nie obsługuje syntezy mowy");
      return;
    }
    const text = "Witaj w Kaczygangu. Narrator gotowy do walki.";
    pushCaption(text);
    enqueueSpeech(text, {
      rate: settings.narratorRate,
      lang: "pl-PL",
      interrupt: true,
    });
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div ref={rootRef}>
        <Card className="p-3 space-y-3 border-moss/40">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base">♿ Dostępność</h3>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"
              onClick={() => { reset(); notifySaved("przywrócono domyślne"); }}>
              ↺ Reset
            </Button>
          </div>

          {/* Presets */}
          <div>
            <div className="text-xs text-muted-foreground mb-1.5">Profile szybkie:</div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(A11Y_PRESETS) as (keyof typeof A11Y_PRESETS)[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className="a11y-preset-chip"
                  data-active={activePreset === k}
                  onClick={() => { applyPreset(k); notifySaved(A11Y_PRESETS[k].label); }}
                  aria-pressed={activePreset === k}
                >
                  <span aria-hidden>{A11Y_PRESETS[k].emoji}</span>
                  {A11Y_PRESETS[k].label}
                </button>
              ))}
            </div>
          </div>

          {/* High contrast */}
          <Tooltip open={openId === "hc"} onOpenChange={(o) => setOpenId(o ? "hc" : openId === "hc" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("hc")}
                onMouseLeave={() => setOpenId((c) => (c === "hc" ? null : c))}
                onTouchStart={(e) => {
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) { e.preventDefault(); toggle("hc"); }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm">🌓 Wysoki kontrast</div>
                  <div className="text-xs text-muted-foreground">Czarno-biało-żółta paleta, grube obramowania.</div>
                </div>
                <Switch
                  checked={settings.highContrast}
                  onCheckedChange={(v) => { update("highContrast", v); notifySaved("kontrast"); }}
                  aria-label="Wysoki kontrast"
                />
              </label>
            </TooltipTrigger>
            <TooltipContent side="left" data-a11y-tooltip-content className="max-w-[260px] text-xs leading-relaxed">
              Zamienia bagienną paletę na czarno-biało-żółtą z grubszymi obramowaniami. Wyłącza poświaty i cienie — pomocne przy słabym wzroku.
            </TooltipContent>
          </Tooltip>

          {/* Large text */}
          <Tooltip open={openId === "lt"} onOpenChange={(o) => setOpenId(o ? "lt" : openId === "lt" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("lt")}
                onMouseLeave={() => setOpenId((c) => (c === "lt" ? null : c))}
                onTouchStart={(e) => {
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) { e.preventDefault(); toggle("lt"); }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm">🔠 Większa czcionka</div>
                  <div className="text-xs text-muted-foreground">Powiększa cały tekst o ~18%.</div>
                </div>
                <Switch
                  checked={settings.largeText}
                  onCheckedChange={(v) => { update("largeText", v); notifySaved("rozmiar tekstu"); }}
                  aria-label="Większa czcionka"
                />
              </label>
            </TooltipTrigger>
            <TooltipContent side="left" data-a11y-tooltip-content className="max-w-[260px] text-xs leading-relaxed">
              Zwiększa bazowy rozmiar fontu. Wszystkie etykiety, statystyki i wartości HP/XP stają się większe.
            </TooltipContent>
          </Tooltip>

          <GraphicsSettings />
          {/* Reduce motion */}
          <Tooltip open={openId === "rm"} onOpenChange={(o) => setOpenId(o ? "rm" : openId === "rm" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("rm")}
                onMouseLeave={() => setOpenId((c) => (c === "rm" ? null : c))}
                onTouchStart={(e) => {
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) { e.preventDefault(); toggle("rm"); }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm">🛑 Mniej animacji</div>
                  <div className="text-xs text-muted-foreground">Wyłącza shake, pulsy, świetliki.</div>
                </div>
                <Switch
                  checked={settings.reduceMotion}
                  onCheckedChange={(v) => { update("reduceMotion", v); notifySaved("animacje"); }}
                  aria-label="Redukcja animacji"
                />
              </label>
            </TooltipTrigger>
            <TooltipContent side="left" data-a11y-tooltip-content className="max-w-[260px] text-xs leading-relaxed">
              Wycisza wszystkie animacje i przejścia (przydatne przy chorobie lokomocyjnej i migotliwych ekranach).
            </TooltipContent>
          </Tooltip>

          {/* Dyslexia font */}
          <Tooltip open={openId === "df"} onOpenChange={(o) => setOpenId(o ? "df" : openId === "df" ? null : openId)}>
            <TooltipTrigger asChild>
              <label
                className="flex items-center justify-between gap-3 cursor-pointer"
                onMouseEnter={() => setOpenId("df")}
                onMouseLeave={() => setOpenId((c) => (c === "df" ? null : c))}
                onTouchStart={(e) => {
                  const t = e.target as HTMLElement;
                  if (!t.closest("[role='switch']")) { e.preventDefault(); toggle("df"); }
                }}
              >
                <div className="flex-1">
                  <div className="font-semibold text-sm">🔤 Czcionka dysleksja</div>
                  <div className="text-xs text-muted-foreground">Wyraźna typografia, większe odstępy.</div>
                </div>
                <Switch
                  checked={settings.dyslexiaFont}
                  onCheckedChange={(v) => { update("dyslexiaFont", v); notifySaved("czcionka"); }}
                  aria-label="Czcionka przyjazna dysleksji"
                />
              </label>
            </TooltipTrigger>
            <TooltipContent side="left" data-a11y-tooltip-content className="max-w-[260px] text-xs leading-relaxed">
              Włącza czcionkę o wyrazistych literach i większe odstępy między słowami. Pomocne przy dysleksji i zmęczeniu wzroku.
            </TooltipContent>
          </Tooltip>

          {/* Left-handed mode */}
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex-1">
              <div className="font-semibold text-sm">🤚 Tryb leworęczny</div>
              <div className="text-xs text-muted-foreground">Bohater po lewej, przyciski akcji po prawej.</div>
            </div>
            <Switch
              checked={settings.leftHanded}
              onCheckedChange={(v) => { update("leftHanded", v); notifySaved("tryb leworęczny"); }}
              aria-label="Tryb leworęczny — odwraca układ bohatera i przycisków akcji"
            />
          </label>

          {/* Achievement toasts */}
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex-1">
              <div className="font-semibold text-sm">🏅 Powiadomienia o osiągnięciach</div>
              <div className="text-xs text-muted-foreground">Wyłącz, jeśli nie chcesz wyskakujących komunikatów o odblokowaniach.</div>
            </div>
            <Switch
              checked={settings.achievementToasts}
              onCheckedChange={(v) => { update("achievementToasts", v); notifySaved(v ? "powiadomienia wł." : "powiadomienia wył."); }}
              aria-label="Powiadomienia o odblokowanych osiągnięciach"
            />
          </label>

          {/* Colorblind */}
          <div className="space-y-1.5">
            <div className="font-semibold text-sm">🎨 Tryb daltonizmu</div>
            <div className="flex flex-wrap gap-1">
              {COLORBLIND_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className="a11y-preset-chip"
                  data-active={settings.colorblind === o.value}
                  onClick={() => { update("colorblind", o.value); notifySaved(`daltonizm: ${o.label}`); }}
                  title={o.desc}
                  aria-pressed={settings.colorblind === o.value}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Narrator */}
          <div className="space-y-1.5 pt-2 border-t border-border/40">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm">🔊 Narrator (TTS)</div>
              <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={speakTest}>
                ▶ Test
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {NARRATOR_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className="a11y-preset-chip"
                  data-active={settings.narrator === o.value}
                  onClick={() => { update("narrator", o.value); notifySaved(`narrator: ${o.label}`); }}
                  title={o.desc}
                  aria-pressed={settings.narrator === o.value}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {settings.narrator !== "off" && (
              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Tempo mowy</span>
                  <span className="tabular-nums">{settings.narratorRate.toFixed(2)}×</span>
                </div>
                <Slider
                  value={[settings.narratorRate]}
                  min={0.7} max={1.4} step={0.05}
                  onValueChange={(v) => update("narratorRate", v[0] ?? 1)}
                  aria-label="Tempo mowy narratora"
                />
              </div>
            )}
            <NarratorCaptions variant="panel" alwaysShow />
          </div>

          {/* Advanced: import/export */}
          <div className="pt-2 border-t border-border/40">
            <Button
              type="button" variant="ghost" size="sm" className="h-7 w-full text-xs"
              onClick={() => setShowAdvanced((s) => !s)}
              aria-expanded={showAdvanced}
            >
              {showAdvanced ? "▲ Ukryj" : "▼ Pokaż"} eksport / import
            </Button>
            {showAdvanced && (
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={onExport}>
                  📋 Kopiuj JSON
                </Button>
                <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={onImportClick}>
                  📂 Wczytaj plik
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={onImportFile}
                />
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
            💡 Stuknij wiersz na telefonie lub najedź kursorem, aby zobaczyć szczegóły. Esc zamyka tooltip.
          </p>
        </Card>
      </div>
    </TooltipProvider>
  );
}
