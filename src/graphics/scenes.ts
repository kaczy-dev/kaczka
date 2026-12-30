import type { Zone } from "@/game/data";
import type { SkillId } from "@/game/skills";

export type Landmark = NonNullable<Zone["landmark"]>;
export type CombatVisualEvent = SkillId | "critical" | "victory" | "hit" | "counter" | "discover" | "guarded" | "exposed";
export interface SceneDefinition {
  weather: "rain" | "mist" | "clear" | "inside";
  foreground: "leaves" | "birds" | "embers" | "dust";
  light: number;
  source: [number, number];
  water?: number;
}
export const scenes: Record<Landmark, SceneDefinition> = {
  "waly-chrobrego": {
    weather: "clear",
    foreground: "birds",
    light: 0xffc478,
    source: [0.21, 0.2],
    water: 0.76,
  },
  "dworzec-niebuszewo": {
    weather: "rain",
    foreground: "birds",
    light: 0xffdb91,
    source: [0.74, 0.56],
    water: 0.85,
  },
  "park-kasprowicza": {
    weather: "mist",
    foreground: "leaves",
    light: 0xffedac,
    source: [0.72, 0.13],
    water: 0.78,
  },
  lucznicza: {
    weather: "rain",
    foreground: "leaves",
    light: 0xffac55,
    source: [0.18, 0.43],
  },
  szmaragdowe: {
    weather: "mist",
    foreground: "dust",
    light: 0x96ffde,
    source: [0.29, 0.22],
    water: 0.65,
  },
  quistorp: { weather: "mist", foreground: "leaves", light: 0xffca82, source: [0.18, 0.18] },
  lasztownia: {
    weather: "rain",
    foreground: "birds",
    light: 0xdc97ff,
    source: [0.8, 0.34],
    water: 0.73,
  },
  zamek: { weather: "clear", foreground: "birds", light: 0xffda8b, source: [0.24, 0.13] },
  manhattan: { weather: "clear", foreground: "dust", light: 0xffca74, source: [0.78, 0.19] },
  "pub-klatka-43": {
    weather: "inside",
    foreground: "embers",
    light: 0xff648b,
    source: [0.73, 0.26],
  },
};
export const profiles = {
  auto: "Automatyczna",
  low: "Oszczędna",
  standard: "Standard",
  high: "Wysoka",
  ultra: "Ultra",
} as const;
export type GraphicsQuality = keyof typeof profiles;
export const qualityKey = "kaczygang.graphics.v1";
export function readQuality(): GraphicsQuality {
  try {
    const value = localStorage.getItem(qualityKey);
    if (value && Object.hasOwn(profiles, value)) return value as GraphicsQuality;
  } catch {
    /* Storage is optional. */
  }
  return "ultra";
}
export const lightAt = (hour: number) =>
  hour < 5 || hour >= 21
    ? "night"
    : hour < 7
      ? "dawn"
      : hour < 17
        ? "day"
        : hour < 19
          ? "golden"
          : "twilight";
const weatherIntervalMs = 900_000;

export function weatherAt(id: Landmark, timestamp: number) {
  const scene = scenes[id];
  const phase = Math.floor(timestamp / weatherIntervalMs) + scene.light;
  const intensity = 0.5 + 0.5 * Math.sin(phase * 13.19);
  return {
    intensity,
    storm: scene.weather === "rain" && intensity > 0.92,
    wind: Math.sin(phase * 3.71),
  };
}
export function createWeatherSampler() {
  let cached: { id: Landmark; interval: number; weather: ReturnType<typeof weatherAt> } | undefined;
  return (id: Landmark, timestamp: number) => {
    const interval = Math.floor(timestamp / weatherIntervalMs);
    if (cached?.id === id && cached.interval === interval) return cached.weather;
    const weather = weatherAt(id, timestamp);
    cached = { id, interval, weather };
    return weather;
  };
}
export function qualityStep(current: number, meanMs: number) {
  return meanMs > 26 ? Math.max(0, current - 1) : meanMs < 18 ? Math.min(2, current + 1) : current;
}
export interface GraphicsRenderer {
  destroy(): void;
  emit(event: CombatVisualEvent): void;
}
