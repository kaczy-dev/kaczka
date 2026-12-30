import { useSyncExternalStore } from "react";
import { ZONES, ZONES_BY_LEVEL, zoneTier, type Zone } from "./data";

type Landmark = NonNullable<Zone["landmark"]>;

export const cityPostcards = {
  "dworzec-niebuszewo": { name: "Bilet z Orzeszkowej", x: 13, y: 57, effect: "light" },
  lucznicza: { name: "Pocztówka spod 43", x: 19, y: 62, effect: "spark" },
  "park-kasprowicza": { name: "Koperta z Rusałki", x: 58, y: 64, effect: "ripple" },
  "waly-chrobrego": { name: "Panorama znad Odry", x: 39, y: 49, effect: "light" },
  szmaragdowe: { name: "Turkusowe pióro", x: 86, y: 82, effect: "ripple" },
  quistorp: { name: "Szkic dawnej wieży", x: 65, y: 48, effect: "spark" },
  lasztownia: { name: "Nocne Dźwigozaury", x: 24, y: 43, effect: "light" },
  zamek: { name: "Lwy z zamkowego zegara", x: 65, y: 38, effect: "spark" },
  manhattan: { name: "Żeton z Manhattanu", x: 83, y: 69, effect: "spark" },
  "pub-klatka-43": { name: "Podkładka z Klatki 43", x: 77, y: 47, effect: "light" },
} satisfies Record<Landmark, { name: string; x: number; y: number; effect: "light" | "spark" | "ripple" }>;

const storagePrefix = "kaczygang.city-discovery.";
const changed = "kaczygang:discovery-changed";
const sessionDiscoveries = new Set<Landmark>();
const landmarks = ZONES.flatMap(zone => zone.landmark ? [zone.landmark] : []);
const serverSnapshot = () => "";

function getSnapshot() {
  try {
    return landmarks.filter(id => sessionDiscoveries.has(id) || localStorage.getItem(storagePrefix + id) === "1").join(",");
  } catch {
    return landmarks.filter(id => sessionDiscoveries.has(id)).join(",");
  }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(storagePrefix)) notify();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changed, notify);
  };
}

export function useCityDiscoveries() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const collected = snapshot.split(",");
  return landmarks.filter(id => collected.includes(id));
}

export function collectCityDiscovery(landmark: Landmark) {
  try {
    localStorage.setItem(storagePrefix + landmark, "1");
  } catch {
    sessionDiscoveries.add(landmark);
  }
  window.dispatchEvent(new Event(changed));
}

export const cityDiscoveryTotal = landmarks.length;

export function nextCityDiscovery(collected: readonly Landmark[], currentZoneId: number, unlockedZone: number) {
  const pending = ZONES_BY_LEVEL.filter(zone => zone.landmark && !collected.includes(zone.landmark));
  const current = pending.find(zone => zone.id === currentZoneId && zoneTier(zone) <= unlockedZone);
  return current ?? pending[0];
}

const duckPrefix = "kaczygang.city-discovery.duck.";
const sessionDucks = new Set<Landmark>();

function duckSnapshot() {
  try {
    return landmarks.filter(id => sessionDucks.has(id) || localStorage.getItem(duckPrefix + id) === "1").join(",");
  } catch {
    return landmarks.filter(id => sessionDucks.has(id)).join(",");
  }
}

export function useHiddenDucks() {
  const snapshot = useSyncExternalStore(subscribe, duckSnapshot, serverSnapshot);
  return landmarks.filter(id => snapshot.split(",").includes(id));
}

export function findHiddenDuck(id: Landmark) {
  try {
    localStorage.setItem(duckPrefix + id, "1");
  } catch {
    sessionDucks.add(id);
  }
  window.dispatchEvent(new Event(changed));
}
