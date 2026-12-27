import { ArrowRight, BookOpen, LockKeyhole, Map, MapPin, Star } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { memo, useEffect, useRef, useState } from "react";
import { CityAlbum } from "@/components/CityAlbum";
import { szczecinScenes } from "@/components/SzczecinScene";
import { HuntRewards } from "@/components/HuntRewards";
import { StadiumPanorama } from "@/components/StadiumPanorama";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ZONES, ZONES_BY_LEVEL, zoneTier } from "@/game/data";
import { nextPassportZone, PASSPORT_ZONES } from "@/game/cityPassport";
import { cityDiscoveryTotal, cityPostcards, useCityDiscoveries } from "@/game/cityDiscoveries";
import { huntRouteCount, huntRouteGoal, readDailyCityHunt } from "@/game/cityHunt";
import type { GameState } from "@/game/useGameState";

const cityPoints = [
  { title: "Stadion im. Floriana Krygiera", text: "Dom Pogoni Szczecin. Włącz doping, żeby rozświetlić stadion i zobaczyć szaliki na trybunach.", stadium: true },
  { title: "Jasne Błonia", text: "Spacer między platanami prowadzi w stronę Parku Kasprowicza i Rusałki." },
  { title: "Filharmonia Szczecińska", text: "Jasną bryłę przy Małopolskiej rozpoznasz po stromych dachach. Punkt na trasie z Zamku w stronę Wałów Chrobrego." },
  { title: "Brama Portowa", text: "Barokowa brama zachowana z dawnych fortyfikacji Szczecina." },
  { title: "Morskie Centrum Nauki", text: "Na Łasztowni budynek przypomina statek, a w środku mieści się planetarium." },
  { title: "Rynek Sienny", text: "Kolorowe kamienice i dawny plac targowy obok Ratusza Staromiejskiego." },
] as const;

const atlasTrails = [
  { id: "odra", name: "Odra i port", landmarks: ["waly-chrobrego", "lasztownia", "zamek"], walk: "lasztownia", walkLabel: "Spacer po Łasztowni" },
  { id: "niebuszewo", name: "Niebuszewo i okolice", landmarks: ["dworzec-niebuszewo", "lucznicza", "manhattan", "pub-klatka-43"], walk: "lucznicza", walkLabel: "Spacer po Łuczniczej" },
  { id: "nature", name: "Zielony Szczecin", landmarks: ["park-kasprowicza", "quistorp", "szmaragdowe"] },
] as const;

function googleMapsLink(place: string) {
  const query = encodeURIComponent(`${place}, Szczecin`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function LuczniczaMapLinks() {
  return (
    <details className="rounded-md bg-muted/50 px-3 text-sm">
      <summary className="min-h-11 cursor-pointer py-3">Mapa ulicy Łuczniczej</summary>
      <div className="grid gap-1 pb-3">
        <DialogClose asChild>
          <Link className="flex min-h-[44px] items-center gap-2 font-semibold underline underline-offset-4"
            to="/training" search={{ walk: "lucznicza" }}>
            <MapPin size={16} aria-hidden /> Zagraj w spacer po Łuczniczej
          </Link>
        </DialogClose>
        <a className="flex min-h-[44px] items-center gap-2 underline underline-offset-4"
          href={googleMapsLink("ulica Łucznicza")} target="_blank" rel="noreferrer">
          <Map size={16} aria-hidden /> Cała ulica w Google Maps
        </a>
        <ul className="grid grid-cols-3 gap-1" aria-label="Adresy przy Łuczniczej">
          {[43, 41, 39].map(number => (
            <li key={number}>
              <a className="flex min-h-[44px] items-center justify-center rounded-md border border-border px-1"
                href={googleMapsLink(`Łucznicza ${number}`)} target="_blank" rel="noreferrer"
                aria-label={`Łucznicza ${number} w Google Maps`}>{number}</a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function normalizeAtlasSearch(text: string) {
  return text.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/\p{M}/gu, "");
}

const favoritesKey = "kaczygang.atlas-favorites.v1";
const atlasViewKey = "kaczygang.atlas-view.v1";
const zoneFilters = [
  { id: "all", label: "Wszystkie" },
  { id: "available", label: "Dostępne" },
  { id: "undiscovered", label: "Do odkrycia" },
  { id: "favorites", label: "Ulubione" },
] as const;

function readAtlasFavorites(): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(favoritesKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter(id => ZONES.some(zone => zone.id === id)) : [];
  } catch {
    return [];
  }
}

export const ZoneAtlas = memo(function ZoneAtlas({
  currentZoneId,
  unlockedZone,
  cityStamps,
  onSelect,
}: {
  currentZoneId: number;
  unlockedZone: number;
  cityStamps: GameState["cityStamps"];
  onSelect: (zoneId: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const [query, setQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [trailId, setTrailId] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [hunt, setHunt] = useState<ReturnType<typeof readDailyCityHunt>>();
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const discoveries = useCityDiscoveries();
  const search = normalizeAtlasSearch(query.trim());
  const trail = atlasTrails.find(candidate => candidate.id === trailId);
  const visibleZones = ZONES_BY_LEVEL.filter(zone => {
    if (trail && !trail.landmarks.some(landmark => landmark === zone.landmark)) return false;
    if (zoneFilter === "available" && zoneTier(zone) > unlockedZone) return false;
    if (zoneFilter === "favorites" && !favorites.includes(zone.id)) return false;
    if (zoneFilter === "undiscovered" && (!zone.landmark || discoveries.includes(zone.landmark))) return false;
    return normalizeAtlasSearch(`${zone.name} ${zone.place ?? ""}`).includes(search);
  }).sort((a, b) => Number(b.id === currentZoneId) - Number(a.id === currentZoneId));
  const currentRowRef = useRef<HTMLLIElement>(null);
  const currentLandmark = ZONES[currentZoneId].landmark;
  const next = currentLandmark && cityStamps.includes(currentLandmark) ? nextPassportZone(cityStamps) : undefined;
  const suggestedZone = next && zoneTier(next) <= unlockedZone ? next : undefined;
  const huntZone = hunt && ZONES.find(zone => zone.landmark === hunt.target.item.place);
  const huntDone = hunt && hunt.progress.lastDay === hunt.target.day;

  function rememberView(filter: string, route: string) {
    setZoneFilter(filter);
    setTrailId(route);
    list?.scrollTo({ top: 0 });
    try {
      sessionStorage.setItem(atlasViewKey, JSON.stringify({ filter, route }));
    } catch {
      // The selected options still apply while Atlas is mounted.
    }
  }

  function toggleFavorite(zoneId: number) {
    const next = favorites.includes(zoneId) ? favorites.filter(id => id !== zoneId) : [...favorites, zoneId];
    setFavorites(next);
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next));
    } catch {
      // The current list remains usable when storage is blocked.
    }
  }

  useEffect(() => {
    if (!list) return;
    let frame = 0;
    let settleTimer = 0;
    let settleUntil = 0;
    const centerRow = () => {
      const focused = document.activeElement;
      const row = focused instanceof HTMLElement && list.contains(focused)
        ? focused.closest<HTMLElement>(".atlas-row")
        : currentRowRef.current;
      const target = row ?? currentRowRef.current;
      if (!target) return;
      const maxScroll = list.scrollHeight - list.clientHeight;
      const top = Math.max(0, Math.min(maxScroll, target.offsetTop - (list.clientHeight - target.offsetHeight) / 2));
      if (Math.abs(list.scrollTop - top) > 1) list.scrollTo({ top, behavior: "instant" });
    };
    const queueCenter = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(centerRow);
    };
    const cancelSettle = () => {
      settleUntil = 0;
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
    // WebKit can restore a different scroll position after the viewport resize event.
    const keepCenteredDuringResize = () => {
      if (performance.now() < settleUntil) queueCenter();
    };
    const scheduleCenter = () => {
      cancelSettle();
      settleUntil = performance.now() + 700;
      queueCenter();
      settleTimer = window.setTimeout(centerRow, 180);
    };
    const observer = new ResizeObserver(scheduleCenter);
    observer.observe(list);
    window.addEventListener("resize", scheduleCenter);
    window.visualViewport?.addEventListener("resize", scheduleCenter);
    list.addEventListener("pointerdown", cancelSettle);
    list.addEventListener("keydown", cancelSettle);
    list.addEventListener("wheel", cancelSettle, { passive: true });
    list.addEventListener("scroll", keepCenteredDuringResize, { passive: true });
    scheduleCenter();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", scheduleCenter);
      window.visualViewport?.removeEventListener("resize", scheduleCenter);
      list.removeEventListener("pointerdown", cancelSettle);
      list.removeEventListener("keydown", cancelSettle);
      list.removeEventListener("wheel", cancelSettle);
      list.removeEventListener("scroll", keepCenteredDuringResize);
      cancelSettle();
    };
  }, [list]);

  return (
    <Dialog open={open} onOpenChange={value => {
      if (value) {
        setShowAlbum(false);
        setHunt(readDailyCityHunt(unlockedZone));
        setFavorites(readAtlasFavorites());
        try {
          const saved = JSON.parse(sessionStorage.getItem(atlasViewKey) ?? "null");
          if (zoneFilters.some(filter => filter.id === saved?.filter)) setZoneFilter(saved.filter);
          if (saved?.route === "" || atlasTrails.some(route => route.id === saved?.route)) setTrailId(saved.route);
        } catch {
          // Keep the in-memory options when storage is unavailable.
        }
      }
      setOpen(value);
    }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label={`Atlas stref · ${ZONES[currentZoneId].name}`} className="zone-atlas-trigger min-h-11 max-w-full gap-2 px-2">
          <Map size={19} aria-hidden />
          <span>{ZONES[currentZoneId].name}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl grid-rows-[auto_minmax(0,1fr)] rounded-xl p-3 sm:p-5 [&>button]:right-1 [&>button]:top-1 [&>button]:grid [&>button]:size-[44px] [&>button]:place-items-center"
        onOpenAutoFocus={event => {
          const row = currentRowRef.current;
          if (!row) return;
          event.preventDefault();
          row.focus({ preventScroll: true });
        }}
      >
        <header>
          <div className="pr-10">
            <DialogTitle className="font-display text-xl">{showAlbum ? "Album szczecińskiego szlaku" : "Atlas stref"}</DialogTitle>
            <DialogDescription>
              {showAlbum ? "Karty odkryte na planszach Szczecina." : (
                <>Pieczątki {cityStamps.length}/{PASSPORT_ZONES.length} · Odkrywki {discoveries.length}/{cityDiscoveryTotal}
                  {discoveries.length === cityDiscoveryTotal && " · Szlak ukończony"}</>
              )}
            </DialogDescription>
          </div>
          <Button type="button" variant="outline" className="mt-2 min-h-11"
            onClick={() => setShowAlbum(value => !value)}>
            {showAlbum ? <Map size={17} aria-hidden /> : <BookOpen size={17} aria-hidden />}
            {showAlbum ? "Wróć do atlasu" : "Otwórz album"}
          </Button>
          {!showAlbum && hunt && huntZone && (
            <section aria-label="Dzisiejszy trop" className="mt-2 space-y-1 rounded-md border border-border bg-background/70 p-2 text-sm">
              <p className="font-semibold">Dzisiejszy trop · {huntZone.name}</p>
              <p className="text-muted-foreground">{huntDone ? "Fant zdobyty. Następny trop jutro." : hunt.target.item.clue}</p>
              <p>Szlak Tropiciela · {Math.min(huntRouteCount(hunt.progress, hunt.target.day), huntRouteGoal)}/{huntRouteGoal}</p>
              {!huntDone && huntZone.id !== currentZoneId && zoneTier(huntZone) <= unlockedZone && (
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="min-h-11" onClick={() => onSelect(huntZone.id)}>
                    Idź za tropem <ArrowRight size={16} aria-hidden />
                  </Button>
                </DialogClose>
              )}
              {!huntDone && huntZone.id === currentZoneId && <p className="text-muted-foreground">Na planszy wybierz „Rozejrzyj się”.</p>}
            </section>
          )}
          {!showAlbum && suggestedZone && (
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="mt-2 h-auto min-h-11 w-full justify-between whitespace-normal border-primary/60 bg-primary/10 text-left"
                onClick={() => onSelect(suggestedZone.id)}
              >
                <span>
                  <span className="block text-xs text-primary">Następna pieczątka</span>
                  <span className="block">{suggestedZone.name}</span>
                </span>
                <ArrowRight size={16} aria-hidden />
              </Button>
            </DialogClose>
          )}
          {!showAlbum && (
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input type="search" aria-label="Szukaj strefy" placeholder="Nazwa, dzielnica lub adres"
                value={query} onChange={event => setQuery(event.target.value)}
                className="min-h-[44px] min-w-0 rounded-md border border-border bg-background px-2 text-base" />
              <select aria-label="Filtr stref" value={zoneFilter} onChange={event => rememberView(event.target.value, trailId)}
                className="min-h-[44px] max-w-[8rem] rounded-md border border-border bg-background px-1 text-sm">
                {zoneFilters.map(filter => <option key={filter.id} value={filter.id}>{filter.label}</option>)}
              </select>
              <select aria-label="Szlak Szczecina" value={trailId} onChange={event => rememberView(zoneFilter, event.target.value)}
                className="col-span-2 min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm">
                <option value="">Wszystkie szlaki</option>
                {atlasTrails.map(route => <option key={route.id} value={route.id}>{route.name}</option>)}
              </select>
            </div>
          )}
        </header>
        {showAlbum ? (
          <CityAlbum currentZoneId={currentZoneId} unlockedZone={unlockedZone} onTravel={zoneId => {
            if (zoneId !== currentZoneId) onSelect(zoneId);
            setOpen(false);
          }}>
            {hunt && <HuntRewards stamps={hunt.progress.stamps} found={hunt.progress.found.length} />}
          </CityAlbum>
        ) : (
        <ul ref={setList} aria-label="Strefy Szczecina" tabIndex={0} className="atlas-zone-list relative grid min-h-0 gap-2 overflow-y-auto overscroll-contain p-1 sm:grid-cols-2">
          {visibleZones.length === 0 && <li className="p-3 text-sm text-muted-foreground sm:col-span-2" role="status">Brak pasujących stref.</li>}
          {visibleZones.map(zone => {
            const current = zone.id === currentZoneId;
            const locked = zoneTier(zone) > unlockedZone;
            const stamped = zone.landmark && cityStamps.includes(zone.landmark);
            const postcard = zone.landmark && discoveries.includes(zone.landmark) ? cityPostcards[zone.landmark] : null;
            const scene = zone.landmark ? szczecinScenes[zone.landmark] : null;
            const favorite = favorites.includes(zone.id);

            return (
              <li
                key={zone.id}
                ref={current ? currentRowRef : undefined}
                tabIndex={current ? -1 : undefined}
                className="atlas-row min-w-0"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-1">
                <DialogClose asChild>
                  <button
                    type="button"
                    className="atlas-zone"
                    disabled={locked || current}
                    aria-current={current ? "location" : undefined}
                    onClick={() => onSelect(zone.id)}
                  >
                    {scene ? <img src={scene.thumb} alt="" width={320} height={213} loading="lazy" /> : (
                      <span className="atlas-placeholder" aria-hidden><MapPin size={20} /></span>
                    )}
                    <span className="atlas-zone-copy">
                      <strong>{zone.name}</strong>
                      <span className={current ? "atlas-current-label" : undefined}>{current ? "Aktualna strefa" : locked ? `Od poziomu ${zone.unlockLevel}` : "Przejdź do strefy"}</span>
                      {zone.landmark && zone.passport !== false && (stamped || !locked) && (
                        <span className={stamped ? "atlas-stamped" : undefined}>{stamped ? "✓ Pieczątka zdobyta" : "Pieczątka do zdobycia"}</span>
                      )}
                      {postcard && <span className="atlas-stamped">✓ Karta: {postcard.name}</span>}
                    </span>
                    {locked && <LockKeyhole className="atlas-lock" size={15} aria-label="Zablokowana" />}
                  </button>
                </DialogClose>
                  <Button type="button" size="icon" variant="ghost" className="size-[44px] text-amber-300"
                    aria-label={`Ulubiona strefa · ${zone.name}`} aria-pressed={favorite}
                    onClick={() => toggleFavorite(zone.id)}>
                    <Star size={18} fill={favorite ? "currentColor" : "none"} aria-hidden />
                  </Button>
                </div>
                {zone.landmark === "lucznicza" ? <LuczniczaMapLinks /> : zone.place && (
                  <details className="rounded-md bg-muted/50 px-3 text-sm">
                    <summary className="min-h-11 cursor-pointer py-3" aria-label={`Szczegóły · ${zone.name}`}>
                      Szczegóły strefy
                    </summary>
                    <p className="pb-3">{zone.place}</p>
                  </details>
                )}
              </li>
            );
          })}
          {trail && "walk" in trail && (
            <li className="sm:col-span-2">
              <DialogClose asChild>
                <Link to="/training" search={{ walk: trail.walk }} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold">
                  <MapPin size={16} aria-hidden /> {trail.walkLabel}
                </Link>
              </DialogClose>
            </li>
          )}
          <li className="sm:col-span-2">
            <DialogClose asChild>
              <Link to="/training" className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border px-3 text-sm font-semibold">
                Trening bossów <ArrowRight size={16} aria-hidden />
              </Link>
            </DialogClose>
          </li>
          <li className="min-w-0 space-y-2 rounded-lg border border-border p-3 sm:col-span-2">
            <h2 className="font-display text-sm">Poza areną</h2>
            {cityPoints.map(point => (
              <details key={point.title} className="rounded-md bg-muted/50 px-3 text-sm">
                <summary className="min-h-11 cursor-pointer py-3">{point.title}</summary>
                <p className="pb-3 text-muted-foreground">{point.text}</p>
                <a className="flex min-h-[44px] items-center gap-2 underline underline-offset-4"
                  href={googleMapsLink(point.title)} target="_blank" rel="noreferrer">
                  <MapPin size={16} aria-hidden /> Otwórz w Google Maps
                </a>
                {"stadium" in point && (
                  <div className="space-y-3 pb-3">
                    <StadiumPanorama />
                    <DialogClose asChild>
                      <Link to="/ranked" className="inline-flex min-h-11 items-center gap-2 font-semibold text-foreground underline underline-offset-4">
                        Wejdź na Arenę rankingową <ArrowRight size={16} aria-hidden />
                      </Link>
                    </DialogClose>
                  </div>
                )}
              </details>
            ))}
          </li>
        </ul>
        )}
      </DialogContent>
    </Dialog>
  );
});
