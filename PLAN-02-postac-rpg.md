# Kaczy Gang — rozwój postaci i nawigacja RPG

Po [przebudowie walki](PLAN-01-walka-mobile.md) gracz łatwo sprawdzi, co zmienić w postaci, gdzie zdobyć brakujący przedmiot i jak wrócić do pojedynku.

## Stan bieżący i kolejny plan

1. **Konfiguracje A/B/C — wdrożone lokalnie.** Każde miejsce pamięta identyfikatory sprzętu, specjalizację i jej wybraną gałąź. Stare zapisy bez gałęzi zachowują bieżący wybór. Porównanie pojawia się po zapisaniu dowolnych dwóch miejsc. Przy uszkodzonym celu wybór czeka do końca starcia.
2. **Balans.** Porównać po 100 walk na styl na poziomach 5, 12, 20 i 35 przy tym samym budżecie. Raportować medianę czasu, obrażeń i złota na minutę. Osobno zbadać wpływ trafionych kontr, legend i odblokowanych ewolucji. Sprawdzić styl, jeśli stale wygrywa o ponad 15%.
3. **Po zwycięstwie.** Zostawić jedną sugestię na ekranie wyniku. Najpierw dostępna nagroda, potem brakująca część, pieczątka i trop. Sprawdzić drogę od wyniku do celu i powrót do kampanii na 320 × 568.
4. **Kolekcja dzielnic.** Zapamiętać skompletowanie każdego zestawu mimo sprzedaży. Za trzy komplety odblokować paragon z Manhattanu i kosmetyczny ślad Fali. Sprawdzić podwójne stuknięcie, ponowne wczytanie i odrodzenie.
5. **Próba na urządzeniu.** Na tym samym zapisie zmierzyć p95 czasu klatki i opóźnienie dotyku podczas ostrzeżenia, kontry i odbioru łupu. Osobno sprawdzić ograniczenie ruchu oraz sterowanie jedną ręką.

## Kiedy zachować Falę

W teście districtDuels.test.ts porównano 27 par walk na poziomie 20 w zmiennym rytmie z pominiętą drugą kontrą. Drugi wariant czeka na okno słabości, chyba że Fala już dobija. Różnice względem natychmiastowego użycia dotyczą tylko tego scenariusza.

| Mapa | Szybciej po odczekaniu | Bez zmiany | Wolniej po odczekaniu |
|---|---:|---:|---:|
| Łasztownia | 0 | 9 | 0 |
| Park Kasprowicza | 6 | 2 | 1 |
| Pub Klatka 43 | 0 | 1 | 8 |

W parku zysk wyniósł do 2,3 s, w pubie strata do 6 s. Przed oknem podatności przycisk pokazuje szacowany procent HP po użyciu Fali, zaokrąglony w górę. Dobijający cios ma pierwszeństwo. Test można powtórzyć z REPORT_DUELS=1 i opcjami Vitest --reporter=verbose --silent=false.

## Historia wcześniejszych etapów

W karcie postaci są dwa miejsca na sprzęt i talenty. Zmiana zapisanej konfiguracji przy uszkodzonym przeciwniku czeka do jego pokonania w kampanii. Brakujący przedmiot zostawia obecny sprzęt. Wybór można anulować. Osobne ręczne zmiany wyposażenia i talentów działają po staremu.

Mobilny wynik rundy prowadzi do karty postaci. Gracz może przypiąć jeden z trzech zestawów, przejść na mapę lub do wyboru nagrody. Podgląd A/B pokazuje zysk i utratę premii kompletów. Dziennik obejmuje 10 miejsc, w tym 8 z pieczątkami. Skróty prowadzą do talentów i otwierają kuźnię z ostatnio wybranym przedmiotem w bieżącej sesji. Scenariusz mobilny jest w tools/campaign-journal.mjs.

Test campaignBalance.test.ts porównuje 99 sekund z tym samym wyposażeniem i poziomem 20. Przy ataku co 500 ms Falownik używa Fali 4 razy zamiast 3, a Kontrujący po trzech kontrach używa Furii 6 razy zamiast 5. Przy odstępie 1550 ms tylko Rytmik utrzymuje serię. Pozostają próby na telefonach oraz porównanie czasu pokonania bossów z różnymi zestawami.

## Porównanie pojedynków

Test `districtDuels.test.ts` porównuje 81 walk na poziomie 20. Dla każdej kombinacji trzech bossów, trzech zestawów i trzech specjalizacji sprawdza trzy rytmy. Atak następuje co 500 ms, a co szósty odstęp wynosi 500, 1550 lub 1750 ms. Wszystkie przedmioty mają jednakowe statystyki. Model zakłada udaną kontrę przy pierwszym ataku po przekroczeniu progu i brak losowych krytyków.

| Pub Klatka 43 z Zestawem portowym | Rytmik | Falownik | Kontrujący |
|---|---:|---:|---:|
| Co 500 ms | 37 s | 37 s | 35 s |
| Przerwa 1550 ms | 42,5 s | 78 s | 76,95 s |
| Przerwa 1750 ms | 80 s | 79 s | 78,5 s |

Przy 1550 ms Rytmik zachowuje combo, bo jego okno to 1600 ms. Pozostałe style tracą serię po 1500 ms. Następna próba powinna uwzględnić zmienne odstępy, nietrafione uniki oraz Falę zachowaną na odsłonięcie bossa. Wynik symulacji nie mierzy szybkości telefonu.

## Próba zmiennego tempa

Kolejne 27 symulacji (108 łącznie) stosuje przerwy od 350 do 1750 ms i pomija drugą kontrę. W Klatce 43 z Zestawem portowym Rytmik kończy w 82 s, Falownik w 93 s, Kontrujący w 96 s. Przy równych odstępach 500 ms wygrywał Kontrujący. Zachowujemy obecne premie do próby z ręcznym wyborem momentu Fali.

Karta postaci porównuje zapisane A/B dla ciosu, automatycznego DPS, okna combo i bazowego odnowienia Fali z premiami. Komplet trzech tytułów przyznaje trofeum „Trójząb Szczecina”. Test mobilny sprawdza jego trwałość po odświeżeniu.

## Specjalizacje i mistrzostwo

Od poziomu 5 w karcie postaci dostępne są trzy style kampanii. Wybór zapisuje się w konfiguracjach A/B. Zmiana w trakcie walki czeka na pokonanie wroga. Daily przypomina o celu, a zdobyte tytuły i postęp pozostają po odrodzeniu.

| Styl | Premia | Wyzwanie | Tytuł |
|---|---|---|---|
| Rytmik | +100 ms do combo | Combo ×10 | Metronom Niebuszewa |
| Falownik | Odnowienie Fali krótsze o 3 s | 3 Fale podczas Furii | Władca Odry |
| Kontrujący | Kolejne kontry na jednym bossie skracają odnowienie Furii o 3, 2 i 1 s | 2 kontry na jednym bossie | Dyżurny od haka |

W kuźni od +5 każdy przedmiot ma jeden bezpłatny, wymienny grawerunek. Rytm daje +50 ms do combo, a Prąd skraca odnowienie Fali o 1 s. Premie założonych przedmiotów sumują się. Test mobilny jest w tools/campaign-mastery.mjs.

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
