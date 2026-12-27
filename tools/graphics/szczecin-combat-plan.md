# Kaczygang • Szczecin odpowiada na cios

Pierwszy kadr demonstracyjny to pojedynek na Łasztowni o zmierzchu. Hak nabiera rozpędu, jego cień przechodzi przez nabrzeże. Po udanej kontrze fala światła biegnie po Odrze. Po zwycięstwie dźwigi kłaniają się, a mewa spóźniona o jeden takt powtarza ukłon.

## Kolejność wdrożeń

1. **Rytm walki na telefonie.** Rozdzielić czas do przerwania combo od postępu do premii. Pokazać komplet kontr 3/3 w czasie odsłonięcia bossa. Sprawdzić progi 5, 10, 15, wygaśnięcie i zmianę celu.
2. **Sterowanie i czytelność.** W treningu, Arenie i kampanii utrzymać przyciski pod kciukiem. W poziomie przenieść sterowanie na bok. Ostrzeżenie ma pierwszeństwo, mnożnik Fali zostaje przy umiejętności, żart czeka na spokojny moment. Sprawdzić przytrzymanie, anulowanie dotyku, lewą rękę i obrót ekranu.
3. **Łasztownia w 2,5D.** Oddzielić niebo, nabrzeże i pierwszy plan. Przygotować maskę wody zgodną z mobilnym kadrem. Odbijać tylko światła i sylwetki nad Odrą. Dopasować cień kontaktowy, światło krawędzi i błysk trafienia do kierunku światła w scenie.
4. **Filmowy boss.** Rozwinąć pilotaż Three.js. Animować przeguby dźwigu, napięcie liny i wahadło haka. Ruch odczytuje zegar ostrzeżenia z gry. Zbliżenie dopiero po rozstrzygnięciu ciosu. Zachować portret podczas ładowania i po utracie WebGL. Porównać koszt z wariantem Pixi przed rozszerzeniem 3D.
5. **Decyzja po uniku.** W treningu sprawdzić wybór między szybką kontrą a przygotowaniem Fali z Furią. Pokazać wynik w podsumowaniu. Przed zmianą balansu porównać czas walki i obrażenia na tych samych zapisach. Zachować jeden zestaw reguł rund dla symulacji i gry na żywo.
6. **Reakcje dziesięciu map.** Wyzwalać scenki z CombatVisualEvent. Na Łuczniczej domofon odpowiada strzale, na Dworcu podmuch porywa bilety, na Manhattanie jabłka uciekają spod straganu, w Klatce 43 barman łapie kufel za ladą. Dalej kręgi na Rusałce, świetlne odbicie na Szmaragdowym, para na Wieży, latarnia na Wałach i zegar Zamku. Na Łasztowni finał z ukłonem. Jedna reakcja naraz, przerwanie po zmianie strefy.
7. **Powroty i Atlas.** Po odkryciu scenki odblokować pamiątkę szlaku i możliwość powtórki. Wykorzystać istniejące identyfikatory odkryć. Powtórka nie wypłaca nagrody drugi raz.

## Odbiór każdego etapu

- Porównać ten sam zapis przed i po zmianie w Playwright przy 320×568, 390×844 i 844×390. Sprawdzić duży tekst, wysoki kontrast, ograniczony ruch i dotyk 44 px. HP, ostrzeżenie i cel pozostają widoczne.
- Zmierzyć 30 sekund walki po rozgrzaniu na telefonie. Cel dla 95. percentyla czasu klatki to 20 ms w trybie płynnym i 34 ms w trybie 30 FPS. Przy przeciążeniu ograniczać odbicia, cząstki i rozdzielczość. Zachować czas reakcji i czytelny sygnał uniku.
- Po ukryciu karty zatrzymać renderowanie. Po dziesięciu zmianach map sprawdzić liczbę aktywnych płócien i zwolnienie tekstur. Uruchomić testy i kontrolę typów przed publikacją. Pomiary sprzętowe zapisać osobno od emulacji.
