import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { loadEvents, type GameEvent } from "@/game/events";
import {
  STATS_ACHIEVEMENTS,
  computeMetrics,
  isComplete,
  loadPeakMetrics,
  mergeMetrics,
  type StatsMetrics,
} from "@/game/statsAchievements";

/** Global toast tracker for stat-based achievements.
 *
 * Computes metrics from events and shows a sonner toast whenever an achievement
 * becomes newly completed. Mounted once in the root so it works regardless of
 * which tab the player is currently viewing.
 */
export function StatsAchievementsToasts() {
  const prevRef = useRef<StatsMetrics | null>(null);
  const toastedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined") return;

    const check = (events?: GameEvent[]) => {
      const currentEvents = events ?? loadEvents();
      const metrics = mergeMetrics(loadPeakMetrics(), computeMetrics(currentEvents));
      const prev = prevRef.current;

      if (!prev) {
        prevRef.current = metrics;
        return;
      }

      if (prev === metrics) {
        // mergeMetrics returns a new object, so strict equality won't happen;
        // this branch is just defensive.
        return;
      }

      for (const a of STATS_ACHIEVEMENTS) {
        const wasComplete = isComplete(a, prev);
        const nowComplete = isComplete(a, metrics);
        if (!wasComplete && nowComplete && !toastedRef.current.has(a.id)) {
          toastedRef.current.add(a.id);
          toast.success(`Odblokowano osiągnięcie! ${a.icon} ${a.title}`, {
            description: `${a.desc} — Nagroda: ${a.rewardGold} 🪙 / ${a.rewardXp} XP`,
            duration: 6000,
          });
        }
      }

      prevRef.current = metrics;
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
    };
  }, []);

  return null;
}
