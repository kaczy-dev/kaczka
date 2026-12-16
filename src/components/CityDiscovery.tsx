import { Compass } from "lucide-react";
import { useState } from "react";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { szczecinScenes } from "@/components/SzczecinScene";
import type { Zone } from "@/game/data";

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
} satisfies Record<Landmark, readonly [string, string, string]>;

export function CityDiscovery({ landmark }: { landmark: Landmark }) {
  const [collected, setCollected] = useState(false);
  const [action, title, story] = discoveries[landmark];
  const storageKey = `kaczygang.city-discovery.${landmark}`;

  function collect() {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // The discovery still works for the current visit when storage is disabled.
    }
    setCollected(true);
  }

  return (
    <Dialog onOpenChange={open => {
      if (!open) return;
      try {
        if (localStorage.getItem(storageKey) === "1") setCollected(true);
      } catch {
        // Storage can be disabled by the browser.
      }
    }}>
      <DialogTrigger asChild>
        <button type="button" className="city-discovery-button" aria-label="Rozejrzyj się" title="Rozejrzyj się">
          <Compass size={21} aria-hidden />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl">
        <DialogTitle className="pr-7">{title}</DialogTitle>
        <DialogDescription>Odkrywka Szczecina</DialogDescription>
        <img src={szczecinScenes[landmark].medium} alt={szczecinScenes[landmark].description}
          width={960} height={640} className="aspect-video w-full rounded-lg object-cover" />
        {collected ? (
          <p role="status" className="text-sm leading-relaxed">{story}</p>
        ) : (
          <Button type="button" onClick={collect}>{action} · odkryj</Button>
        )}
        {landmark === "dworzec-niebuszewo" && collected && (
          <details className="rounded-lg border border-border p-3 text-sm">
            <summary className="cursor-pointer">Kierunek stadion Pogoni</summary>
            <p className="mt-2">Na stadionie im. Floriana Krygiera nad trybunami królują granat i bordo. Kibic z Niebuszewa spakował już szalik.</p>
          </details>
        )}
        <DialogClose asChild><Button type="button" variant="outline">Wróć do walki</Button></DialogClose>
      </DialogContent>
    </Dialog>
  );
}
