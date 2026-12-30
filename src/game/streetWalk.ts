export const streetStops = [
  { address: 43, camera: "30%", action: "Sprawdź dzwonek", prop: "🔔", gag: "Domofon odpowiada „kwa”. Sąsiad na wszelki wypadek wciska jeszcze raz." },
  { address: 41, camera: "50%", action: "Zobacz, co niesie przechodzień", prop: "🧾", gag: "Gołąb wyciąga paragon za pasztecika i żąda zwrotu w okruszkach." },
  { address: 39, camera: "70%", action: "Sprawdź strzałę", prop: "🏹", gag: "Łucznik zostawił strzałę z karteczką „Zaraz wracam”. Stoi dwa metry dalej." },
] as const;

type StreetAddress = typeof streetStops[number]["address"];
export type StreetProgress = { address: StreetAddress; found: StreetAddress[] };
type StreetStorage = Pick<Storage, "getItem" | "setItem">;
const key = "kaczygang.street-walk.v1";

function isStreetAddress(value: unknown): value is StreetAddress {
  return streetStops.some(stop => stop.address === value);
}

export function readStreetProgress(storage?: StreetStorage): StreetProgress {
  try {
    const saved = JSON.parse((storage ?? localStorage).getItem(key) ?? "null");
    const address = isStreetAddress(saved?.address) ? saved.address : streetStops[0].address;
    const found = Array.isArray(saved?.found) ? [...new Set<StreetAddress>(saved.found.filter(isStreetAddress))] : [];
    return { address, found };
  } catch {
    return { address: streetStops[0].address, found: [] };
  }
}

export function saveStreetProgress(progress: StreetProgress, storage?: StreetStorage) {
  try {
    (storage ?? localStorage).setItem(key, JSON.stringify(progress));
  } catch {
    // The current walk remains playable when browser storage is unavailable.
  }
}
