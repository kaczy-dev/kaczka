import { ZONES, type Zone } from "./data";

type Landmark = NonNullable<Zone["landmark"]>;

interface CityTrail {
  id: string;
  title: string;
  landmarks: readonly Landmark[];
  finale: string;
  keepsake: string;
}

export const cityTrails: readonly CityTrail[] = [
  {
    id: "niebuszewo",
    title: "Tajemnica spod Łuczniczej 43",
    landmarks: ["dworzec-niebuszewo", "lucznicza", "park-kasprowicza"],
    keepsake: "Pocztówka z Niebuszewa",
    finale: "W kopercie spod mostku był bilet z Orzeszkowej i dopisek „Do zobaczenia na meczu!”. Spod czterdziestki trójki ponoć już słychać doping.",
  },
  {
    id: "odra",
    title: "Światła nad Odrą",
    landmarks: ["waly-chrobrego", "lasztownia", "zamek"],
    keepsake: "Nocna pocztówka znad Odry",
    finale: "Gdy zamkowy zegar wybił pełną godzinę, żurawie rozbłysły jeden po drugim. Z Wałów wyglądało to tak, jakby całe nabrzeże odpowiedziało na bicie zegara.",
  },
  {
    id: "lasy",
    title: "Dwa leśne tropy",
    landmarks: ["quistorp", "szmaragdowe"],
    keepsake: "Leśny szkic z piórem",
    finale: "Na odwrocie szkicu wieży ktoś namalował Jezioro Szmaragdowe. W rogu kartki zostawił turkusowe pióro zamiast podpisu.",
  },
  {
    id: "staszica-lucznicza",
    title: "Od straganu do Klatki 43",
    landmarks: ["manhattan", "pub-klatka-43"],
    keepsake: "Pamiątka ze Staszica i Łuczniczej",
    finale: "Żeton z targu dokładnie pasuje do okręgu na podkładce. Kaczy przewodnik obstawia, że tak właśnie wyglądała pierwsza legitymacja stałego bywalca.",
  },
];

export function cityTrailProgress(trail: CityTrail, collected: readonly Landmark[]) {
  const missing = trail.landmarks.filter(landmark => !collected.includes(landmark));
  const next = missing[0];
  return {
    collected: trail.landmarks.length - missing.length,
    complete: missing.length === 0,
    next: next ? ZONES.find(zone => zone.landmark === next) : undefined,
  };
}

export function cityTrailFor(landmark: Landmark) {
  return cityTrails.find(trail => trail.landmarks.includes(landmark));
}
