# Kaczy Gang — rozwój postaci i nawigacja RPG

Po [przebudowie walki](PLAN-01-walka-mobile.md) gracz łatwo sprawdzi, co zmienić w postaci, gdzie zdobyć brakujący przedmiot i jak wrócić do pojedynku.

## Stan przed restartem

W karcie postaci są dwa miejsca na sprzęt i talenty. Zmiana zapisanej konfiguracji przy uszkodzonym przeciwniku czeka do jego pokonania w kampanii. Brakujący przedmiot zostawia obecny sprzęt. Wybór można anulować. Osobne ręczne zmiany wyposażenia i talentów działają po staremu.

Po próbie graficznej wrócić do nawigacji z podsumowania walki, porównania premii kompletów, wyróżnienia trzech stylów, premii kuźni +5, dziennika dzielnic i mistrzostwa.

## Zakres

Rozwój postaci w kampanii, nawigacja, talenty, sprzęt, kuźnia i nagrody. Punktem wyjścia są wybory na poziomach 5, 12 i 20 w src/game/campaignTalents.ts, trzy zestawy regionalne i progi kuźni +3, +5, +10.

## Zmiana specjalizacji

**Gracz bezpłatnie zmienia specjalizację między walkami.** Może zapisywać konfiguracje sprzętu i talentów oraz wracać do nich bez wydawania złota. Podczas pojedynku aktywna konfiguracja pozostaje zablokowana.

Proponowana obsługa braków w sprzęcie jest widoczna przed zatwierdzeniem. Jeśli np. zapisany hełm został sprzedany, gra oznacza brak, pozostawia aktualny hełm i przelicza premie dla faktycznie dostępnego zestawu.

## Proponowana kolejność

1. **Nawigacja do celu.** Z podsumowania walki otworzyć kartę Postać. Pokazać jeden przypięty cel z przyciskiem do mapy, talentu lub kuźni. Powrót zachowuje filtr, przewinięcie i wybrany przedmiot. Przy blokadzie podać warunek wejścia.
2. **Karta postaci.** Pokazać obrażenia, czas utrzymania combo, odnowienie umiejętności i aktywne premie. Dotknięcie wartości rozwija jej źródła. Porównanie sprzętu uwzględnia utratę premii kompletu. Korzystać z obliczeń walki.
3. **Style gry.** Rozwinąć wzorzec synergii znany z Hadesa i zapisanych konfiguracji z gier akcji RPG. Propozycje to Rytmik z Ekipą spod 43, Falownik z Furią i Falą oraz Kontrujący z premią po uniku. Zacząć od obecnych talentów i dwóch miejsc na konfiguracje. Brakujący przedmiot oznaczać bez zdejmowania sprzętu.
4. **Kuźnia.** Przed potwierdzeniem pokazać koszt, pozostałe złoto i efekt w walce. Na +5 przetestować wybór jednej z dwóch premii przedmiotu, np. dłuższe combo albo szybszy powrót Fali. Dla przedmiotów już powyżej progu udostępnić wybór bez ponownej opłaty.
5. **Dziennik dzielnic.** Wzorem dzienników zadań RPG połączyć źródło łupu z podróżą. Dla brakującej części Zestawu portowego karta pokazuje 2/3 zwycięstw, prowadzi na Łasztownię, po trzecim otwiera wybór części i porównanie. Po odbiorze zaproponować wypróbowanie zestawu.
6. **Mistrzostwo.** Dodać wyzwania uczące stylu gry, np. dwie kontry w jednym starciu. Nagrodą może być ślad fali w kolorach portu lub tytuł „Dyżurny od haka”. Daily podpowiada drogę do celu. Przerwa w grze nie odbiera postępu.

## Jak sprawdzimy efekt

- Przy zerowym saldzie złota przełączyć konfigurację między walkami i wrócić do poprzedniej. Sprawdzić blokadę podczas starcia, brakujący przedmiot i zachowanie wyboru po odświeżeniu.

- Symulować te same walki przy równym poziomie i budżecie. Porównać czas pokonania bossa, utrzymanie combo i liczbę użyć umiejętności. Każdy styl powinien mieć sytuację, w której daje przewagę.
- Testować stare zapisy, zmianę zestawu, brak złota, podwójne stuknięcie, odświeżenie po odbiorze i konflikt zapisu. Zachować wybór całego zapisu w saveSync.ts. Konfiguracje przechowują identyfikatory, bez kopii przedmiotów.
- Playwright na mobile przechodzi od celu przez walkę, nagrodę i ulepszenie do powrotu na mapę. Sprawdzić zgodność podglądu ze statystykami po zmianie.

## Powiązanie z walką

W pojedynkach obowiązuje hybryda filmowa z automatycznym doskokiem i unikiem kierunkowym. Nawigacja do celu może prowadzić do starcia bez ręcznego ustawiania postaci.
