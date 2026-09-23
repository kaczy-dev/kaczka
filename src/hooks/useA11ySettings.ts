import { useEffect, useState, useCallback } from "react";

const KEY = "kaczygang.a11y.v2";
const LEGACY_KEY = "kaczygang.a11y.v1";

export type Colorblind = "off" | "protan" | "deuter" | "tritan" | "achroma";
export type NarratorMode = "off" | "drops" | "full";

export interface A11yState {
  highContrast: boolean;
  largeText: boolean;
  reduceMotion: boolean;
  dyslexiaFont: boolean;
  leftHanded: boolean;
  colorblind: Colorblind;
  narrator: NarratorMode;
  narratorRate: number; // 0.7 - 1.4
  achievementToasts: boolean;
}

export const A11Y_DEFAULTS: A11yState = {
  highContrast: false,
  largeText: false,
  reduceMotion: false,
  dyslexiaFont: false,
  leftHanded: false,
  colorblind: "off",
  narrator: "off",
  narratorRate: 1,
  achievementToasts: true,
};

export const A11Y_PRESETS: Record<string, { label: string; emoji: string; state: A11yState }> = {
  default: { label: "Domyślny", emoji: "🌿", state: { ...A11Y_DEFAULTS } },
  senior: {
    label: "Senior",
    emoji: "👴",
    state: { ...A11Y_DEFAULTS, largeText: true, highContrast: true, reduceMotion: true, narrator: "drops" },
  },
  daltonizm: {
    label: "Daltonizm",
    emoji: "🎨",
    state: { ...A11Y_DEFAULTS, colorblind: "deuter", highContrast: false, largeText: true },
  },
  mobile: {
    label: "Mobile",
    emoji: "📱",
    state: { ...A11Y_DEFAULTS, largeText: true, reduceMotion: true },
  },
  dyslexia: {
    label: "Dysleksja",
    emoji: "🔤",
    state: { ...A11Y_DEFAULTS, dyslexiaFont: true, largeText: true },
  },
};

function load(): A11yState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...A11Y_DEFAULTS, ...JSON.parse(raw) };
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) return { ...A11Y_DEFAULTS, ...JSON.parse(legacy) };
  } catch {}
  return { ...A11Y_DEFAULTS };
}

function applyToHtml(s: A11yState) {
  if (typeof document === "undefined") return;
  const r = document.documentElement;
  r.classList.toggle("high-contrast", s.highContrast);
  r.classList.toggle("large-text", s.largeText);
  r.classList.toggle("reduce-motion", s.reduceMotion);
  r.classList.toggle("dyslexia-font", s.dyslexiaFont);
  r.classList.toggle("left-handed", s.leftHanded);
  r.dataset.colorblind = s.colorblind;
}

export function useA11ySettings() {
  const [settings, setSettings] = useState<A11yState>(() => {
    if (typeof window === "undefined") return { ...A11Y_DEFAULTS };
    return load();
  });

  useEffect(() => {
    applyToHtml(settings);
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  }, [settings]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setSettings(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback(<K extends keyof A11yState>(key: K, value: A11yState[K]) => {
    setSettings((s) => ({ ...s, [key]: value }));
  }, []);

  const applyPreset = useCallback((presetKey: keyof typeof A11Y_PRESETS) => {
    const p = A11Y_PRESETS[presetKey];
    if (p) setSettings({ ...p.state });
  }, []);

  const reset = useCallback(() => setSettings({ ...A11Y_DEFAULTS }), []);

  const exportJson = useCallback(() => JSON.stringify(settings, null, 2), [settings]);

  const importJson = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw);
      setSettings({ ...A11Y_DEFAULTS, ...parsed });
      return true;
    } catch { return false; }
  }, []);

  return {
    settings,
    update,
    applyPreset,
    reset,
    exportJson,
    importJson,
    toggleHighContrast: () => update("highContrast", !settings.highContrast),
    toggleLargeText: () => update("largeText", !settings.largeText),
  };
}
