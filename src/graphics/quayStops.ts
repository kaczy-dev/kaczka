// The route is a condensed interpretation of Nabrzeże Starówka.
// Reference: https://visitszczecin.eu/pl/rekreacja/372-lasztownia-i-dzwigozaury
export const quayStops = [
  {
    x: -4.5,
    name: "Stara Rzeźnia",
    detail: "Ceglana hala dawnego kompleksu portowego. Dziś mieści centrum kultury.",
    object: "Obejrzyj ceglaną halę",
    finding: "Spójrz na dach i rząd okien Starej Rzeźni. Z tej strony widać kształt dawnej hali.",
  },
  {
    x: 0,
    name: "Nabrzeże Starówka",
    detail: "Odra rozdziela Łasztownię i Stare Miasto. W grze tędy dojdziesz pod żurawie.",
    object: "Obejrzyj poler cumowniczy",
    finding: "Do tego żeliwnego słupka załoga może przywiązać linę, żeby łódź nie odpłynęła od brzegu.",
  },
  {
    x: 4.5,
    name: "Dźwigozaury",
    detail: "Trzy portowe żurawie po zmroku rozświetlają nabrzeże. Jeden z nich właśnie cię zauważył.",
    object: "Sprawdź hak żurawia",
    finding: "Hak opuszcza się nad nabrzeżem. W pojedynku wypatruj go, zanim naciśniesz Unik.",
  },
] as const;

export const firstQuayStop = 1;
export const bossQuayStop = quayStops.length - 1;
