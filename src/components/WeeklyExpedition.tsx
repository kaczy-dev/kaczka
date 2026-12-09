import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { useState } from "react";
import { PanoramaPreview } from "@/components/PanoramaPreview";
import { Card } from "@/components/ui/card";
import { szczecinScenes } from "@/components/SzczecinScene";
import { ZONES } from "@/game/data";
import { EXPEDITION_MILESTONES, type ExpeditionPostcard, type ExpeditionState } from "@/game/expedition";

interface Props {
  expedition: ExpeditionState;
  roundsWon: number;
}

export function ExpeditionSummary({ expedition, roundsWon }: Props) {
  const progress = roundsWon - expedition.startRounds;
  const next = EXPEDITION_MILESTONES.find((goal) => progress < goal.rounds);

  return (
    <>
      <span className="font-semibold">🧭 Wyprawa tygodniowa</span>
      <span className="tabular-nums text-gold">
        {next ? `${progress}/${next.rounds} rund · +${next.gold} złota` : "Ukończona"}
      </span>
    </>
  );
}

const stops = EXPEDITION_MILESTONES.map(goal => ({
  ...goal,
  zone: ZONES.find(zone => zone.landmark === goal.postcard)!,
  scene: szczecinScenes[goal.postcard],
}));

type Postcard = (typeof stops)[number];

function PostcardPreview({ original, album }: { original: Postcard; album: Postcard[] }) {
  const [selected, setSelected] = useState(original.postcard);
  const index = Math.max(0, album.findIndex(card => card.postcard === selected));
  const current = album[index] ?? original;
  const canBrowse = album.length > 1;
  const move = (offset: number) => {
    setSelected(album[(index + offset + album.length) % album.length].postcard);
  };

  return (
    <PanoramaPreview
      title={current.zone.name}
      src={current.scene.large}
      alt={current.scene.description}
      caption={current.zone.place}
      closeLabel="Wróć do albumu"
      fullscreen
      onOpenChange={(open) => { if (open) setSelected(original.postcard); }}
      onKeyDown={(event) => {
        if (!canBrowse) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      footer={canBrowse && (
        <nav className="postcard-navigation" aria-label="Przeglądanie albumu">
          <button type="button" onClick={() => move(-1)} aria-label="Poprzednia pocztówka">
            <ChevronLeft size={22} aria-hidden />
          </button>
          <span role="status" className="tabular-nums">
            <span className="sr-only">{current.zone.name} · </span>
            {index + 1} / {album.length}
          </span>
          <button type="button" onClick={() => move(1)} aria-label="Następna pocztówka">
            <ChevronRight size={22} aria-hidden />
          </button>
        </nav>
      )}
    >
      <button type="button" className="postcard-preview" aria-label={`Powiększ pocztówkę: ${original.zone.name}`}>
        <img src={original.scene.thumb} width={320} height={213} alt="" loading="lazy" />
        <span className="postcard-preview-icon"><Expand size={16} aria-hidden /></span>
      </button>
    </PanoramaPreview>
  );
}

export function WeeklyExpedition({ expedition, roundsWon, postcards }: Props & { postcards: readonly ExpeditionPostcard[] }) {
  const progress = roundsWon - expedition.startRounds;
  const album = stops.filter(goal => postcards.includes(goal.postcard));

  return (
    <Card className="space-y-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-display text-lg">🧭 Szczeciński szlak</h3>
        <span className="text-sm text-muted-foreground">Album · {postcards.length}/{stops.length} pocztówek</span>
      </header>
      <p className="text-sm text-muted-foreground">
        Wygrywaj rundy w dowolnej strefie, także offline. Złoto odnawia się co poniedziałek, a pocztówki zostają w albumie.
      </p>
      <ol className="expedition-stops">
        {stops.map((goal) => {
          const current = Math.min(progress, goal.rounds);
          const complete = current === goal.rounds;
          const collected = postcards.includes(goal.postcard);

          return (
            <li
              key={goal.rounds}
              className="expedition-stop"
            >
              {collected ? (
                <PostcardPreview original={goal} album={album} />
              ) : <img src={goal.scene.thumb} width={320} height={213} alt="" loading="lazy" />}
              <div>
                <h4 className="font-semibold">{goal.zone.name}</h4>
                <p className="text-xs text-muted-foreground">{collected ? "Pocztówka w albumie" : "Pocztówka do zdobycia"}</p>
                <p className="flex flex-wrap gap-x-2 text-xs tabular-nums">
                  <span>{current}/{goal.rounds} rund</span>
                  <span className={complete ? "text-muted-foreground" : "text-gold"}>
                    {complete ? `Zdobyto ${goal.gold} złota` : `+${goal.gold} złota`}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
