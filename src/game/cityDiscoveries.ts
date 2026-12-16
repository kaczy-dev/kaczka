import { useSyncExternalStore } from "react";
import { ZONES, type Zone } from "./data";

type Landmark = NonNullable<Zone["landmark"]>;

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
