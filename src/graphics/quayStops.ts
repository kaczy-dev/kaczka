// The route is a condensed interpretation of Nabrzeże Starówka.
// Reference: https://visitszczecin.eu/pl/rekreacja/372-lasztownia-i-dzwigozaury
export const quayStops = [
  {
    x: -4.5,
    name: "Stara Rzeźnia",
    detail: "Ceglana hala dawnego kompleksu portowego. Dziś mieści centrum kultury.",
  },
  {
    x: 0,
    name: "Nabrzeże Starówka",
    detail: "Odra rozdziela Łasztownię i Stare Miasto. W grze tędy dojdziesz pod żurawie.",
  },
  {
    x: 4.5,
    name: "Dźwigozaury",
    detail: "Trzy portowe żurawie po zmroku rozświetlają nabrzeże. Jeden z nich właśnie cię zauważył.",
  },
] as const;

export const firstQuayStop = 1;
export const bossQuayStop = quayStops.length - 1;
