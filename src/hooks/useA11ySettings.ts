import { useEffect, useState } from "react";

const KEY = "kaczygang.a11y.v1";

interface A11yState {
  highContrast: boolean;
  largeText: boolean;
}

function load(): A11yState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { highContrast: false, largeText: false, ...JSON.parse(raw) };
  } catch {}
  return { highContrast: false, largeText: false };
}

function applyToHtml(s: A11yState) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("high-contrast", s.highContrast);
  document.documentElement.classList.toggle("large-text", s.largeText);
}

export function useA11ySettings() {
  const [settings, setSettings] = useState<A11yState>(() => {
    if (typeof window === "undefined") return { highContrast: false, largeText: false };
    return load();
  });

  // Apply on mount + on every change
  useEffect(() => {
    applyToHtml(settings);
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  }, [settings]);

  // Sync across tabs / other components
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setSettings(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return {
    settings,
    toggleHighContrast: () => setSettings((s) => ({ ...s, highContrast: !s.highContrast })),
    toggleLargeText: () => setSettings((s) => ({ ...s, largeText: !s.largeText })),
  };
}
