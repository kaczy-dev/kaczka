// Lokalne zbieranie zdarzeń gry (bez konta, tylko przeglądarka).
// Typy zdarzeń: odrodzenie, legendarny drop, długość sesji.

export type GameEventType = "prestige" | "drop_legendary" | "session_length";

export interface GameEvent {
  /** Timestamp (ms). */
  ts: number;
  type: GameEventType;
  /** Wartość liczbowa: poziom (prestige), iLvl (drop), sekundy (sesja). */
  value: number;
  /** Krótki opis do UI. */
  label?: string;
}

const KEY = "kaczygang.events.v1";
const MAX_EVENTS = 2000;
/** Zdarzenia starsze niż 30 dni są usuwane przy zapisie. */
const RETENTION_DAYS = 30;

export function loadEvents(): GameEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((e): e is GameEvent => !!e && typeof e.ts === "number" && typeof e.type === "string");
  } catch {
    return [];
  }
}

function save(events: GameEvent[]) {
  if (typeof window === "undefined") return;
  const cutoff = Date.now() - RETENTION_DAYS * 86_400_000;
  const trimmed = events.filter((e) => e.ts >= cutoff).slice(-MAX_EVENTS);
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    /* brak miejsca — pomijamy */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("kaczygang:events"));
}

/** Zapisuje zdarzenie i powiadamia nasłuchujące komponenty. */
export function trackEvent(type: GameEventType, value = 0, label?: string) {
  if (typeof window === "undefined") return;
  save([...loadEvents(), { ts: Date.now(), type, value: Math.round(value), label }]);
}

export function clearEvents() {
  save([]);
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export interface DaySummary {
  day: string;
  prestiges: number;
  /** Najwyższy poziom, z którego nastąpiło odrodzenie. */
  bestPrestigeLevel: number;
  legendaries: number;
  /** Sekundy gry w danym dniu. */
  seconds: number;
  sessions: number;
}

/** Podsumowanie po dniach (najnowszy dzień pierwszy), dla ostatnich `days` dni. */
export function summarizeByDay(events: GameEvent[], days = 7): DaySummary[] {
  const out: DaySummary[] = [];
  const now = Date.now();
  for (let i = 0; i < days; i++) {
    const ts = now - i * 86_400_000;
    const day = dayKey(ts);
    const of = events.filter((e) => dayKey(e.ts) === day);
    const prestige = of.filter((e) => e.type === "prestige");
    const sessions = of.filter((e) => e.type === "session_length");
    out.push({
      day,
      prestiges: prestige.length,
      bestPrestigeLevel: prestige.reduce((m, e) => Math.max(m, e.value), 0),
      legendaries: of.filter((e) => e.type === "drop_legendary").length,
      seconds: sessions.reduce((s, e) => s + e.value, 0),
      sessions: sessions.length,
    });
  }
  return out;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}
