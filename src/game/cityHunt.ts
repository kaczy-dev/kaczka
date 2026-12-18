export const cityFinds = [
  { place: "dworzec-niebuszewo", name: "Bilet dla gołębia", clue: "Sprawdź okolice tramwaju po lewej.", x: 17, y: 58 },
  { place: "lasztownia", name: "Złota zawleczka paprykarza", clue: "Szukaj u podstawy pierwszego żurawia.", x: 24, y: 74 },
  { place: "dworzec-niebuszewo", name: "Gwizdek po drugiej zmianie", clue: "Ktoś zostawił go koło wejścia na dworzec.", x: 53, y: 56 },
  { place: "lasztownia", name: "Frytka z rejsu widokowego", clue: "Mewa złożyła prowiant przy krawędzi nabrzeża.", x: 68, y: 83 },
  { place: "dworzec-niebuszewo", name: "Okruszek miesięczny", clue: "Gołąb zgubił go w pobliżu łuku torów.", x: 36, y: 82 },
  { place: "lasztownia", name: "Śrubka od gwarancji", clue: "Upadła między drugim a trzecim żurawiem.", x: 62, y: 62 },
] as const;

const storageKey = "kaczygang.city-hunt.v1";

export function dailyCityFind(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const index = ((day % cityFinds.length) + cityFinds.length) % cityFinds.length;
  return { day, index, item: cityFinds[index] };
}

export function readCityHunt(): { found: number[]; lastDay?: number } {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    const found = Array.isArray(data?.found)
      ? [...new Set<number>(data.found.filter((id: unknown) =>
        typeof id === "number" && Number.isInteger(id) && id >= 0 && id < cityFinds.length))]
      : [];
    return { found, lastDay: Number.isInteger(data?.lastDay) ? data.lastDay : undefined };
  } catch {
    return { found: [] };
  }
}

export function collectCityFind({ day, index }: Pick<ReturnType<typeof dailyCityFind>, "day" | "index">) {
  const current = readCityHunt();
  const next = { found: [...new Set([...current.found, index])], lastDay: day };
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional storage. */ }
  return next;
}
