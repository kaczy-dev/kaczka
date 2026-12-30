# Plan rozwoju grafiki Kaczego Gangu

Filmowe 2,5D pozostaje kierunkiem dla szczecińskich panoram, przeciwników i aren. Pierwszy cykl prac nad mapami oraz Złota Fala są gotowe. Kolejność poniżej najpierw domyka walkę, następnie rozwija renderer i sprawdza możliwości 3D.

## Wybór technologii

| Obszar | Technologia i zakres |
| --- | --- |
| Walka i żywe panoramy | Obecny PixiJS 8.23.0. WebGL pozostaje ustawieniem produkcyjnym. WebGPU uruchamiamy w istniejącym eksperymencie Ultra i porównujemy parami na tym samym urządzeniu. [Renderery PixiJS](https://pixijs.com/8.x/guides/components/renderers) |
| Interfejs i dostępność | React oraz HTML/CSS dla HP, przycisków, zapowiedzi bossa i odkryć. PixiJS odpowiada za dekoracje i efekty. |
| Pilotaż 3D | Jeden otwierany na żądanie podgląd Dźwigozaura w Atlasie. Porównanie PixiJS 3D i Three.js z WebGPURenderer, TSL oraz wymuszonym WebGL 2 w próbie zgodności. Każde podejście uruchamiamy osobno. [PixiJS 3D](https://pixijs.com/3d/guides/concepts/webgl-and-webgpu) · [Three.js WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) |
| Zasoby | Blender do lekkiego modelu glTF. Porównanie rozmiaru i czasu dekodowania zwykłych tekstur oraz KTX2 tylko dla pilotażu, jeśli tekstury okażą się głównym kosztem. Panoramy zachowują responsywne warianty WebP. |

Przed instalacją zależności sprawdzamy aktualne stabilne wydania i zgodność z projektem. Przypinamy sprawdzoną wersję w lockfile. Pilotaż ma osobny import i pojedynczą aktywną scenę GPU. Po zamknięciu podglądu zwalnia geometrię, tekstury i pętlę klatek. Statyczna panorama i opis pozostają dostępne przy braku GPU oraz ograniczonym ruchu.

## Kolejność wdrożeń

- [x] **1. Dopracować Furię i Piórowy Wir.** Furia ma krótki błysk przy trafieniu, a Wir prowadzi pióra bliżej podłoża. Oba efekty korzystają z istniejących tekstur i puli sprite’ów.
- [x] **2. Sprawdzić czytelność walki na wszystkich arenach.** Playwright w Edge sprawdził portret, HP i reakcję na atak na dziesięciu arenach przy 320, 390, 740 i 1100 px. Zapisano 19 zrzutów referencyjnych, w tym widoki poziome. Na kompaktowych ekranach dymek dialogu przeniesiono obok portretu.
- [x] **3. Zmierzyć wydajność i zweryfikować ustawienia.** W lokalnym buildzie porównano trzy tryby na desktopie z emulacją dotyku. Potwierdzono wybór backendu, powrót do WebGL przy braku WebGPU i pauzę renderowania. Próby na fizycznych telefonach pozostają odłożone zgodnie z roadmapą projektu.
- [x] **4. Uporządkować renderer na podstawie pomiarów.** Renderer zarządza cyklem życia sceny, a efekty walki, pogoda i tafla wody mają osobne moduły. Test Chromium wymusza utratę WebGL, sprawdza walkę bez canvasa i powrót do jednej instancji GPU po zmianie jakości.
- [x] **5. Zrobić pilotaż 3D w Atlasie.** Karta Łasztowni otwiera model Dźwigozaura, który można obracać i oglądać kolejno w PixiJS 3D lub Three.js. Po otwarciu ładuje się jeden silnik. Tryb Oszczędny i ograniczony ruch pokazują portret.

### Pilotaż Dźwigozaura

Oba warianty korzystają z tego samego modelu GLB bez tekstur (67,5 kB), tej samej kamery i WebGL 2. Scena rysuje klatkę przy otwarciu, obrocie i zmianie rozmiaru. Nie ma stałej pętli animacji. Źródło modelu jest w `make-crane-model.mjs`, a polecenie `node tools/graphics/make-crane-model.mjs` odbudowuje plik GLB.

| Backend podglądu | Plik JS, gzip | Rola w pilotażu |
| --- | ---: | --- |
| PixiJS 3D 0.1.0 | ok. 120 kB | Domyślny, współdzieli PixiJS z areną |
| Three.js 0.187.0 | ok. 245 kB | Wariant porównawczy, ładowany przy przełączeniu |

W pierwszej serii Playwright w Edge uzyskał 478–1408 ms od otwarcia modelu do canvasa PixiJS i 181–279 ms od przełączenia do canvasa Three.js przy 320, 390 i 1100 px. Drugi pomiar odbywał się po wczytaniu modelu przez PixiJS, więc nie reprezentuje zimnego startu Three.js. Domyślną bibliotekę wybrano ze względu na mniejszy pakiet i współdzielenie PixiJS z grą. W zwykłej walce Playwright nie zarejestrował żądania pakietów pilotażu ani GLB.

### Żywe areny

Pierwsze wdrożenie obejmuje Łasztownię i Dworzec Niebuszewo. Gdy boss zapowiada atak po przekroczeniu progu HP, przycisk „Unik” lub klawisz D otwiera okno na jedną kontrę. Trening ma ponawianą próbę. Ostrzeżenie i status kontry działają przy ograniczonym ruchu.

Zapowiedzi ataku są dostępne u bossów na wszystkich dziesięciu arenach. Każdy ma osobny sygnał, próg HP i kwestię po reakcji gracza. Mechanika uniku i kontry jest wspólna dla kampanii, Areny i treningu.

Eksperymentalne ramię i hak 3D uruchamia parametr `?crane=3d` przy jakości Ultra podczas walki z Dźwigozaurem. Podgląd korzysta z osobnego, leniwie ładowanego canvasa i nie steruje momentem trafienia. Po wyjściu ze strefy zwalnia zasoby. Pozostałe areny będą rozwijane po próbie czytelności dwóch pierwszych pojedynków z graczami.

W pięciu lokalnych próbach na wariant przy 390 × 800 px mediana p95 odstępów klatek wyniosła 16,8 ms w obu wariantach. Mediana od dotknięcia do dwóch klatek po pojawieniu się obrażeń wyniosła 36,3 ms dla 2,5D i 48,1 ms dla 3D. To ponad budżet 10% dla dotyku. Domyślna Łasztownia zachowuje 2,5D, a model 3D pozostaje opcjonalną próbą.

## Większy ekran walki i interaktywne mapy

Kolejność dalszych prac to ekran walki, interaktywne mapy, cykl 3D i Atlas.

1. **Ekran walki.** Zacząć od treningu Dźwigozaura. W pionie poszerzyć planszę i ograniczyć miejsce zajmowane przez nagłówek i ustawienia. W poziomie umieścić arenę po lewej i sterowanie po prawej. Na planszy pokazywać nazwę, HP i aktualne ostrzeżenie, a szczegóły mechaniki udostępnić w bestiariuszu. Zachować stałe pozycje ataku i uniku, pola dotyku co najmniej 44 px oraz czasy odnowienia umiejętności.
2. **Tryb skupienia i efekty trafień.** Pokazać mapę, ekwipunek i szczegóły rundy z dolnego paska. Utrzymać obraz przeciwnika w całości, a liczby obrażeń umieścić blisko trafienia. Przy ograniczonym ruchu stosować czytelny obrys i komunikat. Po próbie treningu przenieść układ do kampanii i Areny.
3. **Łucznicza.** Domofon, paragon i strzała przy adresach 43, 41 i 39 uruchamiają istniejące odkrycia oraz reakcję gołębia lub sąsiada. Współrzędne punktów wynikają z kadru panoramy, a przyciski pod planszą zachowują dostęp do punktów poza kadrem. Sprawdzić dotyk, klawiaturę i zapis po odświeżeniu.
4. **Niebuszewo.** Połączyć tablicę odjazdów, dzwonek, odjazd tramwaju i scenkę z biletem w jedną reakcję. Użyć bieżącego zapisu odkryć i umożliwić ponowne odtworzenie scenki.
5. **Manhattan, Klatka 43 i dalsze mapy.** Na Manhattanie poprowadzić sprzedawcę za straganem. W Klatce 43 dodać reakcję barmana na dotknięcie lady. Wyznaczyć trasy względem panoramy, dopasować skalę, cienie i oświetlenie oraz zasłaniać postacie elementami pierwszego planu. Na Łasztowni rozważyć dotykowe obiekty na przystankach, a nad Rusałką przenieść istniejący efekt kręgów na bezpośrednią interakcję z wodą.

Odbiór obejmuje układ pionowy 320 i 390 px, widok poziomy, ograniczony ruch i czytelność HP oraz zapowiedzi ataku. Punkty na mapie mają obszary dotyku co najmniej 44 px.

### Kolejność prac nad ekranem walki

1. **Trening bossów.** Poszerzona plansza w pionie, wybór areny obok bestiariusza i sterowanie po prawej w poziomie.
2. **Arena.** Zastosować ten układ przy zachowaniu atlasu, postępu rundy i dostępu do umiejętności.
3. **Kampania.** Przenieść układ na główny ekran i sprawdzić dostęp do ekwipunku, mapy i szczegółów rundy z dolnego paska.
4. **Informacja w trakcie walki.** Skrócić komunikaty ostrzegawcze, utrzymać pozycje ataku i uniku oraz dopracować odczyt czasu odnowienia i efektów trafień.
5. **Odbiór.** Sprawdzić dotyk, widoczność sterowania po obrocie ekranu, duży tekst, ograniczony ruch i czytelność wszystkich aren.

## Przebudowa Atlasu Szczecina

1. **Uprościć kartę Łasztowni.** Usunięto obracany podgląd Dźwigozaura z Atlasu. Ikona obok wyboru strefy na ekranie głównym prowadzi bezpośrednio na spacer. Kolejne zmiany spaceru obejmą czytelniejsze przystanki i obiekty do odkrycia.
2. **Przebudować widok Atlasu.** Pokazać aktualną strefę na początku i dać każdej karcie czytelne zdjęcie, stan odblokowania oraz jedną główną akcję. Po dotknięciu rozwinąć szczegóły. Na telefonie zastosować jedną kolumnę, a na szerszym ekranie układ kart. Zachować czytelne stany fokusu i pola dotyku co najmniej 44 px.
3. **Dodać szczecińskie szlaki.** Grupować strefy według charakteru miejsc, np. Odra i port, Niebuszewo oraz zielony Szczecin. Dodać krótkie ciekawostki po sprawdzeniu źródeł, drogę między miejscami i odnośniki do istniejących spacerów, odkryć i albumu. W projekcie graficznym wykorzystać tablice przystankowe, numerację kamienic i portowe oznaczenia.
4. **Ułatwić szukanie i powrót.** Dodać wyszukiwanie po nazwie i dzielnicy, filtry dostępnych stref i miejsc z brakującymi odkryciami oraz ulubione zapisywane lokalnie. Pamiętać filtr i ostatnio oglądaną kartę w bieżącej sesji. Zablokowane miejsca pokazują warunek odblokowania.
5. **Powiązać Atlas z rozgrywką.** W karcie pokazać postęp odkryć i pieczątek oraz skrót do następnego dostępnego tropu. Dodać akcję powrotu do ostatnio odwiedzanej strefy i przewijanie do aktualnego miejsca przy otwarciu.
6. **Rozbudować nagrody.** W albumie udostępnić progi nagród, liczbę pieczątek do następnego progu i postęp kolekcji. Potem dodać pamiątki związane ze szczecińskimi szlakami i czytelnie oznaczyć zdobyte nagrody. Korzystać z istniejącego zapisu odkryć i umożliwić ponowne obejrzenie finału kolekcji.
7. **Sprawdzić odbiór.** Przejść wyszukiwanie, filtry, ulubione, zamknięte strefy, album i skrót do spaceru na ekranach 320 i 390 px, w poziomie oraz z klawiaturą. Potwierdzić, że otwarcie Atlasu nie pobiera modelu Dźwigozaura.

## Następny cykl 3D i żywych map

1. **Łasztownia.** Spacer 3D ma łódź z profilowanym kadłubem i śladem na wodzie. Poszerzony kadr obejmuje nabrzeże i rzekę. Playwright przy 390 × 844 px potwierdził ruch w kadrze, statyczny widok przy ograniczonym ruchu, dotykową zmianę przystanków oraz powrót ze starcia. Do osobnego sprawdzenia zostały widoczność łodzi z każdego przystanku i pauza poza ekranem.
2. **Łucznicza i Niebuszewo.** Podzielić scenę na budynki, chodnik i jezdnię. Prowadzić postacie po wyznaczonych trasach, zatrzymywać je przy interakcjach i dać każdej mapie własną krótką scenkę. Porównać kadr z referencjami architektury. W pierwszej kolejności sprawdzić pionowy ekran 320 px.
3. **Zasoby.** Przygotować w Blenderze modułowe fasady, rekwizyty i postacie. Eksportować GLB do Three.js. Dla każdego zasobu z zewnętrznej biblioteki zapisać źródło, licencję i wymagany podpis. Porównać rozmiar i czas wczytania przed dodaniem tekstur KTX2.
4. **Pozostałe mapy.** Wprowadzać po jednej scenie. Manhattan dostaje ruch przy straganach, Klatka 43 krótkie scenki przy wejściu, a tereny zielone ruch gałęzi i tafli wody. Na każdej arenie sprawdzić czytelność HP, przeciwnika i ostrzeżenia o ataku.
5. **Hybryda spaceru i walki.** Zachować punkt powrotu po pojedynku. Podczas wejścia na arenę przekazać kamerę walce, a po pojedynku odtworzyć pozycję spaceru. Three.js ładować przy wejściu do 3D, a panoramę i efekty areny obsługiwać przez bieżący renderer PixiJS.
6. **Odbiór mobilny.** Playwright potwierdził dotyk, zmianę orientacji 390 × 844 na 740 × 400 px, ograniczenie ruchu z ustawień gry, pauzę poza ekranem i po ukryciu karty oraz powrót do panoramy i pojedynku 2,5D po wymuszonej utracie WebGL. Przed włączeniem 3D domyślnie pozostaje porównanie p95 czasu klatki i opóźnienia dotyku z 2,5D na fizycznych telefonach.

## Pomiary i narzędzia

### Łasztownia po dopracowaniu przejścia do walki

Lokalny pomiar w Edge z emulacją dotyku przy 390 × 800 px objął po trzy próby dla 2,5D i 3D. Każda próba miała sześć dotknięć w treningu. Pomiar 3D zaczął się po pojawieniu się canvasa żurawia. Czas reakcji obejmuje okres od `pointerdown` do drugiej klatki po aktualizacji HP.

| Tryb | Mediana p95 odstępów klatek | Mediana czasu reakcji na dotyk |
| --- | ---: | ---: |
| 2,5D | 16,8 ms | 60,2 ms |
| 3D | 16,8 ms | 60,8 ms |

W pierwszej próbie 2,5D p95 wyniósł 83,3 ms. Pozostałe próby w obu trybach uzyskały 16,8 ms. Pomiar w emulacji obejmuje gotową scenę i pierwsze ataki. Ostrzeżenia bossa i wydajność fizycznych telefonów wymagają osobnych prób przed domyślnym włączeniem 3D.

Po zrównolegleniu inicjalizacji renderera i pobierania GLB lokalny Edge przy 390 × 844 px osiągnął 705, 421 i 424 ms od dotknięcia przycisku spaceru do drugiej klatki po osadzeniu canvasa. Próby wykonano w trzech nowych kontekstach przeglądarki na tym samym serwerze deweloperskim. Przed otwarciem spaceru przeglądarka nie pobierała modułu renderera 3D ani modelu. Po celowym przerwaniu żądania GLB można było obejrzeć panoramę i rozpocząć pojedynek 2,5D.

Próba zamykająca oprawę walki w Edge objęła dziesięć aren, Furię, Wir oraz ograniczony ruch.

### Porównanie backendów na Łuczniczej

Pięć nowych kontekstów Edge 159 na tryb, w kolejności Oszczędna → WebGL → WebGPU. Lokalny build produkcyjny, RTX 2070, emulacja dotyku 390 × 800 px i DPR 2, wyłączony cache HTTP, osiem dotknięć w każdym przebiegu, bez ograniczania CPU i sieci. Pierwsze uruchomienie Oszczędnej trwało 1703 ms, dlatego mediany obejmują sesje z serwerem i procesem przeglądarki rozgrzanymi w różnym stopniu.

| Tryb i aktywny backend | Gotowa plansza i przycisk | Dotknięcie do dwóch klatek po zmianie DOM | p95 odstępu klatek | Zasoby |
| --- | ---: | ---: | ---: | ---: |
| Oszczędna · bez canvasa | 259 ms | 31 ms | 16,8 ms | 415 kB |
| Ultra · WebGL | 245 ms | 31 ms | 16,8 ms | 862 kB |
| Ultra z eksperymentem · WebGPU | 252 ms | 31 ms | 16,8 ms | 880 kB |

W tabeli podano mediany z pięciu przebiegów. Rozmiary to zakodowane bajty odpowiedzi do gotowości sceny i oczekiwanego backendu. Odstępy klatek pochodzą z `requestAnimationFrame` i opisują rytm przeglądarki podczas serii ataków. Canvas obu backendów pauzował pod oknem odkrycia i wracał po jego zamknięciu. Osobna próba potwierdziła powrót do WebGL po wyłączeniu dostępu do WebGPU, pauzę i wznowienie po symulowanej zmianie widoczności oraz dostępność przycisku ataku z ograniczonym ruchem.

Profil utrzymał tempo zbliżone do 60 klatek na sekundę w każdym trybie. Brak przewagi WebGPU w tej próbie uzasadnia zachowanie WebGL jako domyślnego backendu i WebGPU jako eksperymentu. Tryb Oszczędny pobrał około 52% mniej danych niż Ultra z WebGL. Wyniki dotyczą komputera testowego i nie rozstrzygają wydajności na fizycznych telefonach.

### Próba obciążeniowa po odświeżeniu walki i map

Build `eb2fbc0`, Arena na Łuczniczej, Edge 159.0.4402.72 na Windows. Emulacja dotyku 390 × 800 px i DPR 2, wyłączony cache HTTP, spowolnienie CPU 4× w CDP oraz programowy WebGL przez SwiftShader. Kolejność trybów odwracano między seriami. Każdy tryb miał pięć świeżych kontekstów i osiem dotknięć na kontekst.

| Tryb | Gotowość planszy i przycisku | Dotyk do drugiej klatki po zmianie DOM | p95 odstępów klatek | Zasoby do gotowości |
| --- | ---: | ---: | ---: | ---: |
| Oszczędny | 2 686 ms | 274 ms | 167 ms | 762 kB |
| Ultra · WebGL | 6 394 ms | 542 ms | 150 ms | 919 kB |

W tabeli podano mediany z pięciu przebiegów. Gotowość obejmuje odczyt panoramy i start oczekiwanego backendu. Czas dotyku to wskaźnik oparty na zmianie DOM i dwóch wywołaniach `requestAnimationFrame`. Krótka seria rejestrowała 46–60 odstępów klatek w przebiegu, więc różnicy p95 nie używamy jako dowodu przewagi któregoś z trybów. We wszystkich 80 próbach pojedyncze dotknięcie dało jedno trafienie. Programowy renderer i spowolniony CPU czynią z tej serii próbę obciążeniową. Odbiór wydajności wymaga tej samej próby na fizycznym iPhonie i słabszym Androidzie.

- Playwright uruchamia powtarzalne scenariusze na zbudowanej aplikacji. Zapis testowy, pora dnia i viewport są jawne. Sprawdzamy Chromium, WebKit oraz Firefox, wymuszone ograniczenie ruchu i odmowę dostępu do GPU.
- Chrome DevTools Performance zapisuje przebieg renderowania. Dla każdej próby zachowujemy wersję przeglądarki, profil urządzenia, jakość, backend i warunki uruchomienia. WebGPU oceniamy na rzeczywistym backendzie GPU, bo wynik emulacji programowej nie reprezentuje telefonu.
- Konfiguracje Playwright MCP i Chrome DevTools MCP są w [mcp.example.json](mcp.example.json). Jeżeli MCP nie są dostępne, dowodem pozostają wykonane scenariusze Playwright oraz ślady DevTools.
- Artysta techniczny przygotowuje referencję ruchu i kadru. Tester grafiki sprawdza czytelność i dostępność. Tester wydajności porównuje zrzuty i pomiary. Skill 3d-web-experience wspiera dobór wariantu podglądu 3D.

Proponowana bramka odbioru po ustaleniu punktu odniesienia to maksymalnie 10% pogorszenia mediany startu i p95 czasu klatki na tym samym profilu. Porównanie powtarzamy, jeśli wynik mieści się w naturalnym rozrzucie pomiarów. Paczka eksperymentu 3D nie może wejść do ścieżki ładowania walki. W każdym trybie przyciski i tekst pozostają używalne bez dekoracji GPU.

### Pomiar po ograniczeniu obciążenia pilota 3D

Pięć prób na wariant w lokalnym Edge. Trening Łasztowni przy 390 × 800 px i DPR 2. Pomiar obejmował dotknięcie przycisku w trakcie ostrzeżenia żurawia, zmianę tekstu HP i dwie kolejne klatki przeglądarki.

| Wariant | Mediana reakcji na dotyk | P95 odstępu klatek w oknie pomiaru |
| --- | ---: | ---: |
| 2,5D | 31,4 ms | 16,8 ms |
| Pilot 3D, limit 30 kl./s i canvas w skali 1× | 31,4 ms | 16,7 ms |

Oba warianty zmieściły się w budżecie w tej krótkiej próbie. Pomiary nie obejmowały startu na zimno ani fizycznego telefonu. Tryb 3D pozostaje opcjonalny do czasu sprawdzenia tych scenariuszy.

### Pierwszy atak bez pamięci podręcznej przeglądarki

Lokalny build produkcyjny. Pięć nowych kontekstów Edge na wariant przy 390 × 800 px i DPR 2, z wyłączoną pamięcią podręczną HTTP. Czas liczony od nawigacji do zauważonej zmiany HP po pierwszym ataku wykonanym przez Playwright.

| Wariant | Mediana do pierwszej zmiany HP | Mediana do wykrycia canvasa 3D | Pobrania GLB |
| --- | ---: | ---: | ---: |
| 2,5D | 807,6 ms | — | 0 |
| Pilot 3D | 850,2 ms | 858,9 ms | 1 na wejście |

Różnica median wyniosła 5,3%. Próby wykonano kolejno na jednym komputerze, a pierwszy wynik 2,5D wyniósł 3561 ms. Wynik nie określa wydajności na fizycznych telefonach ani przy wolnym łączu.

## Filmowe 3D i spacer po Łasztowni

Pierwszy kadr pokazuje wodę, szyny i żuraw z poziomu nabrzeża. Gracz może przejść wzdłuż krótkiego odcinka i wybrać starcie z Dźwigozaurem. W pojedynku kamera śledzi opuszczający się hak, a HUD zachowuje ostrzeżenie i przycisk uniku. Powrót na nabrzeże odtwarza pozycję spaceru.

Geometria nabrzeża i obecny GLB służą do sprawdzenia kadru. Kolejna wersja wymaga przygotowania panoramy, materiałów i animacji postaci w Blenderze oraz rozbudowy odcinka zwiedzania. Wyniki pilota haka z poprzednich prób są punktem odniesienia. Pomiar całego spaceru i pojedynku na iPhonie oraz słabszym Androidzie pozostaje częścią odbioru.

Spacer obejmuje trzy przystanki inspirowane Nabrzeżem Starówka, Starą Rzeźnią i Dźwigozaurami. Pod żurawiami zaczyna się pojedynek. Między przystankami można poruszać się przyciskami lub strzałkami. W tle pokazujemy istniejącą panoramę Wałów Chrobrego. Układ jest skróconą interpretacją miejsca. [Visit Szczecin](https://visitszczecin.eu/pl/rekreacja/372-lasztownia-i-dzwigozaury)
