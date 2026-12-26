import mudArt from "@/assets/mob-mud.webp";
import knightArt from "@/assets/mob-knight.webp";
import darkArt from "@/assets/mob-dark.webp";
import royalArt from "@/assets/mob-royal.webp";
import mageArt from "@/assets/mob-mage.webp";
import ticketArt from "@/assets/mob-ticket.webp";
import dockerArt from "@/assets/mob-docker.webp";
import squireArt from "@/assets/mob-squire.webp";
import jesterArt from "@/assets/mob-jester.webp";
import marketArt from "@/assets/mob-market.webp";
import crateArt from "@/assets/mob-crate.webp";
import suitArt from "@/assets/mob-suit.webp";
import regularArt from "@/assets/mob-regular.webp";
import { useState } from "react";
import stationmaster from "@/assets/boss-zawiadowca.webp";
import crane from "@/assets/boss-dzwigozaur.webp";
import griffin from "@/assets/boss-gryf.webp";
import waterfrontGuard from "@/assets/boss-straznik.webp";
import parkKeeper from "@/assets/boss-rusalka-realistyczny.webp";
import archer from "@/assets/boss-lucznik.webp";
import emeraldKnight from "@/assets/boss-czarnodzioby.webp";
import duckKing from "@/assets/boss-krol-kaczor.webp";
import marketKing from "@/assets/boss-krol-straganow.webp";
import pubBouncer from "@/assets/boss-klatka-realistyczny.webp";
import chick from "@/assets/mob-chick.webp";
import mallard from "@/assets/mob-mallard.webp";
import pigeon from "@/assets/mob-pigeon.webp";
import gull from "@/assets/mob-gull.webp";
import guard from "@/assets/mob-guard.webp";
import streetArcher from "@/assets/mob-archer.webp";
import cloak from "@/assets/mob-cloak.webp";
import type { Mob, MobArt, Zone } from "@/game/data";

const variants: Record<NonNullable<Mob["variant"]>, string> = {
  mud: mudArt,
  knight: knightArt,
  dark: darkArt,
  royal: royalArt,
  mage: mageArt,
  ticket: ticketArt,
  "loop-pigeon": pigeon,
  docker: dockerArt,
  squire: squireArt,
  jester: jesterArt,
  market: marketArt,
  crate: crateArt,
  suit: suitArt,
  regular: regularArt,
};

const portraits: Record<NonNullable<Zone["landmark"]>, string> = {
  "waly-chrobrego": waterfrontGuard,
  "park-kasprowicza": parkKeeper,
  lucznicza: archer,
  "dworzec-niebuszewo": stationmaster,
  lasztownia: crane,
  zamek: griffin,
  szmaragdowe: emeraldKnight,
  quistorp: duckKing,
  manhattan: marketKing,
  "pub-klatka-43": pubBouncer,
};

const mobPortraits: Record<MobArt, string> = {
  chick,
  mallard,
  pigeon,
  gull,
  guard,
  archer: streetArcher,
  cloak,
};

export function MobPortrait({ zone, boss, mob, defeated = false }: { zone: Zone; boss: boolean; mob: Mob; defeated?: boolean }) {
  const [unavailable, setUnavailable] = useState<string>();
  const src =
    boss && zone.landmark
      ? portraits[zone.landmark]
      : mob.variant
        ? variants[mob.variant]
        : mob.art && mobPortraits[mob.art];
  if (!src || src === unavailable) return <>{mob.emoji}</>;

  const movement = defeated ? undefined : boss ? zone.landmark : mob.variant === "ticket"
    ? "ticket" : (!mob.variant || mob.variant === "loop-pigeon") ? mob.art : undefined;
  const animatePart = movement === "pigeon" || movement === "gull" ||
    movement === "park-kasprowicza" || movement === "pub-klatka-43";
  return (
    <span className="portrait-layers" data-motion-part={movement}>
    <img
      className={boss ? "boss-portrait" : "mob-portrait"}
      data-art={boss ? undefined : mob.art}
      src={src}
      width={120}
      height={120}
      alt=""
      onError={() => setUnavailable(src)}
    />
    {animatePart && <img className="portrait-moving-part" src={src} alt="" draggable={false} />}
    </span>
  );
}
