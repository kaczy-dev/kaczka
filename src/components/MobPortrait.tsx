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
import type { Zone } from "@/game/data";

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

export function MobPortrait({ zone, boss, emoji }: { zone: Zone; boss: boolean; emoji: string }) {
  const src = boss && zone.landmark && portraits[zone.landmark];
  return src ? <img className="boss-portrait" src={src} width={120} height={120} alt="" /> : <>{emoji}</>;
}
