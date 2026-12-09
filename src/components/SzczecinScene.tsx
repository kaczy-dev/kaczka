import { Expand, MapPin } from "lucide-react";
import { PanoramaPreview } from "@/components/PanoramaPreview";
import waterfrontThumb from "@/assets/waly-chrobrego-320.webp";
import waterfrontSmall from "@/assets/waly-chrobrego-640.webp";
import waterfrontMedium from "@/assets/waly-chrobrego-960.webp";
import waterfrontLarge from "@/assets/waly-chrobrego-1280.webp";
import parkThumb from "@/assets/kasprowicza-320.webp";
import parkSmall from "@/assets/kasprowicza-640.webp";
import parkMedium from "@/assets/kasprowicza-960.webp";
import parkLarge from "@/assets/kasprowicza-1280.webp";
import streetThumb from "@/assets/lucznicza-320.webp";
import streetSmall from "@/assets/lucznicza-640.webp";
import streetMedium from "@/assets/lucznicza-960.webp";
import streetLarge from "@/assets/lucznicza-1280.webp";
import stationThumb from "@/assets/dworzec-niebuszewo-320.webp";
import stationSmall from "@/assets/dworzec-niebuszewo-640.webp";
import stationMedium from "@/assets/dworzec-niebuszewo-960.webp";
import stationLarge from "@/assets/dworzec-niebuszewo-1280.webp";
import docksThumb from "@/assets/lasztownia-320.webp";
import docksSmall from "@/assets/lasztownia-640.webp";
import docksMedium from "@/assets/lasztownia-960.webp";
import docksLarge from "@/assets/lasztownia-1280.webp";
import castleThumb from "@/assets/zamek-320.webp";
import castleSmall from "@/assets/zamek-640.webp";
import castleMedium from "@/assets/zamek-960.webp";
import castleLarge from "@/assets/zamek-1280.webp";
import emeraldThumb from "@/assets/szmaragdowe-320.webp";
import emeraldSmall from "@/assets/szmaragdowe-640.webp";
import emeraldMedium from "@/assets/szmaragdowe-960.webp";
import emeraldLarge from "@/assets/szmaragdowe-1280.webp";
import towerThumb from "@/assets/quistorp-320.webp";
import towerSmall from "@/assets/quistorp-640.webp";
import towerMedium from "@/assets/quistorp-960.webp";
import towerLarge from "@/assets/quistorp-1280.webp";
import type { Zone } from "@/game/data";
import "./szczecin-scene.css";

type Landmark = NonNullable<Zone["landmark"]>;

export const szczecinScenes = {
  "waly-chrobrego": { thumb: waterfrontThumb, small: waterfrontSmall, medium: waterfrontMedium, large: waterfrontLarge, effect: "odra-reflections", description: "Tarasy i pawilony Wałów Chrobrego widziane znad Odry." },
  "park-kasprowicza": { thumb: parkThumb, small: parkSmall, medium: parkMedium, large: parkLarge, effect: "park-mist", description: "Zielony mostek nad Rusałką wśród drzew Parku Kasprowicza." },
  lucznicza: { thumb: streetThumb, small: streetSmall, medium: streetMedium, large: streetLarge, effect: "street-ripples", description: "Bloki z balkonami, żywopłoty i chodnik przy ulicy Łuczniczej." },
  "dworzec-niebuszewo": { thumb: stationThumb, small: stationSmall, medium: stationMedium, large: stationLarge, effect: "station-leaf", description: "Ceglany dworzec za łukiem torów tramwajowych przy Orzeszkowej." },
  lasztownia: { thumb: docksThumb, small: docksSmall, medium: docksMedium, large: docksLarge, effect: "crane-glow", description: "Trzy oświetlone żurawie portowe na nabrzeżu Łasztowni." },
  zamek: { thumb: castleThumb, small: castleSmall, medium: castleMedium, large: castleLarge, effect: "courtyard-rays", description: "Jasne skrzydła zamku i Wieża Zegarowa nad brukowanym dziedzińcem." },
  szmaragdowe: { thumb: emeraldThumb, small: emeraldSmall, medium: emeraldMedium, large: emeraldLarge, effect: "emerald-reflections", description: "Szmaragdowa tafla jeziora między zalesionymi zboczami Puszczy Bukowej." },
  quistorp: { thumb: towerThumb, small: towerSmall, medium: towerMedium, large: towerLarge, effect: "quistorp-rays", description: "Kamienne arkady i ceglane ruiny wieży w jesiennym Lesie Arkońskim." },
} satisfies Record<Landmark, { thumb: string; small: string; medium: string; large: string; effect: string; description: string }>;

interface SceneProps {
  zone: Zone;
  isBoss: boolean;
}

export function SzczecinScene({ zone, isBoss }: SceneProps) {
  if (!zone.landmark) return null;
  const scene = szczecinScenes[zone.landmark];
  const backgroundSources = `${scene.small} 640w, ${scene.medium} 960w`;
  return (
    <>
      <div className="szczecin-scene" data-landmark={zone.landmark} aria-hidden="true">
        <picture>
          <source media="(max-width: 479px)" srcSet={backgroundSources} sizes="100vw" />
          <img src={scene.small} srcSet={`${backgroundSources}, ${scene.large} 1280w`} sizes="(max-width: 672px) 100vw, 672px" alt="" width={1280} height={853} />
        </picture>
        <span className={scene.effect} />
        {isBoss && <span key={zone.landmark} className="boss-scene-entry" />}
      </div>
      <PanoramaPreview title={zone.name} src={scene.large} alt={scene.description} caption={zone.place} closeLabel="Wróć do gry">
          <button type="button" className="map-sheet" aria-label={`Powiększ panoramę: ${zone.name}`}>
            <img
              className="map-thumbnail"
              src={scene.small}
              srcSet={`${scene.thumb} 320w, ${scene.small} 640w`}
              sizes="(max-width: 639px) 104px, (max-height: 480px) 104px, 410px"
              alt=""
              width={640}
              height={427}
            />
            <span className="map-caption">
              <span className="map-city"><MapPin size={14} aria-hidden /> Szczecin</span>
              <strong>{zone.name}</strong>
              <span className="map-place">{zone.place}</span>
              <span className="map-expand"><Expand size={17} aria-hidden /><span className="map-expand-label">Powiększ</span></span>
            </span>
          </button>
      </PanoramaPreview>
    </>
  );
}
