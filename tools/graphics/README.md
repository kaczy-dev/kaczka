# Kontrola grafiki

Kolejność wdrożeń i kryteria odbioru opisuje [plan rozwoju grafiki](roadmap.md).

## Agenci do pracy nad mapami

- **Artysta techniczny.** Obejrzyj panoramę i zmiany w grafice mapy. Oceń położenie efektów względem obiektów na zdjęciu, czytelność postaci w mobilnym kadrze oraz tempo animacji. Wskaż maksymalnie trzy konkretne poprawki.
- **Tester grafiki.** Sprawdź widok mobilny i desktopowy, jakość oszczędną oraz ograniczony ruch. Zweryfikuj interakcję odkrywania miejsca i działanie efektów przy zmianie mapy. Podaj sprawdzone scenariusze i wskaż regresje.
- **Tester wydajności grafiki.** Przejrzyj koszt nowych warstw, obciążenie renderera i rozmiar zasobów. Wskaż prostsze rozwiązanie, gdy daje porównywalny efekt na małym ekranie.

Uruchamiaj role równolegle. Przekaż każdej nazwę mapy, plik panoramy i zakres zmian. Wyniki przeglądu wykorzystaj przed kompilacją i próbą w przeglądarce.

Uruchom w katalogu głównym projektu `npm run build` i `npm run preview -- --host 127.0.0.1 --port 4173`. W drugim terminalu uruchom poniższe polecenia. Instalacja testowa pozostanie w lokalnym katalogu narzędzi.

```sh
npm install --prefix tools/graphics --ignore-scripts --no-save --package-lock=false playwright-core@1.66.0
node tools/graphics/node_modules/playwright-core/cli.js install chromium firefox webkit
node tools/graphics/smoke.mjs chromium
node tools/graphics/smoke.mjs firefox
node tools/graphics/smoke.mjs webkit
node tools/graphics/mobile-smoke.mjs
node tools/graphics/street-smoke.mjs
node tools/graphics/mobile-safe-area-smoke.mjs
node tools/graphics/mobile-navigation-smoke.mjs
```

Skrypt używa nowego profilu i lokalnego adresu. Wymaga WebGL. Sprawdza 30 portretów, zmianę stref, ukryte kaczki, Furię oraz ograniczenie ruchu. W Chromium wymusza też utratę kontekstu WebGL i sprawdza ponowną inicjalizację. Zmienna `GRAPHICS_BROWSER_PATH` pozwala wskazać lokalną przeglądarkę, np. Edge. Przy braku WebGL wykonaj osobną próbę gry z nieruchomą panoramą.

Test mobilny przechodzi od walki przez zakup i porównanie sprzętu do ponownego ataku po obrocie ekranu. Sprawdza też kadrowanie wybranych aren, licznik Furii, zachowanie zakupu po odświeżeniu i brak przewijania poziomego. Używa sześciu szerokości od 320 do 430 px, a na najmniejszym ekranie włącza duży tekst. Zmienna `GRAPHICS_BASE_URL` pozwala sprawdzić inny adres podglądu.

Ustawienie `GRAPHICS_CHECK_FILTER_MEMORY=1` rozszerza próbę o przywrócenie zapytania, filtrów i sortowania plecaka po zmianie panelu oraz odświeżeniu tej samej karty.

W ustawieniach dostępności wybierz jakość grafiki. Tryb eksperymentalny wymaga Ultra i parametru `?gpu=webgpu`. Domyślnie działa WebGL. Tryb oszczędny wyłącza warstwę GPU. Sprawdź również ponowne otwarcie karty, obrót ekranu i wyłączenie efektów podczas walki.

Plik `mcp.example.json` zawiera opcjonalne konfiguracje testowe. Używają osobnych profili. Przy braku Chrome podaj lokalną ścieżkę przeglądarki przez `--executable-path` w Playwright i `--executablePath` w DevTools. Zmierz w DevTools start Areny oraz ciągły atak. Przy porównywaniu klatek zachowaj tę samą godzinę Szczecina i ten sam rozmiar planszy.
