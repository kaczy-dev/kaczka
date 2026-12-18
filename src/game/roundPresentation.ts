import type { Zone } from "./data";

type Landmark = NonNullable<Zone["landmark"]>;

const localLines: Record<Landmark, { nearBoss: string; victory: string }> = {
  "waly-chrobrego": { nearBoss: "Alarm nad Odrą", victory: "Strażnik oddał nabrzeże. Kaczki przejęły wartę." },
  "park-kasprowicza": { nearBoss: "Mostek skrzypi", victory: "Mostek wolny. Rusałka prosi o kwakanie ciszej." },
  lucznicza: { nearBoss: "Poruszenie pod 43", victory: "Pod 43 znów spokój. Sąsiad wystawił 5/5 za występ." },
  "dworzec-niebuszewo": { nearBoss: "Zawiadowca w drodze", victory: "Komunikat z peronu. Boss odjechał bez łupu." },
  lasztownia: { nearBoss: "Żurawie się budzą", victory: "Dźwigozaury podniosły biały sztandar. Miały czym." },
  zamek: { nearBoss: "Gryf zszedł z wieży", victory: "Gryf złożył skargę. Twierdzi, że kaczek było za dużo." },
  szmaragdowe: { nearBoss: "Coś pluska w toni", victory: "Czarnodzioby bierze przerwę. Jezioro znów tylko bulgocze." },
  quistorp: { nearBoss: "Korona się trzęsie", victory: "Król Kaczor abdykował. Koronę odniosła kaczka." },
  manhattan: { nearBoss: "Król Straganów wychodzi z pawilonu", victory: "Król Straganów oddał wagę. Rachunek za kapustę nadal się zgadza." },
  "pub-klatka-43": { nearBoss: "Bramkarz odkłada klucze", victory: "Bramkarz zszedł z parkietu. Następną rundę stawia kasa." },
};

export const ROUND_MARKS = [25, 50, 75] as const;

export function roundPhase(percent: number, isBoss: boolean, landmark?: Landmark) {
  if (isBoss) return "Czas na pojedynek";
  if (percent >= 75) return landmark ? localLines[landmark].nearBoss : "Boss jest blisko";
  if (percent >= 50) return "Półmetek";
  if (percent >= 25) return "Kaczy patrol";
  return "Rozgrzewka";
}

export function roundVictoryLine(landmark?: Landmark) {
  return landmark ? localLines[landmark].victory : "Boss poszedł po instrukcję obsługi kaczki.";
}
