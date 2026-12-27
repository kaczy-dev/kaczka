import { useState } from "react";
import { BadgeCheck, CircleHelp, Gift, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cityFinds } from "@/game/cityHunt";

const rewards = [
  { stamps: 1, title: "Odznaka Tropiciela", detail: "Wydana przez gołębia. Okruszek za opłatę urzędową wliczony.", icon: BadgeCheck },
  { stamps: 3, title: "Bilet na kurs widmo", detail: "Ważny na nocny tramwaj, który zawsze odjeżdżał przed chwilą.", icon: Ticket },
  { stamps: 6, title: "Złoty Klucz do Szczecina", detail: "Otwiera skrzynkę z pasztecikami i jeden bardzo uprzejmy domofon.", icon: Gift },
] as const;

const ceremony = [
  "Gołąb w todze odczytuje werdykt: wszystkie 22 fanty są autentyczne. Dwa próbował zjeść, więc ma pewność.",
  "Na dywan wjeżdża tramwaj z tortem w kształcie paprykarza. Motorniczy prosi, żeby nie kasować świeczek.",
  "Dźwigozaur opuszcza z haka Złoty Pasztecik. „Proszę odbierać ostrożnie, jest jeszcze ciepły”.",
];

export function HuntRewards({ stamps, found }: { stamps: number; found: number }) {
  const [act, setAct] = useState(-1);
  const next = rewards.find(reward => reward.stamps > stamps);
  return (
    <>
      <details className="rounded-md border border-border px-3">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold">Nagrody za pieczątki</summary>
        <p className="pb-2 text-sm text-muted-foreground">
          {next ? `Do nagrody „${next.title}” brakuje ${next.stamps - stamps}.` : "Wszystkie nagrody za pieczątki zdobyte."}
          <span className="block">Fanty w kolekcji · {found}/{cityFinds.length}</span>
        </p>
        <ul className="space-y-2 pb-3">
          {rewards.map(({ stamps: threshold, title, detail, icon: Icon }) => {
            const unlocked = stamps >= threshold;
            return (
              <li key={threshold} data-unlocked={unlocked} className="flex items-start gap-2">
                {unlocked ? <Icon size={18} aria-hidden /> : <CircleHelp size={18} aria-hidden />}
                <div>
                  <strong>{title}</strong>
                  <p className="text-muted-foreground">{threshold} {threshold === 1 ? "pieczątka" : threshold === 3 ? "pieczątki" : "pieczątek"} · {unlocked ? "zdobyto" : "do zdobycia"}</p>
                  {unlocked && <p>{detail}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </details>
      {found === cityFinds.length && (
        <section aria-label="Finał kolekcji" className="space-y-2 rounded-md border border-amber-400/50 bg-amber-400/10 p-3">
          <strong className="block">Komplet fantów · 22/22</strong>
          <Button type="button" className="min-h-11 w-full" onClick={() => setAct(value => (value + 1) % ceremony.length)}>
            {act < 0 ? "Otwórz niespodziankę" : act === ceremony.length - 1 ? "Powtórz ceremonię" : "Następny punkt programu"}
          </Button>
          <div role="status">{act >= 0 && <p>{ceremony[act]}</p>}</div>
        </section>
      )}
    </>
  );
}
