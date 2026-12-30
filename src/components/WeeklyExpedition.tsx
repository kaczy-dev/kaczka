import { ChevronLeft, ChevronRight, Expand, Images, MapPin, Trophy } from "lucide-react";
import { useState } from "react";
import { PanoramaPreview } from "@/components/PanoramaPreview";
import { Card } from "@/components/ui/card";
import { szczecinScenes } from "@/components/SzczecinScene";
import { ZONES } from "@/game/data";
import { EXPEDITION_MILESTONES, expeditionRewards, expeditionRoundsLabel, nextExpeditionMilestone, type ExpeditionPostcard, type ExpeditionState } from "@/game/expedition";

interface Props {
  expedition: ExpeditionState;
  roundsWon: number;
}

const stops = EXPEDITION_MILESTONES.map(goal => ({
  ...goal,
  zone: ZONES.find(zone => zone.landmark === goal.postcard)!,
  scene: szczecinScenes[goal.postcard],
}));

type Postcard = (typeof stops)[number];

function PostcardPreview({ original, album, openAlbum = false }: { original: Postcard; album: Postcard[]; openAlbum?: boolean }) {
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
      {openAlbum ? (
        <button type="button" className="expedition-open-album">
          <Images size={17} aria-hidden /> Otwórz album
        </button>
      ) : (
        <button type="button" className="postcard-preview" aria-label={`Powiększ pocztówkę: ${original.zone.name}`}>
          <img src={original.scene.thumb} width={320} height={213} alt="" loading="lazy" />
          <span className="postcard-preview-icon"><Expand size={16} aria-hidden /></span>
        </button>
      )}
    </PanoramaPreview>
  );
}

export function WeeklyExpedition({ expedition, roundsWon, postcards, passportLink }: Props & {
  postcards: readonly ExpeditionPostcard[];
  passportLink?: { id: string; destination: string; onOpen: () => void };
}) {
  const progress = roundsWon - expedition.startRounds;
  const album = stops.filter(goal => postcards.includes(goal.postcard));
  const next = nextExpeditionMilestone(expedition, roundsWon);
  const reset = new Date(`${expedition.week}T12:00:00`);
  reset.setDate(reset.getDate() + 7);
  const resetLabel = Number.isNaN(reset.getTime()) ? "w poniedziałek" : `w poniedziałek ${new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long" }).format(reset)}`;
  const latestPostcard = album.at(-1);

  return (
    <Card className="expedition-panel space-y-3 p-3 sm:p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-display text-lg">🧭 Szczeciński szlak</h3>
        <span className="text-sm text-muted-foreground">Album · {postcards.length}/{stops.length} pocztówek</span>
      </header>
      {next ? (
        <p className="text-sm text-muted-foreground">
          Wygrywaj rundy w dowolnej strefie, także offline. Nagrody wrócą {resetLabel}, a pocztówki zostają w albumie.
        </p>
      ) : (
        <section className="expedition-complete" aria-label="Ukończona wyprawa">
          <Trophy size={22} aria-hidden />
          <div className="min-w-0">
            <h4>Szlak ukończony</h4>
            <p>W tym tygodniu doliczono łącznie <strong>{expeditionRewards(progress)} złota</strong>.</p>
            <p>Kolejna wyprawa ruszy {resetLabel}. Pocztówki zostają w albumie.</p>
            {latestPostcard && <PostcardPreview original={latestPostcard} album={album} openAlbum />}
            {passportLink && (
              <button type="button" className="expedition-passport-link"
                aria-controls={passportLink.id} onClick={passportLink.onOpen}>
                <MapPin size={17} aria-hidden />
                <span><strong>Paszport Szczecina</strong><small>Następna pieczątka · {passportLink.destination}</small></span>
                <ChevronRight size={16} aria-hidden />
              </button>
            )}
          </div>
        </section>
      )}
      <ol className="expedition-stops">
        {stops.map((goal) => {
          const current = Math.min(progress, goal.rounds);
          const complete = current === goal.rounds;
          const collected = postcards.includes(goal.postcard);

          return (
            <li
              key={goal.rounds}
              className="expedition-stop"
              data-next={next?.goal.rounds === goal.rounds || undefined}
            >
              {collected ? (
                <PostcardPreview original={goal} album={album} />
              ) : <img src={goal.scene.thumb} width={320} height={213} alt="" loading="lazy" />}
              <div>
                <h4 className="font-semibold">{goal.zone.name}</h4>
                {next?.goal.rounds === goal.rounds && <p className="expedition-next-label">Następna nagroda · jeszcze {expeditionRoundsLabel(next.remaining)}</p>}
                <p className="text-xs text-muted-foreground">{collected ? "Pocztówka w albumie" : "Pocztówka do zdobycia"}</p>
                <p className="flex flex-wrap gap-x-2 text-xs tabular-nums">
                  <span>{current}/{goal.rounds} rund</span>
                  <span className={complete ? "text-muted-foreground" : "text-gold"}>
                    {complete ? `Doliczono ${goal.gold} złota` : `+${goal.gold} złota`}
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
