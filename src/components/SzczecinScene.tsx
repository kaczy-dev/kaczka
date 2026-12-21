import { Details } from "@/graphics/Details";
import { useGraphics } from "@/graphics/Graphics";
import { lightAt } from "@/graphics/scenes";
import { memo, useEffect, useRef, useState } from "react";
import { shouldReduceMotion } from "@/lib/reducedMotion";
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
import marketThumb from "@/assets/manhattan-320.webp";
import marketSmall from "@/assets/manhattan-640.webp";
import marketMedium from "@/assets/manhattan-960.webp";
import marketLarge from "@/assets/manhattan-1280.webp";
import pubThumb from "@/assets/pub-klatka-43-320.webp";
import pubSmall from "@/assets/pub-klatka-43-640.webp";
import pubMedium from "@/assets/pub-klatka-43-960.webp";
import pubLarge from "@/assets/pub-klatka-43-1280.webp";
import type { Zone } from "@/game/data";
import "./szczecin-scene.css";
import "./mobile-combat.css";
import "./desktop-combat.css";
import "./combat-stage.css";
import "./city-scene-motion.css";
import { CityGuest } from "./CityGuest";
import { LocalSceneDetail } from "./LocalSceneDetail";

type Landmark = NonNullable<Zone["landmark"]>;

export const szczecinScenes = {
  "waly-chrobrego": { thumb: waterfrontThumb, small: waterfrontSmall, medium: waterfrontMedium, large: waterfrontLarge, effect: "odra-reflections", description: "Tarasy i pawilony Wałów Chrobrego widziane znad Odry." },
  "park-kasprowicza": { thumb: parkThumb, small: parkSmall, medium: parkMedium, large: parkLarge, effect: null, description: "Zielony mostek nad Rusałką wśród drzew Parku Kasprowicza." },
  lucznicza: { thumb: streetThumb, small: streetSmall, medium: streetMedium, large: streetLarge, effect: "street-ripples", description: "Bloki z balkonami, żywopłoty i chodnik przy ulicy Łuczniczej." },
  "dworzec-niebuszewo": { thumb: stationThumb, small: stationSmall, medium: stationMedium, large: stationLarge, effect: "station-leaf", description: "Ceglany dworzec za łukiem torów tramwajowych przy Orzeszkowej." },
  lasztownia: { thumb: docksThumb, small: docksSmall, medium: docksMedium, large: docksLarge, effect: null, description: "Trzy oświetlone żurawie portowe na nabrzeżu Łasztowni." },
  zamek: { thumb: castleThumb, small: castleSmall, medium: castleMedium, large: castleLarge, effect: null, description: "Jasne skrzydła zamku i Wieża Zegarowa nad brukowanym dziedzińcem." },
  szmaragdowe: { thumb: emeraldThumb, small: emeraldSmall, medium: emeraldMedium, large: emeraldLarge, effect: "emerald-reflections", description: "Szmaragdowa tafla jeziora między zalesionymi zboczami Puszczy Bukowej." },
  quistorp: { thumb: towerThumb, small: towerSmall, medium: towerMedium, large: towerLarge, effect: null, description: "Kamienne arkady i ceglane ruiny wieży w jesiennym Lesie Arkońskim." },
  manhattan: { thumb: marketThumb, small: marketSmall, medium: marketMedium, large: marketLarge, effect: "market-canopy-light", description: "Aleja targowiska Manhattan między pawilonami i skrzynkami warzyw." },
  "pub-klatka-43": { thumb: pubThumb, small: pubSmall, medium: pubMedium, large: pubLarge, effect: null, description: "Autorskie wnętrze Pubu Klatka 43 z drewnianym barem i ciepłym neonem." },
} satisfies Record<Landmark, { thumb: string; small: string; medium: string; large: string; effect: string | null; description: string }>;

interface SceneProps {
  zone: Zone;
  isBoss: boolean;
  supporterWave?: boolean;
  roundsWon?: number;
}

const sceneWeather: Partial<Record<Landmark, "mist" | "rain">> = {
  szmaragdowe: "mist",
  quistorp: "mist",
  lucznicza: "rain",
  "dworzec-niebuszewo": "rain",
  lasztownia: "rain",
};

const szczecinHour = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  hour: "2-digit",
  hourCycle: "h23",
});

function readSceneLight() {
  const hour = Number(szczecinHour.format(Date.now()));
  return lightAt(hour);
}

function Panorama({ landmark, pending, onReady }: {
  landmark: Landmark;
  pending: boolean;
  onReady: (landmark: Landmark) => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [fallback, setFallback] = useState(false);
  const scene = szczecinScenes[landmark];
  const compactSources = `${scene.thumb} 320w, ${scene.small} 640w, ${scene.medium} 960w`;
  useEffect(() => {
    const element = image.current;
    if (!pending || !element) return;
    let cancelled = false;
    let fade: Animation | undefined;
    async function reveal(img: HTMLImageElement) {
      try {
        await img.decode();
      } catch {
        if (!cancelled && !fallback) setFallback(true);
        return;
      }
      if (cancelled) return;
      if (!shouldReduceMotion()) {
        fade = img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: "both" });
        await fade.finished.catch(() => {});
      }
      if (!cancelled) onReady(landmark);
    }
    void reveal(element);
    return () => {
      cancelled = true;
      fade?.cancel();
    };
  }, [pending, landmark, onReady, fallback]);
  return (
    <picture style={pending ? { position: "absolute", inset: 0 } : undefined}>
      {!fallback && <source media="(max-width: 420px)" srcSet={compactSources} sizes="100vw" />}
      <img ref={image} fetchPriority="high" style={{ opacity: pending ? 0 : 1 }}
        src={scene.small}
        srcSet={fallback ? undefined : `${compactSources}, ${scene.large} 1280w`}
        onError={() => setFallback(true)}
        sizes="(max-width: 672px) 100vw, 672px"
        alt="" width={1280} height={853}
      />
    </picture>
  );
}

export const SzczecinBackdrop = memo(function SzczecinBackdrop({ zone, isBoss, supporterWave, roundsWon }: SceneProps) {
  const sceneRef = useGraphics();
  const [shown, setShown] = useState(zone.landmark);
  const [light, setLight] = useState(readSceneLight);
  const [departure, setDeparture] = useState(false);
  const priorRound = useRef({ landmark: zone.landmark, roundsWon });
  useEffect(() => {
    const previous = priorRound.current;
    priorRound.current = { landmark: zone.landmark, roundsWon };
    const departing = zone.landmark === "dworzec-niebuszewo" && previous.landmark === zone.landmark &&
      roundsWon !== undefined && previous.roundsWon !== undefined && roundsWon > previous.roundsWon;
    setDeparture(departing);
    if (!departing) return;
    const timer = window.setTimeout(() => setDeparture(false), 4800);
    return () => window.clearTimeout(timer);
  }, [roundsWon, zone.landmark]);
  useEffect(() => {
    const refresh = () => setLight(readSceneLight());
    const timerId = window.setInterval(refresh, 60_000);
    const updateVisibility = () => {
      sceneRef.current?.toggleAttribute("data-document-hidden", document.hidden);
      if (!document.hidden) refresh();
    };
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      window.clearInterval(timerId);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [sceneRef]);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || typeof IntersectionObserver === "undefined") return;
    const visibility = new IntersectionObserver(([entry]) => {
      scene.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    visibility.observe(scene);
    return () => visibility.disconnect();
  }, [sceneRef, zone.landmark]);
  if (!zone.landmark) return null;
  const layers = shown && shown !== zone.landmark ? [shown, zone.landmark] : [zone.landmark];
  const sceneEffect = shown && szczecinScenes[shown].effect;
  return (
    <div ref={sceneRef} className="szczecin-scene" data-landmark={zone.landmark} data-panorama={shown} data-light={light}
      data-boss-scene={isBoss || undefined} aria-hidden="true">
      {layers.map(landmark => (
        <Panorama key={landmark} landmark={landmark} pending={landmark !== shown} onReady={setShown} />
      ))}
      {sceneEffect && <span className={sceneEffect} />}
      {shown === zone.landmark && (shown === "lucznicza" || shown === "dworzec-niebuszewo" ||
        shown === "manhattan" || shown === "pub-klatka-43") && (
        <div className="city-guest-layer">
          {(shown === "lucznicza" || shown === "dworzec-niebuszewo") && <CityGuest place={shown} />}
          <LocalSceneDetail place={shown} departing={departure} />
        </div>
      )}
      {shown === zone.landmark && (shown === "dworzec-niebuszewo" || shown === "waly-chrobrego") && (
        <div className="city-scene-motion">
          {shown === "dworzec-niebuszewo" ? (
            <>
              <span className="scene-tram" data-departure={departure || undefined} />
              {departure && <span className="station-departure-board" />}
              {supporterWave && !isBoss && <span className="station-supporter-scarf" />}
            </>
          ) : <span className="scene-ship" />}
        </div>
      )}
      {shown === zone.landmark && <Details id={shown} />}
      {shown === zone.landmark && supporterWave && !isBoss && (
        <span className="city-supporter-lights" />
      )}
      {sceneWeather[zone.landmark] && (
        <span className="city-weather" data-weather={sceneWeather[zone.landmark]} />
      )}
      <span className="city-stage-vignette" />
      {isBoss && shown === zone.landmark && <span key={zone.landmark} className="boss-scene-entry" />}
    </div>
  );
});
