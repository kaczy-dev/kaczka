// Wybór „bardziej zaawansowanego” zapisu gry (poziom, złoto, ekwipunek) między urządzeniami.
// Zapis to jeden spójny obiekt — nie scalamy pól, tylko wybieramy cały zapis,
// żeby nie zdublować złota ani przedmiotów.

export interface SaveLike {
  level?: number;
  prestige?: { resets?: number };
  totals?: { playSeconds?: number; kills?: number };
  lastSavedTs?: number | null;
}

/** Postęp rośnie monotonicznie: odrodzenia → czas gry → zabójstwa → świeżość zapisu. */
export function progressScore(s: SaveLike | null | undefined): [number, number, number, number] {
  if (!s || typeof s !== "object") return [-1, -1, -1, -1];
  return [s.prestige?.resets ?? 0, s.totals?.playSeconds ?? 0, s.totals?.kills ?? 0, s.lastSavedTs ?? 0];
}

export function pickSave<T extends SaveLike>(local: T | null, cloud: T | null): { save: T | null; from: "local" | "cloud" } {
  if (!cloud) return { save: local, from: "local" };
  if (!local) return { save: cloud, from: "cloud" };
  const a = progressScore(local), b = progressScore(cloud);
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] > b[i] ? { save: local, from: "local" } : { save: cloud, from: "cloud" };
  }
  return { save: local, from: "local" };
}
