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
- [ ] **2. Sprawdzić czytelność walki na wszystkich arenach.** Porównać obie trasy walki, wszystkie dziesięć panoram oraz wejście, osłonę i odsłonięcie bossa. Poprawić kompozycję tam, gdzie kolizja efektów z HP, celem lub liczbami obrażeń jest powtarzalna. Zapisać zrzuty referencyjne na 320, 390 i 1100 px oraz w układzie poziomym.
- [ ] **3. Zmierzyć wydajność i dostroić ustawienia.** W pięciu zimnych uruchomieniach na profil porównać pierwszą użyteczną klatkę areny, opóźnienie tapnięcia, p95 czasu klatki w walce i rozmiar pobranych zasobów. Sprawdzić Oszczędną, Ultra i eksperymentalny WebGPU, a także pauzę po zmianie karty i po otwarciu okna. Próby na fizycznych telefonach pozostają odłożone zgodnie z roadmapą projektu.
- [ ] **4. Uporządkować renderer na podstawie pomiarów.** Powierzyć cykl życia sceny jednemu modułowi. Wydzielić efekty walki, warstwy pogody i taflę wody zgodnie z ich danymi wejściowymi. Współdzielić przeliczanie kadru panoramy w miejscach, które korzystają z tych samych współrzędnych. Dopisać test regresji utraty kontekstu i zwalniania zasobów. Logika rund, obrażeń i zapisu pozostaje po stronie obecnego silnika gry.
- [ ] **5. Zrobić pilotaż 3D w Atlasie.** Przygotować jednego lekkiego Dźwigozaura z obrotem kamery, oświetleniem i statycznym zdjęciem zastępczym. Ten sam model sprawdzić w PixiJS 3D oraz Three.js. Porównać czas do pierwszej klatki podglądu, rozmiar jego osobnej paczki, stabilność WebGL 2 oraz koszt klatek. Wybrać wersję po porównaniu. Jeśli obie przekroczą budżet, użyć nieruchomej ilustracji lub animacji 2,5D.

## Pomiary i narzędzia

Próba zamykająca oprawę walki w Edge objęła portrety bossów i paski HP na dziesięciu arenach, uruchomienie Furii i Wiru oraz przełączanie Oszczędnej, Ultra i ograniczonego ruchu. Widoki miały 320, 390 i 1100 px szerokości. Na Łuczniczej p95 odstępu między 45 kolejnymi wywołaniami `requestAnimationFrame` wyniosło 16,7–16,8 ms w obu trybach. To próba lokalna w przeglądarce desktopowej. Pełne porównanie backendów, pomiary startu i referencje zrzutów pozostają w planie.

- Playwright uruchamia powtarzalne scenariusze na zbudowanej aplikacji. Zapis testowy, pora dnia i viewport są jawne. Sprawdzamy Chromium, WebKit oraz Firefox, wymuszone ograniczenie ruchu i odmowę dostępu do GPU.
- Chrome DevTools Performance zapisuje przebieg renderowania. Dla każdej próby zachowujemy wersję przeglądarki, profil urządzenia, jakość, backend i warunki uruchomienia. WebGPU oceniamy na rzeczywistym backendzie GPU, bo wynik emulacji programowej nie reprezentuje telefonu.
- Konfiguracje Playwright MCP i Chrome DevTools MCP są w [mcp.example.json](mcp.example.json). Jeżeli MCP nie są dostępne, dowodem pozostają wykonane scenariusze Playwright oraz ślady DevTools.
- Artysta techniczny przygotowuje referencję ruchu i kadru. Tester grafiki sprawdza czytelność i dostępność. Tester wydajności porównuje zrzuty i pomiary. Skill 3d-web-experience wspiera dobór wariantu podglądu 3D.

Proponowana bramka odbioru po ustaleniu punktu odniesienia to maksymalnie 10% pogorszenia mediany startu i p95 czasu klatki na tym samym profilu. Porównanie powtarzamy, jeśli wynik mieści się w naturalnym rozrzucie pomiarów. Paczka eksperymentu 3D nie może wejść do ścieżki ładowania walki. W każdym trybie przyciski i tekst pozostają używalne bez dekoracji GPU.
