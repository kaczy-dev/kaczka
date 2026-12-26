import { useState } from "react";
import { Button } from "@/components/ui/button";

const gags = {
  "dworzec-niebuszewo": [
    "Tablica pokazuje „2 min”. Gołąb tłumaczy, że to dwa jego mrugnięcia. Gołąb nie mruga.",
    "Piórko znalazł bilet w czapce. Skasował go, żeby czapka mogła jechać dalej.",
    "Motorniczy zgłasza zgubione rzeczy: jeden parasol, dwa klucze i czyjąś motywację do poniedziałku.",
    "Kaczor pyta, czy ten tramwaj jedzie na stadion. Gołąb odpowiada: „Jak pan będzie dopingował, to nawet pod bramę”.",
    "Gołąb otworzył punkt przesiadkowy. Za jeden okruszek przesiada się z ławki na tablicę.",
    "Ostatni kurs z Orzeszkowej odwołany. Kierowca wyjaśnia, że tramwaj już podstawił się pod nazwą „pierwszy jutrzejszy”.",
    "Przy tablicy ktoś pyta o opóźnienie. Motorniczy pokazuje na gołębia: „Czekamy, aż skończy liczyć pasażerów”.",
  ],
  lasztownia: [
    "Dźwigozaur podniósł puszkę paprykarza. Zgłosił rekord świata w podnoszeniu śniadania.",
    "Mewa z nabrzeża dostała zakaz parkowania. Odwołała się, bo formalnie stała w powietrzu.",
    "Żuraw przechylił hak i ogłosił, że to kalibracja. Doker: „A ten paprykarz na haku?”. Żuraw: „Materiał testowy”.",
    "Na drzwiach kabiny wisi kartka „Wracam za 5 minut”. Pod spodem dopisek: „Hak jest dłużej”.",
    "Mewa uruchomiła rejs widokowy. Za bilet bierze frytkę, a widok pokazuje z własnej perspektywy.",
    "Dźwigozaur zamówił kask w rozmiarze XXL. Przysłali mu kopułę. Mówi, że wreszcie ma miejsce na pomysły.",
  ],
  "waly-chrobrego": [
    "Mewa zorganizowała rejs do drugiego śniadania. Kapitan prosi pasażerów, żeby przez całą drogę trzymali kanapki pod pokładem.",
    "Strażnik Nabrzeża kupił lornetkę na promocji. Teraz widzi powód, dla którego była przeceniona. Tylko z jednej strony.",
  ],
  "park-kasprowicza": [
    "Pod mostkiem odbył się konkurs ciszy. Kaczki wygrały przez kwa-kower.",
    "Opiekun Rusałki otworzył biuro rzeczy zgubionych. Na pytanie o parasol odpowiada, że dziś wszystkie są w delegacji nad wodą.",
  ],
  lucznicza: [
    "Domofon spod 43 sam zamówił pizzę. Adres znał, ale kierowcę trzymał na czekaniu, bo nie znał kodu do napiwku.",
    "Sąsiad znalazł pilot do ławki. Przycisk „następny” działa tylko wtedy, gdy ustąpi miejsca.",
  ],
  szmaragdowe: [
    "Ważka pobiera opłatę za przelot nad taflą. Sama jeździ na miesięcznym, bo ma cztery skrzydła w jednej taryfie.",
    "Rycerz zmierzył głębokość jeziora łyżką. W protokole zapisał „więcej niż zupa”.",
  ],
  quistorp: [
    "Leśny inspektor zostawił poziomicę. Według jego raportu drzewa stoją pionowo, a wieża chwilowo w trybie ruin.",
    "Król Kaczor próbował zarezerwować apartament z widokiem. Otrzymał kamień z opisem „reszta budynku w planach”.",
  ],
  zamek: [
    "Zegar spóźnił się o minutę. Gryf wykreślił ją z kalendarza i ogłosił, że opóźnienie oficjalnie nie nastąpiło.",
    "Królewski klucz pasuje tylko do lunchu. Błazen próbował otworzyć nim obiad i dostał zupę do protokołu.",
  ],
  manhattan: [
    "Sprzedawca wystawił paragon za pół ogórka. Drugą połówkę uznał za próbkę demonstracyjną.",
    "Gołąb negocjował rabat na okruszki. Dostał dwa w cenie trzech, ale tylko z własną reklamówką.",
    "Na tabliczce jest napis „Pomidory”. Gołąb czeka w kolejce z keczupem i pyta, czy można oddać towar po przetworzeniu.",
  ],
  "pub-klatka-43": [
    "Pan Zbyszek zarezerwował dogrywkę w paszteciki. Po trzech rundach barman ogłosił zwycięstwo musztardy.",
    "Para z Manhattanu poprosiła o stolik z widokiem. Dostała ten, z którego widać, kiedy barman zauważy pustą szklankę.",
    "Przy stoliku stoi rezerwacja dla pasztecików. Pan Zbyszek spytał, ile ich przyjdzie. Barman: „Zależy, ilu dotrwa do kuchni”.",
  ],
} as const;

export function CityGags({ place }: { place: keyof typeof gags }) {
  const [index, setIndex] = useState(-1);
  const lines = gags[place];
  return (
    <section aria-label="Miejscowe historie" className="space-y-2 rounded-lg border border-border p-3 text-sm">
      <Button type="button" variant="outline" className="min-h-11 w-full"
        onClick={() => setIndex(value => (value + 1) % lines.length)}>
        {index < 0 ? "Podsłuchaj na miejscu" : "Posłuchaj kolejnego numeru"}
      </Button>
      <div role="status">{index >= 0 && <p>{lines[index]}</p>}</div>
    </section>
  );
}
