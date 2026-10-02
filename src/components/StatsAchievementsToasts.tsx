import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useA11ySettings } from "@/hooks/useA11ySettings";
import { loadEvents, type GameEvent } from "@/game/events";
import {
  STATS_ACHIEVEMENTS,
  computeMetrics,
  isComplete,
  loadPeakMetrics,
  mergeMetrics,
  progressOf,
  type StatsAchievement,
  type StatsMetrics,
} from "@/game/statsAchievements";

const BATCH_MS = 350;

/** "3/10" albo "1,5 h/5 h" — czytelny postęp osiągnięcia. */
export function formatProgress(a: StatsAchievement, m: StatsMetrics): string {
  const value = progressOf(a, m);
  if (a.metric === "hours") {
    const fmt = (n: number) => n.toFixed(1).replace(".", ",");
    return `${fmt(Math.min(value, a.goal))} h/${a.goal} h`;
  }
  return `${Math.min(Math.floor(value), a.goal)}/${a.goal}`;
}

/** Osiągnięcie najbliżej odblokowania (jeszcze nieukończone). */
function closestIncomplete(
  unlockedIds: Set<string>,
  m: StatsMetrics,
): { a: StatsAchievement; ratio: number } | null {
  let best: { a: StatsAchievement; ratio: number } | null = null;
  for (const a of STATS_ACHIEVEMENTS) {
    if (unlockedIds.has(a.id) || isComplete(a, m)) continue;
    const ratio = progressOf(a, m) / a.goal;
    if (!best || ratio > best.ratio) best = { a, ratio };
  }
  return best;
}


/** Global toast tracker for stat-based achievements.
 *
 * Computes metrics from events and shows a sonner toast whenever an achievement
 * becomes newly completed. Mounted once in the root so it works regardless of
 * which tab the player is currently viewing.
 *
 * Multiple simultaneous unlocks are batched into one toast with a list.
 */
export function StatsAchievementsToasts() {
  const { settings } = useA11ySettings();
  const enabledRef = useRef(settings.achievementToasts);
  enabledRef.current = settings.achievementToasts;
  const prevRef = useRef<StatsMetrics | null>(null);
  const metricsRef = useRef<StatsMetrics | null>(null);
  const toastedRef = useRef<Set<string>>(new Set());
  const pendingRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const flush = () => {
      const pending = pendingRef.current;
      pendingRef.current = new Set();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (pending.size === 0 || !enabledRef.current) return;

      const unlocked = STATS_ACHIEVEMENTS.filter((a) => pending.has(a.id));
      if (unlocked.length === 0) return;

      for (const a of unlocked) {
        toastedRef.current.add(a.id);
      }

      const metrics = metricsRef.current;
      const unlockedIds = new Set(unlocked.map((a) => a.id));
      // Najbliższe jeszcze nieukończone osiągnięcie — pokazujemy, ile brakuje.
      const next = metrics ? closestIncomplete(unlockedIds, metrics) : null;
      const nextLine = next
        ? `\nDo „${next.a.title}” brakuje: ${formatProgress(next.a, metrics!)}`
        : "";

      if (unlocked.length === 1) {
        const a = unlocked[0];
        const prog = metrics ? formatProgress(a, metrics) : null;
        toast.success(`Odblokowano osiągnięcie! ${a.icon} ${a.title}`, {
          description: `${a.desc}${prog ? ` • ${prog} ✓` : ""} — Nagroda: ${a.rewardGold} 🪙 / ${a.rewardXp} XP${nextLine}`,
          duration: 6000,
        });
        return;
      }

      const totalGold = unlocked.reduce((s, a) => s + a.rewardGold, 0);
      const totalXp = unlocked.reduce((s, a) => s + a.rewardXp, 0);
      const list = metrics
        ? unlocked.map((a) => `• ${a.icon} ${a.title} — ${formatProgress(a, metrics)}`).join("\n")
        : unlocked.map((a) => `• ${a.icon} ${a.title}`).join("\n");

      toast.success(`Odblokowano ${unlocked.length} osiągnięcia! 🏅`, {
        description: `${list}\n—\nŁączna nagroda: ${totalGold} 🪙 / ${totalXp} XP${nextLine}`,
        duration: 8000,
      });
    };

    const scheduleFlush = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, BATCH_MS);
    };

    const check = (events?: GameEvent[]) => {
      const currentEvents = events ?? loadEvents();
      const metrics = mergeMetrics(loadPeakMetrics(), computeMetrics(currentEvents));
      metricsRef.current = metrics;
      const prev = prevRef.current;

      if (!prev) {
        prevRef.current = metrics;
        return;
      }

      let newPending = false;
      for (const a of STATS_ACHIEVEMENTS) {
        const wasComplete = isComplete(a, prev);
        const nowComplete = isComplete(a, metrics);
        if (!wasComplete && nowComplete && !toastedRef.current.has(a.id)) {
          pendingRef.current.add(a.id);
          newPending = true;
        }
      }

      prevRef.current = metrics;

      if (newPending) {
        scheduleFlush();
      }
    };

    // Initial check after mount (does not toast already-completed achievements).
    check();

    const onEvents = () => check();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith("kaczygang.")) {
        check();
      }
    };

    window.addEventListener("kaczygang:events", onEvents);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("kaczygang:events", onEvents);
      window.removeEventListener("storage", onStorage);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return null;
}

