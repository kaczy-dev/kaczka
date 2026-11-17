import { supabase } from "@/integrations/supabase/client";

export type LeaderRow = {
  client_id: string;
  nick: string;
  level: number;
  dps: number;
  click_dmg: number;
  prestige: number;
  created_at: string;
  user_id: string | null;
  avatar: string | null;
  rounds_won: number;
};

export type RangeFilter = "week" | "lastWeek" | "all";
export type RankCategory = "level" | "dps" | "prestige" | "rounds";

export const CATEGORY_LABEL: Record<RankCategory, string> = { level: "Poziom", dps: "DPS", prestige: "Prestiż", rounds: "Wygrane rundy" };

/** Nagrody za miejsce w tygodniowym rankingu (każda kategoria osobno). */
export const PLACE_PRIZES: { maxPlace: number; gold: number; xp: number; label: string }[] = [
  { maxPlace: 1, gold: 5000, xp: 1000, label: "🥇 1. miejsce" },
  { maxPlace: 2, gold: 3000, xp: 600, label: "🥈 2. miejsce" },
  { maxPlace: 3, gold: 2000, xp: 400, label: "🥉 3. miejsce" },
  { maxPlace: 10, gold: 800, xp: 150, label: "🏅 Top 10" },
  { maxPlace: 25, gold: 300, xp: 60, label: "🎖 Top 25" },
];

export function prizeFor(place: number) {
  return place > 0 ? PLACE_PRIZES.find((p) => place <= p.maxPlace) ?? null : null;
}

const PRIZE_KEY = "kaczygang.rankPrizes.v1";
export function loadClaimedPrizes(): string[] {
  if (typeof localStorage === "undefined") return [];
  try { const r = JSON.parse(localStorage.getItem(PRIZE_KEY) ?? "[]"); return Array.isArray(r) ? r : []; } catch { return []; }
}
export function saveClaimedPrize(key: string) {
  localStorage.setItem(PRIZE_KEY, JSON.stringify([...loadClaimedPrizes(), key].slice(-60)));
}

function better(c: RankCategory, a: LeaderRow, b: LeaderRow): number {
  if (c === "dps") return b.dps - a.dps || b.level - a.level;
  if (c === "rounds") return b.rounds_won - a.rounds_won || b.level - a.level;
  if (c === "prestige") return b.prestige - a.prestige || b.level - a.level;
  return b.level - a.level || b.dps - a.dps;
}

const NICK_KEY = "kaczygang.nick";
const CID_KEY = "kaczygang.clientId";

/** Stabilny identyfikator urządzenia — pozwala scalić wiele zgłoszeń jednego gracza. */
export function getClientId(): string {
  if (typeof localStorage === "undefined") return "00000000-0000-4000-8000-000000000000";
  let id = localStorage.getItem(CID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CID_KEY, id);
  }
  return id;
}

export function getNick(): string {
  if (typeof localStorage === "undefined") return "";
  return localStorage.getItem(NICK_KEY) ?? "";
}

export function setNick(nick: string) {
  if (typeof localStorage !== "undefined") localStorage.setItem(NICK_KEY, nick.trim().slice(0, 20));
}

/** Poniedziałek 00:00 czasu lokalnego jako początek tygodnia rankingowego. */
export function weekStart(now = new Date()): Date {
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7; // 0 = poniedziałek
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d;
}

export function isValidNick(nick: string): boolean {
  const n = nick.trim();
  return n.length >= 2 && n.length <= 20;
}

/** Pobiera ranking: najlepszy wynik na gracza, sortowany po poziomie, potem DPS. */
export async function fetchLeaderboard(range: RangeFilter, limit = 50, category: RankCategory = "level"): Promise<LeaderRow[]> {
  let q = supabase
    .from("leaderboard_entries")
    .select("client_id, nick, level, dps, click_dmg, prestige, created_at, user_id, avatar, rounds_won")
    .order(category === "rounds" ? "rounds_won" : category, { ascending: false })
    .limit(500);

  // Wygrane rundy liczą się tylko dla graczy z kontem Google — jeden gracz = jedna pozycja.
  if (category === "rounds") q = q.not("user_id", "is", null);

  const ws = weekStart();
  if (range === "week") q = q.gte("created_at", ws.toISOString());
  if (range === "lastWeek") {
    const prev = new Date(ws.getTime() - 7 * 86_400_000);
    q = q.gte("created_at", prev.toISOString()).lt("created_at", ws.toISOString());
  }

  const { data, error } = await q;
  if (error) throw error;

  const best = new Map<string, LeaderRow>();
  for (const row of (data ?? []) as LeaderRow[]) {
    // Gracz z kontem to jedna pozycja niezależnie od urządzenia.
    const key = row.user_id ?? row.client_id;
    const prev = best.get(key);
    if (!prev || better(category, row, prev) < 0) {
      best.set(key, row);
    }
  }
  return [...best.values()]
    .sort((a, b) => better(category, a, b))
    .slice(0, limit);
}

/** Zgłasza wynik do globalnego rankingu (wpisy są tylko dopisywane). */
export async function submitScore(input: {
  nick: string;
  level: number;
  dps: number;
  clickDmg: number;
  prestige: number;
  roundsWon: number;
  userId?: string | null;
  avatar?: string | null;
}) {
  const { error } = await supabase.from("leaderboard_entries").insert({
    user_id: input.userId ?? null,
    avatar: input.avatar ?? null,
    rounds_won: Math.max(0, Math.round(input.roundsWon)),
    client_id: getClientId(),
    nick: input.nick.trim().slice(0, 20),
    level: Math.max(1, Math.round(input.level)),
    dps: Math.max(0, Math.round(input.dps)),
    click_dmg: Math.max(0, Math.round(input.clickDmg)),
    prestige: Math.max(0, Math.round(input.prestige)),
  });
  if (error) throw error;
}

/** Globalne miejsce gracza z kontem w rankingu wygranych rund (wszystkie czasy, wszyscy gracze). */
export async function fetchGlobalRoundsRank(userId: string): Promise<{ rank: number; total: number; roundsWon: number } | null> {
  const { data, error } = await supabase.rpc("global_rounds_rank", { _user_id: userId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : null;
  return row ? { rank: row.rank, total: row.total, roundsWon: row.rounds_won } : null;
}
