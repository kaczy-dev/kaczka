import { playTramBell } from "@/game/audio";
import duck from "@/assets/mob-chick.webp";
import { emitVisual, sceneForArenaControl } from "@/graphics/Graphics";
import { Bookmark, Check, Compass, MapPin, Utensils } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { szczecinScenes } from "@/components/SzczecinScene";
import { CraneLights } from "@/components/CraneLights";
import { CityGags } from "@/components/CityGags";
import { CityGuest } from "@/components/CityGuest";
import { LocalSceneDetail } from "@/components/LocalSceneDetail";
import { HuntRewards } from "@/components/HuntRewards";
import { cityFinds, collectCityFind, huntRouteCount, huntRouteGoal, readDailyCityHunt } from "@/game/cityHunt";
import { PubGuests } from "@/components/PubGuests";
import { ZONES, type Zone } from "@/game/data";
import { cityDiscoveryTotal, cityPostcards, collectCityDiscovery, useHiddenDucks, findHiddenDuck, useCityDiscoveries } from "@/game/cityDiscoveries";
import { cityTrailFor, cityTrailProgress } from "@/game/cityTrails";
import "./discovery-reactions.css";

type Landmark = NonNullable<Zone["landmark"]>;

const discoveries = {
  "dworzec-niebuszewo": ["Tablica przystankowa", "Śladami tramwaju", "Z Niebuszewa rusz na Łuczniczą albo nad Rusałkę. Przed dworcem tramwaje wpisują się w łuki torów przy Orzeszkowej."],
  lucznicza: ["Domofon", "Łucznicza 43", "Domofon trzeszczy. Sąsiad spod czterdziestki trójki mówi, że kopertę zostawił nad Rusałką. Po drugiej stronie słychać ciche kwa."],
  "park-kasprowicza": ["Tafla Rusałki", "Ślad spod mostku", "Na wodzie rozchodzą się kręgi. Pod mostkiem przepływa kaczka, a tuż za nią dryfuje koperta z Łuczniczej."],
  "waly-chrobrego": ["Luneta", "Widok przez Odrę", "Z tarasów przyjrzyj się drugiemu brzegowi. Nad nabrzeżem widać sylwetki żurawi Łasztowni."],
  szmaragdowe: ["Trzciny", "Brzeg Jeziora Szmaragdowego", "Tu, gdzie dziś odbijają się drzewa Puszczy Bukowej, działało wyrobisko kredy. W trzcinach tkwi pióro koloru tafli."],
  quistorp: ["Fragment muru", "Wieża w Lesie Arkońskim", "Wśród drzew zostały fragmenty wieży widokowej. Za odłamkiem cegły ktoś schował szkic dawnej budowli."],
  lasztownia: ["Iluminacja", "Światła Dźwigozaurów", "Na Starówce zapalają się po kolei trzy żurawie. Ich barwy drżą w wodzie razem z odbiciem szczecińskiego nabrzeża."],
  zamek: ["Zegar", "Zegar na dziedzińcu", "Na zamkowym zegarze szukaj twarzy i lwów. Kaczy przewodnik twierdzi, że jeden z lwów właśnie mrugnął."],
  manhattan: ["Skrzynka przy straganie", "Poranek na Manhattanie", "Pod skrzynką leży mosiężny żeton sprzedawcy. Na odwrocie ktoś wydrapał numer 43."],
  "pub-klatka-43": ["Neon nad barem", "Klatka 43 po zmroku", "Neon mruga dwa razy. Pod nim leży podkładka, na której ktoś naszkicował stoisko z Manhattanu."],
} satisfies Record<Landmark, readonly [string, string, string]>;

const panoramaReactions = {
  "dworzec-niebuszewo": "scene-tram",
  "waly-chrobrego": "scene-ship",
  lasztownia: null,
  "park-kasprowicza": "discovery-rusalka",
  lucznicza: "discovery-intercom",
  szmaragdowe: "discovery-reeds",
  quistorp: "discovery-stone",
  zamek: "discovery-clock",
  manhattan: "discovery-token",
  "pub-klatka-43": "discovery-neon",
} satisfies Record<Landmark, string | null>;

export function CityDiscovery({ landmark, unlockedZone }: { landmark: Landmark; unlockedZone: number }) {
  const ducks = useHiddenDucks();
  const found = ducks.includes(landmark);
  const collectedLandmarks = useCityDiscoveries();
  const collected = collectedLandmarks.includes(landmark);
  const [action, title, story] = discoveries[landmark];
  const [open, setOpen] = useState(false);
  const [activation, setActivation] = useState(0);
  const [departure, setDeparture] = useState(false);
  const [barOrders, setBarOrders] = useState(0);
  const [hunt, setHunt] = useState<ReturnType<typeof readDailyCityHunt>>();
  const [searching, setSearching] = useState(false);
  const discoveryTrigger = useRef<HTMLButtonElement>(null);
  const waterTrigger = useRef<HTMLButtonElement>(null);
  const openedFromWater = useRef(false);
  const huntSpot = useRef<HTMLButtonElement>(null);
  const huntStatus = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (searching) huntSpot.current?.focus();
  }, [searching]);
  useEffect(() => {
    if (landmark !== "dworzec-niebuszewo" || activation === 0) return;
    const timer = window.setTimeout(() => setDeparture(false), 4800);
    return () => window.clearTimeout(timer);
  }, [activation, landmark]);
  const postcard = cityPostcards[landmark];
  const routeCount = hunt ? huntRouteCount(hunt.progress, hunt.target.day) : 0;
  const panoramaReaction = panoramaReactions[landmark];
  const scene = szczecinScenes[landmark];
  const trail = cityTrailFor(landmark);
  const progress = trail ? cityTrailProgress(trail, collectedLandmarks) : null;

  function discover(trigger: HTMLButtonElement | null) {
    if (landmark === "dworzec-niebuszewo") {
      playTramBell();
      setDeparture(true);
    }
    emitVisual("discover", sceneForArenaControl(trigger));
    if (!collected) collectCityDiscovery(landmark);
    setActivation(value => value + 1);
  }

  return (
    <Dialog open={open} onOpenChange={value => {
      setOpen(value);
      if (value) {
        setHunt(readDailyCityHunt(unlockedZone));
      }
      if (!value) {
        setActivation(0);
        setDeparture(false);
        setBarOrders(0);
        setSearching(false);
      }
    }}>
      <DialogTrigger asChild>
        <button type="button" ref={discoveryTrigger} className="city-discovery-button" aria-label="Rozejrzyj się" title="Rozejrzyj się">
          <Compass size={21} aria-hidden />
        </button>
      </DialogTrigger>
      {landmark === "park-kasprowicza" && (
        <button ref={waterTrigger} type="button" className="city-discovery-button rusalka-water-trigger"
          aria-label="Dotknij tafli Rusałki" aria-haspopup="dialog" onClick={event => {
            openedFromWater.current = true;
            setHunt(readDailyCityHunt(unlockedZone));
            discover(event.currentTarget);
            setOpen(true);
          }}>
          <span aria-hidden="true">≈</span>
        </button>
      )}
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl"
        onCloseAutoFocus={event => {
          if (!openedFromWater.current) return;
          openedFromWater.current = false;
          event.preventDefault();
          waterTrigger.current?.focus({ preventScroll: true });
        }}>
        <DialogTitle className="pr-7">{title}</DialogTitle>
        <DialogDescription>Wybierz znacznik na ilustracji, aby odkryć kartę miejsca.</DialogDescription>
        <div className="city-discovery-photo" data-place={landmark} data-departure={departure || undefined}>
          <img src={scene.small} srcSet={`${scene.thumb} 320w, ${scene.small} 640w, ${scene.medium} 960w`}
            sizes="(max-width: 448px) calc(100vw - 72px), 400px" alt={scene.description}
            width={960} height={640} decoding="async" className="block aspect-[3/2] w-full object-cover" />
          {(landmark === "lucznicza" || landmark === "dworzec-niebuszewo") && (
            <CityGuest key={landmark === "dworzec-niebuszewo" ? activation : landmark} place={landmark} />
          )}
          <LocalSceneDetail place={landmark} departing={departure} />
          {searching && hunt && hunt.target.item.place === landmark && hunt.progress.lastDay !== hunt.target.day && (
            <button ref={huntSpot} type="button" className="city-hunt-spot"
              aria-label="Sprawdź drobny błysk"
              style={{ left: `${hunt.target.item.x}%`, top: `${hunt.target.item.y}%` }}
              onClick={() => {
                const current = readDailyCityHunt(unlockedZone);
                const fresh = current.target.day === hunt.target.day && current.target.index === hunt.target.index;
                setHunt(fresh ? { ...current, progress: collectCityFind(current.target) } : current);
                setSearching(false);
                huntStatus.current?.focus();
              }}><span aria-hidden="true">✦</span></button>
          )}
          {landmark === "pub-klatka-43" && (
            <>
              <PubGuests />
              <div key={barOrders} data-bar-order={barOrders > 0 || undefined}>
                <CityGuest place={landmark} />
              </div>
              <button type="button" className="city-discovery-button pub-counter-trigger"
                aria-label="Zamów precla przy barze" onClick={() => setBarOrders(count => count + 1)}>
                <Utensils size={18} aria-hidden />
              </button>
            </>
          )}
          {activation > 0 && (landmark !== "dworzec-niebuszewo" || departure) && (
            <div
              key={activation}
              className="discovery-scene-motion"
              style={{ "--discovery-x": `${postcard.x}%`, "--discovery-y": `${postcard.y}%` } as CSSProperties}
              aria-hidden="true"
            >
              {landmark === "lasztownia" ? <CraneLights discovery /> : (
                <span className={panoramaReaction ?? undefined}>
                  {landmark === "park-kasprowicza" && <span />}
                  {landmark === "park-kasprowicza" && <i className="rusalka-letter" />}
                </span>
              )}
              {landmark === "dworzec-niebuszewo" && <span className="station-departure-board" />}
              {landmark === "szmaragdowe" && <span className="discovery-emerald-feather" />}
              {landmark === "quistorp" && <span className="discovery-quistorp-sketch" />}
              {landmark === "pub-klatka-43" && <span className="discovery-pub-coaster" />}
            </div>
          )}
          {collected && (
            <button type="button" className="secret-duck" disabled={found}
              style={{ left: postcard.x > 50 ? "18%" : "77%", top: postcard.y > 60 ? "31%" : "72%" }}
              aria-label={found ? "Kaczka znaleziona" : "Znajdź ukrytą kaczkę"}
              onClick={() => { findHiddenDuck(landmark); emitVisual("discover", sceneForArenaControl(discoveryTrigger.current)); }}>
              <img src={duck} alt="" width={24} height={24} />
            </button>
          )}
          <div className="city-discovery-point" style={{ left: `${postcard.x}%`, top: `${postcard.y}%` }}>
            {activation > 0 && <span key={activation} className="city-discovery-effect" data-effect={postcard.effect} aria-hidden />}
            <button type="button" className="city-discovery-button" title={action}
              aria-label={collected ? `${action} · odkryte` : `${action} · odkryj`}
              onClick={() => discover(discoveryTrigger.current)}>
              {collected ? <Check size={20} aria-hidden /> : <MapPin size={20} aria-hidden />}
            </button>
          </div>
        </div>
        <div role="status">
          {departure && <p className="text-sm font-semibold text-amber-200">Tramwaj odjeżdża z Niebuszewa.</p>}
          {barOrders > 0 && <p key={barOrders} className="text-sm font-semibold text-amber-200">Barman podaje precla.</p>}
          {collected && <div className="space-y-2 text-sm leading-relaxed">
            <p className="text-amber-200">{found ? "Kaczka w albumie · "+ducks.length+"/"+cityDiscoveryTotal : "Na zdjęciu ukryła się kaczka. Znajdź ją!"}</p>
            <p>{story}</p>
            <div className="discovery-postcard rounded-lg border border-[#578e88] bg-[#143331] p-3 text-white">
              <p className="flex items-center gap-2 font-semibold"><Bookmark size={16} aria-hidden />{postcard.name}</p>
              <p>{collectedLandmarks.length === cityDiscoveryTotal
                ? "Szczeciński szlak ukończony"
                : `Odkrywki ${collectedLandmarks.length}/${cityDiscoveryTotal}`}</p>
            </div>
          </div>}
        </div>
        {collected && trail && progress && (
          <section aria-label={trail.title} className="space-y-1 rounded-lg border border-border p-3 text-sm">
            <h2 className="font-semibold">{trail.title} · {progress.collected}/{trail.landmarks.length}</h2>
            <p className="text-muted-foreground">{progress.complete ? `W albumie czeka: ${trail.keepsake}.`
              : `Kolejny trop: ${progress.next?.name}.`}</p>
          </section>
        )}
        {(landmark === "dworzec-niebuszewo" || landmark === "lucznicza") && collected && (
          <details className="rounded-lg border border-[#754968] bg-[#1a1b37] p-3 text-sm text-[#fff1f7]">
            <summary className="cursor-pointer font-semibold">Kierunek stadion Pogoni</summary>
            <div className="mt-2 flex items-center gap-3">
              <span className="supporter-scarf" aria-hidden="true" />
              <p>{landmark === "dworzec-niebuszewo"
                ? "Kibic z Niebuszewa ma bilet i granatowo-bordowy szalik. Tramwaj dopiero rusza, a on już ćwiczy doping."
                : "Sąsiad spod 43 wywiesił szalik. Mówi, że nawet domofon na Łuczniczej zna drogę na stadion."}</p>
            </div>
          </details>
        )}
        {landmark === "dworzec-niebuszewo" && collected && (
          <details className="rounded-lg border border-border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">Ostatni kurs z Orzeszkowej</summary>
            <p className="mt-2">Motorniczy zgłasza gotowość. Gołąb z pętli siada na tablicy i dopytuje, czy okruszki przechodzą jako bagaż podręczny.</p>
          </details>
        )}
        {landmark === "pub-klatka-43" && collected && (
          <details className="rounded-lg border border-border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">Podsłuchaj stałych bywalców</summary>
            <p className="mt-2"><strong>Pan Zbyszek:</strong> „Rezerwowałem stolik na cztery osoby. Trzy nie przyszły, ale paszteciki się stawiły.”</p>
            <p className="mt-2"><strong>Para z Manhattanu:</strong> „Mieliśmy wpaść na chwilę. Teraz barman trzyma nam miesięczny.”</p>
          </details>
        )}
        {collected && (
          <CityGags key={landmark} place={landmark} />
        )}
        {hunt && (
          <section aria-label="Szczecińskie fanty" className="space-y-2 rounded-lg border border-border p-3 text-sm">
            <p className="font-semibold">Szczecińskie fanty · {hunt.progress.found.length}/{cityFinds.length}</p>
            <div ref={huntStatus} role="status" tabIndex={-1}>
              {hunt.progress.lastDay === hunt.target.day
                ? <p>{hunt.progress.lastIndex !== undefined && cityFinds[hunt.progress.lastIndex]
                    ? `Zdobyto ${cityFinds[hunt.progress.lastIndex].name}.` : "Dzisiejszy fant zdobyty."} Następny fant pojawi się jutro.</p>
                : hunt.target.item.place !== landmark
                  ? <p>Dzisiejszy trop znajdziesz na mapie „{ZONES.find(zone => zone.landmark === hunt.target.item.place)?.name}”.</p>
                  : <p>{hunt.target.item.clue}</p>}
            </div>
            {hunt.target.item.place === landmark && hunt.progress.lastDay !== hunt.target.day && (
              <button type="button" className="min-h-11 rounded-md border border-border px-3 font-semibold" aria-expanded={searching} onClick={() => {
                if (!searching) {
                  setHunt(readDailyCityHunt(unlockedZone));
                }
                setSearching(value => !value);
              }}>{searching ? "Zakończ poszukiwanie" : "Szukaj na zdjęciu"}</button>
            )}
            <p className="rounded-md border border-border p-2">
              <strong>Szlak Tropiciela · {Math.min(routeCount, huntRouteGoal)}/{huntRouteGoal}</strong>
              <span className="block text-muted-foreground">Zbierz fant na trzech różnych mapach w tym tygodniu.</span>
              {routeCount >= huntRouteGoal && <span className="block">Pieczątka Tropiciela zdobyta!</span>}
              {hunt.progress.stamps > 0 && <span className="block">Pieczątki Tropiciela · {hunt.progress.stamps}</span>}
            </p>
            <details>
              <summary className="min-h-11 cursor-pointer py-3">Moja kolekcja</summary>
              <ul className="list-inside list-disc space-y-1">
                {cityFinds.map((item, id) => (
                  <li key={item.name}>
                    {hunt.progress.found.includes(id) ? item.name : `Nieodkryty fant · ${ZONES.find(zone => zone.landmark === item.place)?.name}`}
                  </li>
                ))}
              </ul>
            </details>
            <HuntRewards stamps={hunt.progress.stamps} found={hunt.progress.found.length} />
          </section>
        )}
        <DialogClose asChild><Button type="button" variant="outline">Wróć do walki</Button></DialogClose>
      </DialogContent>
    </Dialog>
  );
}
