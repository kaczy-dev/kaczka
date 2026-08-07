import { supabase } from "@/integrations/supabase/client";

export type LeaderRow = {
  client_id: string;
  nick: string;
  level: number;
  dps: number;
  click_dmg: number;
  prestige: number;
  created_at: string;
};

export type RangeFilter = "week" | "all";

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
export async function fetchLeaderboard(range: RangeFilter, limit = 50): Promise<LeaderRow[]> {
  let q = supabase
    .from("leaderboard_entries")
    .select("client_id, nick, level, dps, click_dmg, prestige, created_at")
    .order("level", { ascending: false })
    .order("dps", { ascending: false })
    .limit(500);

  if (range === "week") q = q.gte("created_at", weekStart().toISOString());

  const { data, error } = await q;
  if (error) throw error;

  const best = new Map<string, LeaderRow>();
  for (const row of (data ?? []) as LeaderRow[]) {
    const prev = best.get(row.client_id);
    if (!prev || row.level > prev.level || (row.level === prev.level && row.dps > prev.dps)) {
      best.set(row.client_id, row);
    }
  }
  return [...best.values()]
    .sort((a, b) => b.level - a.level || b.dps - a.dps)
    .slice(0, limit);
}

/** Zgłasza wynik do globalnego rankingu (wpisy są tylko dopisywane). */
export async function submitScore(input: {
  nick: string;
  level: number;
  dps: number;
  clickDmg: number;
  prestige: number;
}) {
  const { error } = await supabase.from("leaderboard_entries").insert({
    client_id: getClientId(),
    nick: input.nick.trim().slice(0, 20),
    level: Math.max(1, Math.round(input.level)),
    dps: Math.max(0, Math.round(input.dps)),
    click_dmg: Math.max(0, Math.round(input.clickDmg)),
    prestige: Math.max(0, Math.round(input.prestige)),
  });
  if (error) throw error;
}
