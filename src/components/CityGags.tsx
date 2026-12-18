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
  ],
  lasztownia: [
    "Dźwigozaur podniósł puszkę paprykarza. Zgłosił rekord świata w podnoszeniu śniadania.",
    "Mewa z nabrzeża dostała zakaz parkowania. Odwołała się, bo formalnie stała w powietrzu.",
    "Żuraw przechylił hak i ogłosił, że to kalibracja. Doker: „A ten paprykarz na haku?”. Żuraw: „Materiał testowy”.",
    "Na drzwiach kabiny wisi kartka „Wracam za 5 minut”. Pod spodem dopisek: „Hak jest dłużej”.",
    "Mewa uruchomiła rejs widokowy. Za bilet bierze frytkę, a widok pokazuje z własnej perspektywy.",
    "Dźwigozaur zamówił kask w rozmiarze XXL. Przysłali mu kopułę. Mówi, że wreszcie ma miejsce na pomysły.",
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
