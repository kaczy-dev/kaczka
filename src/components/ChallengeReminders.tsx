import { useEffect } from "react";
import { toast } from "sonner";
import { loadEvents } from "@/game/events";
import {
  challengesFor,
  currentPeriods,
  isComplete,
  loadClaimedChallenges,
  metricsForPeriod,
  timeLeft,
} from "@/game/challenges";

const SENT_KEY = "kaczygang.challengeReminders.v1";
const MARKS = [
  { id: "1d", ms: 86_400_000, label: "1 dzień" },
  { id: "1h", ms: 3_600_000, label: "1 godzinę" },
];

function loadSent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SENT_KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/** Przypomnienia 1 dzień i 1 godzinę przed końcem tygodnia/sezonu wyzwań. */
export function ChallengeReminders() {
  useEffect(() => {
    const check = () => {
      const now = Date.now();
      const sent = loadSent();
      const claimed = new Set(loadClaimedChallenges());
      const events = loadEvents();
      let changed = false;
      for (const p of currentPeriods(now)) {
        const left = p.end - now;
        // tylko najbliższy próg, żeby nie wysłać 1d i 1h naraz
        const mark = [...MARKS].reverse().find((m) => left <= m.ms);
        if (!mark) continue;
        const key = `${p.key}:${mark.id}`;
        if (sent.includes(key)) continue;
        sent.push(key);
        changed = true;
        const m = metricsForPeriod(events, p);
        const list = challengesFor(p);
        const open = list.filter((c) => !claimed.has(c.uid));
        if (!open.length) continue;
        const ready = open.filter((c) => isComplete(c, m)).length;
        const scope = p.scope === "week" ? "tygodniowych" : "sezonowych";
        const title = `⏳ Koniec wyzwań ${scope} za ${mark.label}!`;
        const body = `Zostało ${timeLeft(p, now)}. Do odebrania: ${ready}, w toku: ${open.length - ready}.`;
        toast.warning(title, { description: body, duration: 10000 });
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification(title, { body, icon: "/favicon.png" });
          } catch {
            /* pomijamy */
          }
        }
      }
      if (changed) localStorage.setItem(SENT_KEY, JSON.stringify(sent.slice(-40)));
    };
    check();
    const t = window.setInterval(check, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return null;
}
