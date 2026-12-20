# Kaczy Gang — kolejne wydania

Plan łączy przegląd rozgrywki, oprawy i gotowości do wdrożeń. Punktem wyjścia są uniki i kontry na dziesięciu arenach, 22 fanty oraz tygodniowy Szlak Tropiciela.

| Kolejność | Wydanie | Kryterium odbioru |
| --- | --- | --- |
| 1 | **Trening uniku.** Dodaj „Ćwicz unik” na Łasztowni i Niebuszewie. Próba zaczyna się tuż nad progiem zapowiedzi i pozwala szybko powtórzyć reakcję. Wynik ćwiczenia pozostaje poza rekordami i nagrodami. | Playwright sprawdza poprawny i spóźniony unik, jedno zużycie kontry, dotyk, klawisz D i ograniczony ruch. |
| 2 | **Powrót po fanty.** Pokaż dzisiejszy trop i tygodniowy licznik w Atlasie. Gdy docelowa mapa jest zamknięta, przypnij na ten dzień alternatywę z odblokowanej strefy. | Trop jest stabilny po odświeżeniu i odblokowaniu strefy. Jeden dzień daje jedno znalezisko, zachowujemy starszą kolekcję i tygodniowe pieczątki. |
| 3 | **Reakcje map.** Rozwijaj je po dwie na wydanie. Zacznij od mokrego bruku na Łuczniczej i podmuchu pod arkadami Zamku. Wykorzystaj wspólne zdarzenia walki i krótkie efekty CSS lub PixiJS. | Widoczne portret, HP i obrażenia przy 320 × 520 i 740 × 400 px. Efekt znika po zmianie strefy i przy ograniczonym ruchu. |
| 4 | **Pierwsza sesja.** Obserwuj nowych graczy. Jeśli zatrzymują się po pierwszym bossie, daj jeden kontekstowy przycisk „Co dalej?” w istniejącym wyniku. Priorytet to łup, najbliższa nagroda wyprawy lub pieczątka, potem dostępny trop. | Obserwacja pokazuje, czy gracz umie wskazać następny cel. Playwright sprawdza działanie na obu ekranach walki i powrót po przerwie. |
| 5 | **Mobilna wydajność i dostępność.** Sprawdź fizycznego iPhone’a i słabszego Androida. Zmierz zimny start, dotyk i p95 czasu klatki. Przejdź atak, unik, kontrę i łup po obrocie oraz po wznowieniu. | Jeden tap daje jedną akcję. WebGL pozostaje domyślny. Upowszechnienie 3D wymaga wyniku do +10% czasu startu, dotyku i p95 klatki na tym samym profilu. |
| 6 | **Konta, zapis i ranking.** Po konfiguracji Google OAuth sprawdź synchronizację na dwóch urządzeniach, potem migracje i ranking na podglądzie. | Zmiana konta nie miesza zapisów. Złoto, ekwipunek i wyprawy zachowują się zgodnie z regułami synchronizacji. Ranking zapisuje jedno zwycięstwo na rundę. |

Etapy 1–3 można wykonać lokalnie. Etap 4 zależy od obserwacji graczy, etap 5 od fizycznych urządzeń, a etap 6 od konfiguracji Supabase. Szczegóły otwartych prób są w [roadmapie projektu](../../roadmap.md).
