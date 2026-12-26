import { ZONES, zoneTier } from "./data";

export const cityFinds = [
  { place: "dworzec-niebuszewo", name: "Bilet dla gołębia", clue: "Sprawdź okolice tramwaju po lewej.", x: 17, y: 58 },
  { place: "lasztownia", name: "Złota zawleczka paprykarza", clue: "Szukaj u podstawy pierwszego żurawia.", x: 24, y: 74 },
  { place: "dworzec-niebuszewo", name: "Gwizdek po drugiej zmianie", clue: "Ktoś zostawił go koło wejścia na dworzec.", x: 53, y: 56 },
  { place: "lasztownia", name: "Frytka z rejsu widokowego", clue: "Mewa złożyła prowiant przy krawędzi nabrzeża.", x: 68, y: 83 },
  { place: "dworzec-niebuszewo", name: "Okruszek miesięczny", clue: "Gołąb zgubił go w pobliżu łuku torów.", x: 36, y: 82 },
  { place: "lasztownia", name: "Śrubka od gwarancji", clue: "Upadła między drugim a trzecim żurawiem.", x: 62, y: 62 },
  { place: "waly-chrobrego", name: "Lornetka mewy", clue: "Zajrzyj pod lewy pawilon, tuż nad wodą.", x: 21, y: 64 },
  { place: "park-kasprowicza", name: "Parasol dla kaczki", clue: "Utknął przy brzegu pod prawym końcem mostku.", x: 79, y: 68 },
  { place: "lucznicza", name: "Guzik z domofonu 43", clue: "Szukaj przy wejściu po lewej stronie ulicy.", x: 25, y: 66 },
  { place: "szmaragdowe", name: "Miarka głębokości do zupy", clue: "Ktoś odłożył ją na brzegu pod drzewem po lewej.", x: 18, y: 72 },
  { place: "quistorp", name: "Cegła z numerem widokowym", clue: "Sprawdź lewy skraj schodów pod arkadą.", x: 38, y: 68 },
  { place: "zamek", name: "Minuta z wieży zegarowej", clue: "Spadła pod krużgankiem po lewej.", x: 30, y: 82 },
  { place: "manhattan", name: "Paragon za pół ogórka", clue: "Wiatr zepchnął go pod stragany po lewej.", x: 25, y: 73 },
  { place: "pub-klatka-43", name: "Kapsel z rezerwacji", clue: "Został na stoliku przy lewym oknie.", x: 16, y: 63 },
  { place: "waly-chrobrego", name: "Bilet na rejs do drugiego śniadania", clue: "Pływa tuż pod murkiem po prawej.", x: 81, y: 72 },
  { place: "park-kasprowicza", name: "Koperta bez znaczka", clue: "Zaczepiła się o brzeg ścieżki po lewej.", x: 29, y: 78 },
  { place: "lucznicza", name: "Pilot do ławki", clue: "Poszukaj na mokrej jezdni obok zaparkowanych samochodów.", x: 61, y: 78 },
  { place: "szmaragdowe", name: "Bilet wstępu dla ważki", clue: "Szukaj na granicy tafli i roślin po prawej.", x: 72, y: 78 },
  { place: "quistorp", name: "Poziomica leśnego inspektora", clue: "Leży na ścieżce na prawo od ruin.", x: 84, y: 72 },
  { place: "zamek", name: "Klucz od królewskiego lunchu", clue: "Sprawdź bruk na prawo od wieży.", x: 83, y: 88 },
  { place: "manhattan", name: "Metka na worek złotych frytek", clue: "Zawisła przy skrzynkach w prawym dolnym rogu.", x: 89, y: 83 },
  { place: "pub-klatka-43", name: "Żeton za dogrywkę w paszteciki", clue: "Toczył się po deskach przy prawym końcu baru.", x: 85, y: 80 },
] as const;

const storageKey = "kaczygang.city-hunt.v1";
const pinKey = "kaczygang.city-hunt.target.v1";
export const huntRouteGoal = 3;

type HuntProgress = {
  found: number[];
  lastDay?: number;
  lastIndex?: number;
  week?: number;
  route: number[];
  stamps: number;
};

function isFindIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < cityFinds.length;
}

function monday(day: number) {
  return day - (((day + 3) % 7 + 7) % 7);
}

export function huntRouteCount(progress: HuntProgress, day: number) {
  if (progress.week !== monday(day)) return 0;
  return new Set(progress.route.map(id => cityFinds[id].place)).size;
}

export function dailyCityFind(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const index = ((day % cityFinds.length) + cityFinds.length) % cityFinds.length;
  return { day, index, item: cityFinds[index] };
}

export function readCityHunt(): HuntProgress {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    const found = Array.isArray(data?.found)
      ? [...new Set<number>(data.found.filter(isFindIndex))]
      : [];
    const lastDay = Number.isInteger(data?.lastDay) ? data.lastDay as number : undefined;
    // The first release rotated six entries and only stored the day.
    const lastIndex = found.includes(data?.lastIndex) ? data.lastIndex as number
      : lastDay !== undefined ? ((lastDay % 6) + 6) % 6 : undefined;
    const week = Number.isInteger(data?.week) ? data.week as number : lastDay === undefined ? undefined : monday(lastDay);
    const route = Array.isArray(data?.route) ? [...new Set<number>(data.route.filter(isFindIndex))]
      : lastIndex !== undefined && found.includes(lastIndex) ? [lastIndex] : [];
    const stamps = Number.isSafeInteger(data?.stamps) ? Math.max(0, data.stamps) : 0;
    return { found, lastDay, lastIndex, week, route, stamps };
  } catch {
    return { found: [], route: [], stamps: 0 };
  }
}

type FindTarget = Pick<ReturnType<typeof dailyCityFind>, "day" | "index">;

export function chooseCityFind(unlockedZone: number, date: Date, pin?: FindTarget) {
  const daily = dailyCityFind(date);
  const available = (index: number) => ZONES.some(zone =>
    zone.landmark === cityFinds[index].place && zoneTier(zone) <= unlockedZone);

  if (pin?.day === daily.day && isFindIndex(pin.index) && available(pin.index)) {
    return { day: daily.day, index: pin.index, item: cityFinds[pin.index] };
  }
  for (let offset = 0; offset < cityFinds.length; offset++) {
    const index = (daily.index + offset) % cityFinds.length;
    if (available(index)) return { day: daily.day, index, item: cityFinds[index] };
  }
  return daily;
}

export function readDailyCityHunt(unlockedZone: number, date = new Date()) {
  let pin: FindTarget | undefined;
  try { pin = JSON.parse(localStorage.getItem(pinKey) ?? "null") ?? undefined; } catch { /* Optional storage. */ }
  const progress = readCityHunt();
  const selected = chooseCityFind(unlockedZone, date, pin);
  const index = progress.lastDay === selected.day && isFindIndex(progress.lastIndex)
    ? progress.lastIndex : selected.index;
  const target = { day: selected.day, index, item: cityFinds[index] };
  if (pin?.day !== target.day || pin?.index !== target.index) {
    try { localStorage.setItem(pinKey, JSON.stringify({ day: target.day, index: target.index })); } catch { /* Optional storage. */ }
  }
  return { target, progress };
}

export function recordCityFind(current: HuntProgress, { day, index }: FindTarget): HuntProgress {
  if (!isFindIndex(index) || (current.lastDay !== undefined && day <= current.lastDay)) return current;
  const week = monday(day);
  const next = {
    found: [...new Set([...current.found, index])],
    lastDay: day,
    lastIndex: index,
    week,
    route: [...new Set([...(current.week === week ? current.route : []), index])],
    stamps: current.stamps,
  };
  if (huntRouteCount(current, day) < huntRouteGoal && huntRouteCount(next, day) >= huntRouteGoal) next.stamps++;
  return next;
}

export function collectCityFind(target: FindTarget) {
  const next = recordCityFind(readCityHunt(), target);
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional storage. */ }
  return next;
}
