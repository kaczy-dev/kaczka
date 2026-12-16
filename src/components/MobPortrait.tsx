import { useState } from "react";
import stationmaster from "@/assets/boss-zawiadowca.webp";
import crane from "@/assets/boss-dzwigozaur.webp";
import griffin from "@/assets/boss-gryf.webp";
import waterfrontGuard from "@/assets/boss-straznik.webp";
import parkKeeper from "@/assets/boss-opiekun.webp";
import archer from "@/assets/boss-lucznik.webp";
import emeraldKnight from "@/assets/boss-czarnodzioby.webp";
import duckKing from "@/assets/boss-krol-kaczor.webp";
import marketKing from "@/assets/boss-krol-straganow.webp";
import pubBouncer from "@/assets/boss-bramkarz.webp";
import chick from "@/assets/mob-chick.webp";
import mallard from "@/assets/mob-mallard.webp";
import pigeon from "@/assets/mob-pigeon.webp";
import gull from "@/assets/mob-gull.webp";
import guard from "@/assets/mob-guard.webp";
import streetArcher from "@/assets/mob-archer.webp";
import cloak from "@/assets/mob-cloak.webp";
import type { Mob, MobArt, Zone } from "@/game/data";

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

const mobPortraits: Record<MobArt, string> = { chick, mallard, pigeon, gull, guard, archer: streetArcher, cloak };

export function MobPortrait({ zone, boss, mob }: { zone: Zone; boss: boolean; mob: Mob }) {
  const [unavailable, setUnavailable] = useState<string>();
  const src = boss && zone.landmark ? portraits[zone.landmark] : mob.art && mobPortraits[mob.art];
  if (!src || src === unavailable) return <>{mob.emoji}</>;

  return (
    <img className={boss ? "boss-portrait" : "mob-portrait"} data-art={boss ? undefined : mob.art}
      src={src} width={120} height={120} alt="" onError={() => setUnavailable(src)} />
  );
}
