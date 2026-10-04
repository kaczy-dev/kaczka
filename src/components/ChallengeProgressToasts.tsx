import { useEffect } from "react";
import { toast } from "sonner";
import { loadEvents } from "@/game/events";
import {
  challengesFor,
  currentPeriods,
  isComplete,
  loadClaimedChallenges,
  metricsForPeriod,
  progressOf,
  type ActiveChallenge,
} from "@/game/challenges";

const SENT_KEY = "kaczygang.challengeProgressToasts.v1";
const MILESTONES = [50, 100] as const;

function loadSent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SENT_KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveSent(keys: string[]) {
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify([...new Set(keys)].slice(-200)));
  } catch {
    /* brak miejsca — pomijamy */
  }
}

function fmtProgress(value: number, goal: number, metric: ActiveChallenge["def"]["metric"]): string {
  const fmt = (n: number) =>
    metric === "hours" ? `${(Math.round(n * 10) / 10).toLocaleString("pl-PL")} h` : String(Math.floor(n));
  return `${fmt(value)}/${fmt(goal)}`;
}

/** Toastuje progi 50% i 100% postępu aktywnych wyzwań tygodniowych/sezonowych. */
export function ChallengeProgressToasts() {
  useEffect(() => {
    const check = () => {
      const events = loadEvents();
      const claimed = new Set(loadClaimedChallenges());
      const sent = loadSent();
      let changed = false;

      for (const period of currentPeriods()) {
        const metrics = metricsForPeriod(events, period);
        for (const ch of challengesFor(period)) {
          if (claimed.has(ch.uid)) continue;
          const value = progressOf(ch, metrics);
          const pct = (value / ch.goal) * 100;

          // Tylko najwyższy osiągnięty próg; niższe oznaczamy jako wysłane bez toastu.
          const reached = MILESTONES.filter((m) => pct >= m);
          for (const mark of reached) {
            const key = `${ch.uid}:${mark}`;
            if (sent.includes(key)) continue;
            sent.push(key);
            changed = true;
            if (mark !== reached[reached.length - 1]) continue;

            const progress = fmtProgress(value, ch.goal, ch.def.metric);
            if (mark === 100 && isComplete(ch, metrics)) {
              toast.success(`${ch.def.icon} Wyzwanie ukończone: ${ch.def.title}!`, {
                description: `Postęp: ${progress} — odbierz nagrodę (${ch.rewardGold} 🪙, ${ch.rewardXp} XP) w zakładce Staty.`,
                duration: 9000,
              });
            } else if (mark === 50) {
              toast.info(`${ch.def.icon} Połowa wyzwania „${ch.def.title}”!`, {
                description: `Postęp: ${progress} (${Math.min(99, Math.floor(pct))}%). Jesteś na dobrej drodze!`,
                duration: 7000,
              });
            }
          }
        }
      }
      if (changed) saveSent(sent);
    };

    // Opóźnienie: Toaster montuje się po tym komponencie i gubi wcześniejsze toasty.
    const first = window.setTimeout(check, 1500);
    window.addEventListener("kaczygang:events", check);
    window.addEventListener("kaczygang:challenges", check);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("kaczygang:events", check);
      window.removeEventListener("kaczygang:challenges", check);
    };
  }, []);
  return null;
}
