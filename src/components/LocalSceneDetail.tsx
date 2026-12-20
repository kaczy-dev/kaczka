import type { Landmark } from "@/graphics/scenes";

export function LocalSceneDetail({ place, departing = false }: { place: Landmark; departing?: boolean }) {
  if (place === "dworzec-niebuszewo") {
    return <span aria-hidden="true" className="station-platform-display" data-departing={departing || undefined}>
      {departing ? "ODJAZD" : "2 MIN"}
    </span>;
  }
  if (place === "manhattan") {
    return <span aria-hidden="true" className="market-chalkboard">POMIDORY</span>;
  }
  if (place === "pub-klatka-43") {
    return <span aria-hidden="true" className="pub-table-reservation">PASZTECIKI</span>;
  }
  return null;
}
