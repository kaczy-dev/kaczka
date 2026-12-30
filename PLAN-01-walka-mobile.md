# Kaczy Gang — filmowa walka na telefonie

Gracz widzi swoją kaczkę, odczytuje zamiar bossa i odpowiada jednym ruchem. Pierwszą próbą będzie pojedynek z Mechanicznym Dźwigozaurem na Łasztowni. Potem przechodzimy do [rozwoju postaci](PLAN-02-postac-rpg.md).

## Stan przed restartem

W kampanii działają postać gracza, doskok, unik kierunkowy, premie kontry, znaczniki progów HP i pasek combo na przycisku. Projekt do importu do Figmy jest w [design/lasztownia.svg](design/lasztownia.svg). Test przeglądarkowy znajduje się w tools/campaign-combat.mjs.

Kamera zbliża panoramę po idealnym uniku i cofa po kontrze. Na niskiej jakości i przy ograniczonym ruchu pozostaje nieruchoma. Na Łuczniczej bohater stoi obok mieszkańca, nad Rusałką po przeciwnej stronie niż przycisk odkrycia. Pixi przelicza rozmiary i pozycje bazowe refleksów po zmianie panoramy lub rozmiaru.

Próba lokalna Edge 390 × 844 na Łasztowni, po 30 sekund i 59 ataków. Przed zmianą kamery i refleksów 1578 klatek, po zmianie 1639. P95 odstępu między klatkami 33,4 → 16,9 ms, od kliknięcia do aktualizacji DOM paska HP 68,2 → 60,3 ms. To jedna para prób bieżącej wersji deweloperskiej, bez porównania z 634e15b. Pozostają pomiary na telefonach, porównanie Pixi z Three.js i indywidualne reakcje otoczenia.

## Zakres

Ekran kampanii na Androidzie i iOS, sterowanie, mechanika, animacje i wydajność grafiki. Arena i trening pozostają poza przebudową.

## Wybrany model walki

**Hybryda filmowa.** Kaczka automatycznie doskakuje do przeciwnika. Gracz steruje atakiem, momentem i kierunkiem uniku, kontrą oraz umiejętnościami. Kamera podąża za akcją, a pola dotyku zostają na miejscu.

**Uniki zręcznościowe z premią.** Każdy unik wykonany na czas chroni i otwiera kontrę. Trafny kierunek wzmacnia kontrę. Błędna strona traci wyłącznie premię kierunkową. Idealny moment uruchamia efekt filmowy niezależnie od strony.

**Limit kontry ×1,70.** Trafny kierunek dodaje 0,10 do mnożnika jednej kontry. Premie za kierunek i idealny moment sumują się do ×1,70. Kolejny cios nie dziedziczy tej premii.

### Próba na Łasztowni

Stuknięcie w Unik daje podstawową ochronę. Krótkie przesunięcie z tego przycisku w stronę wskazaną przez cień i strzałkę daje premię. Krótki, niejednoznaczny ruch palca traktować jak zwykły unik. Oddzielić gest od obsługi Ataku, która dziś anuluje ruch powyżej 10 px. Sprawdzić, czy jeden gest nie uruchamia także kontry.

| Moment | Stuknięcie lub błędna strona | Trafna strona |
|---|---|---|
| Zwykły unik | ×1,35 | ×1,45 |
| Ostatnie 200 ms | ×1,60 i efekt filmowy | ×1,70 i efekt filmowy |

Porównać czas pokonania bossa z obecną wersją. Przy ograniczonym ruchu pokazać nieruchomy symbol idealnego uniku. Zachować pełne 2 s na kontrę.

## Proponowana kolejność

1. **Pomiar i projekt w Figmie.** Nagrać obecny pojedynek i zmierzyć czas klatek oraz opóźnienie dotyku. Przygotować warianty 320 × 680, 390 × 844 i poziomy. Pokazać zamach, unik, kontrę i zwycięstwo. Sprawdzić obsługę lewą ręką oraz marginesy systemowe.
2. **Kadr.** U góry cienki pasek życia z progami, nazwa bossa i pauza. Środek oddać sylwetkom i panoramie. Na dole stałe pola Uniku i Ataku, nad nimi Furia, Fala i Wir. Czas combo pokazać na obrzeżu Ataku. Podsumowanie łupu dopiero po walce.
3. **Próba haka.** Dźwig napina łańcuch, na bruku pojawia się cień z symbolem haka. Kaczka uskakuje, a Atak zmienia się w Kontrę. Idealna kontra odbija hak w stronę dźwigu i rozświetla odbicie w Odrze. Kamera wraca przed kolejnym sygnałem.
4. **Mechanika i dotyk.** Oprzeć animację o zegar z src/game/bossReaction.ts. Zachować na pierwszą próbę 900 ms na unik, ostatnie 200 ms na idealny unik i 2 s na kontrę. Sprawdzić przytrzymanie, anulowanie, zmianę celu i dwa palce. Kamera nie przesuwa przycisków.
5. **Silnik.** Oddzielić ruch tła, postaci i interfejsu. Porównać koszt pilota haka Three.js z animacją warstwową Pixi na tym samym urządzeniu. Przy spadku płynności ograniczać najpierw odbicia i cząstki. Bez WebGL zachować sylwetkę, symbol i licznik. Po ukryciu karty zatrzymać efekty.
6. **Kolejne mapy.** Po zaliczeniu próby przenieść rytm ostrzeżenia i reakcji na Łuczniczą oraz Rusałkę. Każdy boss dostaje własny gest i reakcję otoczenia. Zachować zasady rund i symulacji offline.

## Jak sprawdzimy efekt

- Playwright w pionie i poziomie. Zweryfikować granice okien reakcji, brak podwójnego ataku, brak zasłoniętych celów i identyczny wynik przy wyłączonych efektach.
- Na telefonie porównać trzy identyczne walki przed i po zmianie. Proponowany cel to 60 FPS z trybem 30 FPS na słabszym sprzęcie. Raportować 95. percentyl czasu klatki i opóźnienia od dotyku do widocznej reakcji.
- Nowy gracz powinien sam rozpoznać zamach i wykonać kontrę.

- Sprawdzić wszystkie cztery mnożniki z tabeli, wygaśnięcie niewykorzystanej kontry i brak ponownego naliczenia premii przy szybkim podwójnym stuknięciu.
