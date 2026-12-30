# Kaczy Gang — jeden plan rozwoju kampanii

Ten dokument ustala kolejność prac. Starsze plany w tools/graphics zachowują szczegóły projektowe. Przy sprzecznościach obowiązuje poniższa kolejność. Najpierw telefon, potem kontrola na desktopie. Arena, trening i zmiany rankingu pozostają poza cyklem. Po etapach 1–9 przejdź do [finału planu](#final).

## Audyt i kierunek

Gracz ma zobaczyć zapowiedź ataku, odpowiedzieć w porę, zrozumieć wynik i wybrać ulepszenie do następnej walki. Miarą sukcesu jest samodzielny wybór kolejnego celu po bossie.

| Obszar | Stan w kodzie | Najważniejsza luka |
|---|---|---|
| Postać | campaignTalents.ts obsługuje poziomy 5, 12 i 20. Są specjalizacje, kuźnia i trzy zestawy. | Brakuje prostego porównania całych konfiguracji. |
| Nagrody | setRewards.ts wyznacza wybór po trzech wygranych dla Łasztowni, Rusałki i Klatki 43. | Odbiór nagrody i zebranie kompletu to dwa różne osiągnięcia. |
| Walka | mobile-combat.css przewiduje pola 44 px. GameState.round i nextMobIndex sterują rundą. | Potrzebny powtarzalny test jednoczesnego ostrzeżenia, combo i łupu. |
| Oprawa | WaveSceneReaction.tsx obsługuje dziesięć miejsc. renderer.ts korzysta ze średniego czasu klatki. | Średnia może ukryć przycięcia. Pilot Three.js wymaga porównania na sprzęcie. |

## Kolejka wydań

Każdy wiersz to oddzielna zmiana z testem odbioru. Budżety poniżej są celami do zmierzenia.

| Etap | Co wdrażamy | Kiedy uznajemy za gotowe |
|---|---|---|
| 1. Karta postaci | Rozdzielanie Siły, Zręczności i Witalności z podglądem ciosu, DPS, krytyka i okna combo. Cofnij i Zastosuj. | Podgląd nie wydaje punktów. Przekroczenie budżetu lub limitu odrzuca cały wybór. Po odświeżeniu zostają tylko zatwierdzone zmiany. |
| 2. UI i sterowanie | Test walki jedną ręką. Ostrzeżenie ma pierwszeństwo przed żartem i łupem. W poziomie sprawdzić boczny układ przycisków. | Jedno dotknięcie lub klawisz daje jedną akcję. Anulowany gest nie atakuje. HP, przeciwnik i pola 44 px pozostają dostępne przy dużym tekście i po obrocie. |
| 3. Silnik | Zapisać bazowy profil 30 s walki po rozgrzaniu. Mierzyć p95 klatki i opóźnienie dotyku. Przy spadkach ograniczać odbicia, potem cząstki. | Cel p95 do 20 ms przy 60 FPS lub 34 ms przy 30 FPS. Po 10 zmianach map liczba płócien nie rośnie. Ukrycie karty zatrzymuje renderowanie. |
| 4. Mechanika | Na Łasztowni związać cień haka z czasem kontry. Na Dworcu kasownik sygnalizuje drugi takt. Zegar walki steruje obrazem i trafieniem. | Test tuż przed, na granicy i po oknie reakcji. Jedna kontra zużywana raz. Offline nie przyznaje uników. Zmiana mapy kasuje akcję. |
| 5. Grafika | Filmowe 2,5D w Pixi. Po kontrze refleks na Odrze, po wygranej ukłon dźwigów i spóźnionej mewy. Porównać opcjonalny hak Three.js z Pixi na identycznym zapisie. | Jedna reakcja naraz. Statyczny wariant przy ograniczonym ruchu i awarii WebGL. Rozszerzać 3D tylko przy pogorszeniu startu, dotyku i p95 do 10% oraz spełnieniu etapu 3. |
| 6. Rozbudowa map | Dwie mapy na wydanie. Łucznicza i Klatka 43 dostają wspólny żart z domofonem. Potem Dworzec i Manhattan, Park i Szmaragdowe, Wieża i Zamek, Wały i Łasztownia. Każda para daje trop w Atlasie. | Każdy trop można odkryć dotykiem i klawiaturą bez przechwytywania ataku. Powtórka scenki nie wypłaca nagrody. |
| 7. RPG | Trzy konfiguracje postaci. Pokazać różnice i brakujące przedmioty przed zmianą. Zapamiętać identyfikatory, bez kopii łupów. | Sprzedany przedmiot nie wraca. Zmiana nie resetuje odnowień. Po 100 prób na styl i poziom 5, 12, 20, 35 porównać mediany czasu bossa, obrażeń i złota na minutę. Poprawić styl dominujący wszędzie o ponad 15%. |
| 8. Nagrody i grywalizacja | Po bossie jedna sugestia w kolejności dostępny łup, brakująca część, pieczątka, trop. Za zebranie trzech kompletów mewa wręcza paragon z Manhattanu i kosmetyczny ślad Fali. | Zapamiętać pierwszy komplet każdego zestawu, także po sprzedaży. Podwójny tap, wznowienie i odrodzenie nie powielają nagrody. Dzienny trop prowadzi do dostępnej mapy. |
| 9. Satysfakcja z gry | Natychmiastowy akcent trafienia, krótki dźwięk kontry, wyjątkowa animacja tylko za pierwszy komplet. Pokazać postęp do gwarantowanego wyboru. | Brak nakładających się komunikatów i kar za przerwę. Wyciszenie i ograniczenie ruchu zachowują pełną informację. W próbie 4 z 5 nowych graczy potrafi wskazać następny cel bez pomocy. |

## Odbiór i dalsze decyzje

- Dla każdej zmiany uruchomić npm test i npm run typecheck. Dla UI przejść w Playwright 320×568, 390×844, 844×390 i desktop. Sprawdzić dotyk, klawiaturę, ograniczony ruch, wznowienie i brak przewijania w poziomie.
- Dla zmian zapisu sprawdzić starą wersję, ponowną migrację, przerwany odbiór i konflikt dwóch urządzeń. Podczas gry źródłem jest localStorage. saveSync.ts wybiera cały zapis. Nie sumować złota ani przedmiotów.
- Przed rozszerzeniem 3D porównać ten sam scenariusz na iPhonie i słabszym Androidzie. Zapisać model, wersję, ustawienia i wyniki przed oraz po. Emulację raportować oddzielnie.
- Po kampanii osobno zaplanować Arenę i trening. Po konfiguracji OAuth zweryfikować zmianę kont, synchronizację i pojedynczy wpis rankingu na rundę.

Materiały źródłowe obejmują [RPG](tools/graphics/rpg-progression.md), [grafikę](tools/graphics/roadmap.md), [walkę](tools/graphics/szczecin-combat-plan.md) i [wcześniejsze wydania](tools/graphics/next-releases.md).

## Archiwum wcześniejszych prac i prób

- [x] **Usunąć Lovable.** Kod wykonawczy i zależności zostały zastąpione. Usunięto dwa pozostałe pliki robocze z katalogu narzędzia.
- [x] **Ukryć pliki środowiskowe.** Prawdziwe pliki `.env` i `.dev.vars` są ignorowane przez Git. W repozytorium jest wzór z pustymi wartościami.
- [x] **Przeprowadzić audyt bezpieczeństwa kodu i lockfile.** Usunięto trzy płatne trasy AI, zaktualizowano zależności i przejrzano lokalne definicje uprawnień do zapisów oraz rankingu. Obserwacje z audytu są poniżej.
- [x] **Ulepszyć UI i UX.** Zwiększono pole planszy na telefonie, zmniejszono sterowanie i usunięto osobny podgląd mapy z obu ekranów walki. Wskazówka strategii otwiera zakładkę Staty bez szukania jej na pasku.
- [x] **Ulepszyć mechanikę i silnik gry.** Dodano osobne okno podatności dla Zawiadowcy oraz podatność Opiekuna Rusałki. Automatyczne ulepszenia zmieniają auto-DPS także w symulacji offline.
- [x] **Rozbudować grywalizację.** Paszport Szczecina daje pieczątkę za pierwsze zwycięstwo w każdej z ośmiu stref i 300 złota za komplet. Paszport jest w Misjach i zachowuje się po odrodzeniu.
- [x] **Dopracować reakcje na nagrody.** Wygrana rundy, nowa pieczątka, legendarny łup oraz odebranie misji dają krótkie powiadomienia z istniejącą regulacją dźwięku i ruchu. Podsumowanie wyprawy pokazuje następny próg i nagrodę.
- [x] **Zastąpić funkcje AI lokalnymi regułami.** Trener i strateg korzystają z aktualnego zapisu. Galeria proponuje podpis ze strefy, poziomu i daty dodania zdjęcia.

### Odłożone na później

Po pracach graficznych wrócimy do czterech obszarów. Szczegółowe zadania są w [planie kolejnych wydań](#plan-kolejnych-wydań-kaczygangu--7-grudnia-2026).

- **Pierwsza sesja.** Obserwacja nowych graczy i poprawki w miejscu, w którym najczęściej przerywają grę.
- **Telefony.** Próby i pomiary na fizycznym iPhonie i Androidzie.
- **Konta i zapis.** Logowanie Google oraz sprawdzenie synchronizacji postępu na dwóch urządzeniach.
- **Ranking.** Migracje Supabase i sprawdzenie zapisu wyniku w Arenie rankingowej.

### Audyt bezpieczeństwa

- **Wysoki priorytet.** Pierwszy audyt wykazał zgłoszenia dla Vite, Zod i zależności pośrednich. Zaktualizowano Vite do 7.3.8, Zod do 4.6.7 oraz zgodne poprawki w lockfile. Usunięto zbędną wtyczkę Cloudflare Vite. Nitro nadal przygotowuje paczki dla Cloudflare i Vercel. [Audyt Bun](https://bun.com/docs/pm/cli/audit)
- **Wynik ponownego audytu.** Zależność esbuild w `@esbuild-kit/core-utils` przypięto do 0.28.1. Po czystej instalacji z `bun.lockb` Bun sprawdził 511 zależności bez zgłoszeń. Drizzle Kit wyeksportował schemat z użyciem zaktualizowanego narzędzia. [Komunikat bezpieczeństwa esbuild](https://github.com/advisories/GHSA-67mh-4wv8-2f99)
- **Historia konfiguracji.** Dawny plik `.env` zawiera identyfikator projektu, publiczny adres Supabase i klucze z prefiksem `sb_publishable_`. Obecnie plik jest ignorowany przez Git, a repozytorium śledzi wzór `.env.example`.
- **Średni priorytet.** Trzy trasy zewnętrznego AI przyjmowały żądania bez logowania. Zostały usunięte wraz z zależnościami SDK. Zrzuty, stan gry i strategia pozostają w przeglądarce przy użyciu nowych funkcji.
- **Do sprawdzenia na wdrożeniu.** Kod synchronizacji łączy identyfikator z sesji z RLS ograniczającym odczyt i zapis do własnego wiersza. Oficjalny ranking ma osobne tabele i zapis przez funkcję SQL dla zalogowanych. Weryfikacja dwóch kont na produkcji wymaga działającego logowania i wdrożonych migracji. Starszy ranking publiczny przechowuje także wyniki deklarowane przez klientów. Jego wyniki nie są zwycięstwami oficjalnej Areny.

## Szczecińskie areny i rozwój oprawy

### Wydanie lokalne z 8 grudnia 2026

W selektorze stref są trzy dodatkowe trasy. Dworzec Niebuszewo i pętla przy Orzeszkowej są dostępne od początku, Łasztownia od poziomu 5, a Zamek Książąt Pomorskich od poziomu 12. Wszystkie sześć szczecińskich lokacji ma realistyczną wizualizację, pełny kadr do powiększenia i opis miejsca. Grafiki powstały na potrzeby gry.

Atlas przy selektorze pokazuje miniatury szczecińskich lokacji, aktualną strefę oraz wymagane poziomy. Wybranie dostępnej karty uruchamia walkę w tej strefie.

Późne strefy mają własne panoramy. Od poziomu 22 dostępne jest Jezioro Szmaragdowe z odbiciami na wodzie, a od poziomu 35 ruiny Wieży Quistorpa ze światłem między drzewami. Starsze zapisy otwierają te same strefy pod nowymi nazwami. [Jezioro Szmaragdowe](https://visitszczecin.eu/pl/inne/65-jezioro-szmaragdowe) · [Wieża Quistorpa](https://visitszczecin.eu/pl/kultura/1229-wieza-quistorpa)

Rycerz Czarnodzioby i Król Kaczor mają własne portrety oraz efekty trafienia i porażki. W pulach łupu pojawiły się Pancerz Czarnodziobego, Szmaragd z Puszczy Bukowej, Korona z Wzgórza Arkony i Berło Króla Kaczora.

- **Niebuszewo.** Zawiadowca Piórko, Gołąb z pętli, czapka zawiadowcy i bilet z Orzeszkowej nawiązują do stacji i pętli tramwajowej. Na Łuczniczej można zdobyć brelok z pasztecikiem. [Fotografia dworca](https://polska-org.pl/10180989,foto.html) · [Pętla przy Orzeszkowej](https://www.mkm.szczecin.pl/encyklopedia/dworzecniebuszewo)
- **Łasztownia.** Pod trzema portowymi żurawiami Mechaniczny Dźwigozaur jest podatny na Złotą Falę od 75% HP wzwyż. Wśród łupów są hak i zawieszka z puszki paprykarza. [Łasztownia i Dźwigozaury](https://visitszczecin.eu/pl/rekreacja/372-lasztownia-i-dzwigozaury) · [Smaki Szczecina](https://visitszczecin.eu/sites/default/files/2025-06/Odkryj%20Szczecin_2025.pdf)
- **Zamek.** Na Dużym Dziedzińcu gracz spotyka Gryfa z Wieży Zegarowej. Złota Fala zadaje mu podwójne obrażenia przy 35% HP lub mniej. Oba progi uwzględniają aktualne maksymalne HP, również u pozłacanych bossów. [Zamek Książąt Pomorskich](https://zamek.szczecin.pl/o-zamku/)
- **Silnik.** Równoległe trasy tego samego poziomu mają wspólną skalę siły sprzętu. Symulacja offline grupuje sekundy do śmierci celu albo wygaśnięcia Wiru. Po zabiciu przeciwnika uwzględnia nowo założony sprzęt. Na Arenie kombinacja co pięć trafień dodaje obrażenia jednego bazowego uderzenia, maksymalnie trzech. Jeden atak liczy się jako jedno kliknięcie.

### Wcześniejszy plan i dalsze etapy

Gracz zaczyna nad Odrą, odkrywa park nad Rusałką i przenosi walkę na Niebuszewo. Na Łuczniczej obok tabliczki „Łucznicza 43” siedzi fikcyjna postać z kuflem piwa. Kolejne etapy rozwijają tę trasę od pierwszej walki po tygodniowe wyprawy.

| Etap | Co zobaczy gracz | Jak sprawdzić efekt |
| --- | --- | --- |
| 1. Trzy miejsca w grze · wdrożone lokalnie | Wały Chrobrego od poziomu 1, Park Kasprowicza od poziomu 5 i ul. Łucznicza od poziomu 12. Każde miejsce ma własną ilustrację na ekranie głównym i Arenie. | Sprawdzić dostępność stref na kolejnych poziomach, powrót ze starszego zapisu i zgodność scenerii na obu ekranach. |
| 2. Czytelność walki na telefonie · poprawiony układ | Na wąskim i niskim ekranie karta mapy ma kompaktową miniaturę, którą można powiększyć. Przycisk ataku jest tuż pod HP, a liczby obrażeń są widoczne na tle przeciwnika. | Na fizycznym iPhonie i Androidzie zmierzyć zimny start oraz czas od dotknięcia do trafienia na tym samym urządzeniu. |
| 3. Bossowie szczecińskich aren · wdrożone lokalnie | Strażnik Nabrzeża, Opiekun Rusałki i Łucznik z Niebuszewa mają własne portrety, reakcje na trafienie i animacje porażki. Okno łupu otwiera się z krótką pauzą po walce. Przy ograniczonym ruchu łup otwiera się od razu. | Sprawdzić portrety i efekty na obu ekranach walki oraz zgodność nagród online i offline. |
| 4. Powroty na miejski szlak · wdrożone lokalnie | Za 1., 3. i 8. wygraną rundę gracz zdobywa pocztówki Dworca Niebuszewo, Łuczniczej i Wałów Chrobrego. Zaliczają się rundy z dowolnej strefy, także offline. Zdobyte pocztówki można przeglądać na całym ekranie przyciskami lub strzałkami klawiatury. | Zapis, zmiana tygodnia i odrodzenie zachowują album. Każdy próg wypłaca złoto raz w danym tygodniu. Zamknięcie podglądu przywraca fokus miniaturze, z której został otwarty. |

Ilustracje nawiązują do prawdziwych miejsc. Pierwowzorami są tarasy nad Odrą, mostek w Parku Kasprowicza oraz zabudowa mieszkaniowa Niebuszewa. [Wały Chrobrego](https://visitszczecin.eu/pl/kultura/80-waly-chrobrego) · [Mostek nad Rusałką](https://visitszczecin.eu/pl/inne/73-mostek-nad-rusalka) · [Okolice ul. Łuczniczej w zbiorach Książnicy Pomorskiej](https://zbc.ksiaznica.szczecin.pl/publication/55229)

## Plan kolejnych wydań Kaczygangu — 7 grudnia 2026

Celem jest doprowadzenie nowego gracza do pierwszego bossa, pokazanie mu wartości zdobytego sprzętu i danie mu konkretnego celu na następną sesję. Gra ma już dzienne misje, tygodniową wyprawę z nagrodami po 1., 3. i 8. rundzie oraz podsumowanie offline. Kolejne wydania powinny wykorzystać te mechaniki i sprawdzić, gdzie gracze przerywają zabawę.

### Punkt wznowienia

- Po zamknięciu planu graficznego dodano powtarzalną próbę Playwright `tools/first-session.mjs`. Na świeżym zapisie, przy szerokości 320 px i ustalonym losowaniu skrypt założył łup po drugim ataku, użył Furii raz i wygrał rundę po 25 atakach na stronie głównej i 16 na Arenie. Oba przebiegi otworzyły Dworzec Niebuszewo bez zmiany salda złota i licznika wygranych podczas podróży. Szybkie działania automatu i jedno ziarno losowania pozwalają wykrywać regresje ścieżki, ale nie są pomiarem tempa nowych graczy.
- Aby powtórzyć próbę, uruchom lokalny podgląd gry i wykonaj `node tools/first-session.mjs` z dostępnym `playwright-core`. Domyślny adres to `http://127.0.0.1:4173`. Zmienne `KACZY_TEST_URL` i `GRAPHICS_BROWSER_PATH` pozwalają wskazać inny adres i lokalny Chromium lub Edge.

- Pomiar czasu działa na ekranie głównym i Arenie. Ostatnia weryfikacja obejmowała 54 testy i kontrolę typów.
- Trzy pary prób w Edge przy szerokości 390 px zaczynały od świeżego zapisu. Bez zakładania sprzętu i używania Furii skrypt wykonał 267, 282 i 292 ataki. Gdy zakładał wskazany sprzęt i używał dostępnej Furii, wykonał 132, 132 i 58 ataków. Skrypt wykonywał jedną akcję na 250 ms symulowanego czasu i odkładał łup z okna do plecaka. Tempo gry z udziałem nowych graczy nadal wymaga obserwacji.
- Okno łupu porównuje obrażenia kliknięcia lub auto-DPS przed i po założeniu. Podsumowanie offline wskazuje jeden kolejny cel. Oba zachowania sprawdzono w Edge.

### 1. Ustalić punkt odniesienia

- [x] Objąć pomiarem aktywnej sesji ekran główny i Arenę. Test w Edge potwierdził ciągły pomiar po zmianie trasy, pominięcie czasu w tle i wznowienie pomiaru po powrocie.
- [ ] W próbie z nowymi graczami śledzić pierwszą walkę, pierwszego bossa, założenie lub ulepszenie przedmiotu i odkrycie następnej nagrody. Zapisać czas oraz miejsce przerwania gry.
  - Scenariusz obserwacji: otwórz grę ze świeżym zapisem i poproś gracza, żeby zagrał po swojemu. Zanotuj urządzenie i czas do pierwszego ataku, wyposażenia łupu, pokonania bossa i wskazania następnego celu. Jeśli gracz się zatrzyma, zanotuj ostatni krok oraz to, czego szukał lub czego się spodziewał. Porównaj powtarzające się trudności przed zmianą tempa walki.
- [x] Powtórzyć ścieżkę od świeżego zapisu w Playwright przy szerokości 320 px. Przy ustalonym losowaniu skrypt założył pierwszy przedmiot po 15 atakach, użył Furii dwa razy, wygrał rundę po 137 atakach i przeszedł do Dworca Niebuszewo. To próba automatyczna, więc punkt o obserwacji graczy pozostaje otwarty.
- **Odbiór.** Przejście na Arenę nie gubi ani nie dubluje aktywnych minut. Dla każdej badanej sesji da się wskazać ostatni osiągnięty krok. Obecne zdarzenia są lokalne. Pomiar powrotów całej populacji w 1. i 7. dniu wymaga osobnej decyzji o zbieraniu danych.

### 2. Dopracować drogę od pierwszego bossa do kolejnej sesji

- [ ] Na podstawie obserwacji z etapu 1 poprawić najczęstsze miejsce rezygnacji. Jeśli problem występuje przed bossem, sprawdzić tempo rundy.
- [x] Pokazać w oknie łupu wpływ przedmiotu na obrażenia lub DPS i umożliwić jego założenie jednym ruchem.
- [x] Pokazać w łupie i plecaku zmianę łącznych obrażeń lub automatycznego DPS. Po założeniu przedmiotu wyświetlić potwierdzenie i przenieść fokus z powrotem do przycisku ataku.
- [x] Po powrocie z trybu offline wskazać jeden osiągalny cel wynikający z zapisu. Najpierw pokazać gotową nagrodę dzienną, następnie najbliższy próg wyprawy lub kolejnego bossa.
- [x] Gdy nagroda dzienna jest gotowa, pokazać w podsumowaniu offline przycisk otwierający zakładkę Misje z obu ekranów walki.
- [x] Po przerwie ponad 30 sekund przed pierwszą wygraną pokazać cel również graczowi bez automatycznych obrażeń. Komunikat nie przyznaje nagród. Gotowa misja ma pierwszeństwo, w innych przypadkach gra wskazuje brakujące punkty lub czekającego bossa. W Chromium i WebKit przy 320 × 480 px sprawdzono przejście do misji, fokus na ataku i brak powtórnego okna po odświeżeniu.
- [x] Po pierwszym bossie pokazać dostępną pieczątkę także po zamknięciu wyniku i przy powrocie z przerwy. Skrót przenosi do odpowiedniej strefy, po czym podpowiedź wskazuje walkę z jej bossem. Playwright w Chromium i WebKit przy 320 × 480 px potwierdził obie trasy oraz zachowanie złota, XP i liczby rund po podróży.
- [x] Po kolejnej pieczątce pokazać, ile brakuje do nagrody wyprawy. W wyniku rundy wyróżnić doliczone złoto i nową pocztówkę. W Playwright przy 320 × 480 px sprawdzono drugą pieczątkę, wypłatę 80 złota po trzecim bossie, pocztówkę w albumie i brak ponownej wypłaty po odświeżeniu. Chromium i WebKit przeszły także próbę krytyka z ograniczonym ruchem i pojedynczego ataku bez przypadkowego użycia umiejętności.
- [x] Po ósmej rundzie pokazać finał wyprawy, sumę tygodniowych nagród, następny poniedziałek i skrót do albumu. Playwright przy 320 × 480 px potwierdził doliczenie 160 złota w ostatniej rundzie, podsumowanie 280 złota i przeglądanie pocztówek. W symulowany poniedziałek licznik wyprawy wrócił do zera, a saldo i trzy pocztówki pozostały w zapisie. Próbę wykonano w Chromium na ekranie głównym i w WebKit na Arenie.
- [x] Po ukończeniu wyprawy wskazać następny cel w paszporcie, jeśli brakuje pieczątki. Skrót w finale pokazuje nazwę strefy, przewija do paszportu i przenosi fokus. Playwright w Chromium i WebKit potwierdził przejście przy 320 × 480 px.
- [x] Połączyć podsumowanie tygodniowej wyprawy na Arenie z albumem i kolejnym progiem nagrody w zakładce Misje. Dodać powrót z Misji do przycisku ataku.
- [x] Pokazać przed pierwszym bossem krótką wskazówkę o użyciu Furii Dzioba lub przycisk założenia przedmiotu, który poprawia statystyki. Oba ekrany walki przeszły próbę w Edge przy szerokości 320 px.
- [x] Wyjaśnić na pasku pierwszej rundy, ile punktów daje zwykły przeciwnik. Wskazówka sprzętu pokazuje realne obrażenia lub DPS przed i po założeniu. Karta wyniku wskazuje kolejną pieczątkę, a wyprawa podaje liczbę rund do nagrody. W Edge przy szerokości 320 px sprawdzono wskazówkę z powiększonym tekstem, założenie broni jednym stuknięciem i ponowne przejście od świeżego zapisu do Dworca Niebuszewo.
- [x] Zapowiedzieć gwarantowany sprzęt przy pierwszym bossie. Gdy gracz po pierwszej wygranej nadal nie ma założonego sprzętu, pokazać przycisk założenia lepszego przedmiotu z plecaka. W Chromium i WebKit przy 320 × 480 px sprawdzono oba ekrany walki, zamknięcie wyniku, odświeżenie, założenie sprzętu, powrót fokusu na atak i podróż po pieczątkę.
- **Odbiór.** Nowy gracz potrafi samodzielnie pokonać bossa, ocenić łup i wskazać następny cel. Ponowne otwarcie podsumowania nie wypłaca nagrody drugi raz. Porównać przebieg pierwszej sesji z próbą bazową.

### 3. Sprawdzić mobilną rozgrywkę na urządzeniach

- [x] Sprawdzić powiększony tekst i obrót w emulacji Edge. Profile iPhone 13 i Pixel 7 przeszły od walki z bossem przez założenie i ulepszenie przedmiotu do kolejnego ataku. Przy wysokości 320 px okno łupu miało 296 px wysokości i mieściło się na ekranie.
- [x] Dodać dwukolumnową Arenę w poziomie. Przy 780 × 320 px w Edge przeciwnik, HP, Atakuj i umiejętności mieszczą się bez przewijania także podczas walki z Gryfem. Sprawdzono okno łupu, założenie przedmiotu, kolejny atak i obrót do pionu.
- [x] Zmniejszyć rozmiar portretów na obu ekranach walki. Wersje WebP zachowują przezroczystość i mają rozdzielczość wystarczającą dla czterokrotnej gęstości pikseli przy obecnym rozmiarze w interfejsie. Łącznie pliki zmalały z 2,28 MB do 420 kB.
- [x] Wyłączyć pracę paska umiejętności w spoczynku i po ukryciu karty. W sekundowej próbie Edge z czterokrotnym ograniczeniem CPU pasek w spoczynku planował 15 klatek przed zmianą i 0 po niej. Po pokazaniu karty odliczanie uwzględnia czas, który upłynął w tle.
- [x] Dobrać mniejsze obrazy szczecińskich map do wąskiego ekranu. Miniatura i tło na ekranie 390 px o gęstości 3× mają 320 i 960 px, a powiększona panorama ma 1280 px. Para plików do widoku walki jest o 60–61% lżejsza we wszystkich sześciu lokacjach.
- [x] Dodać mniejsze warianty portretu przywódcy i odroczyć pobieranie interfejsu rankingu do otwarcia zakładki. Portret przy 390 px i gęstości 3× waży 37 kB zamiast 329 kB.
- [x] Ładować panel statystyk i ustawień po otwarciu zakładki Staty. Pliki JavaScript wskazane przez manifest startowy ekranu głównego zmalały z 960 do 888 kB, po gzip z 294 do 274 kB. W Edge sprawdzono pierwszy atak przed pobraniem panelu oraz zapis ustawienia po jego otwarciu.
- [x] Wstrzymać animacje tła przy otwartym oknie i w ukrytej karcie przeglądarki. W Edge sprawdzono wstrzymanie i wznowienie tła pod panoramą, atlasem oraz oknem łupu.
- [x] Wstrzymać aktywny czas gry w tle i rozliczać automatyczną walkę po wznowieniu do 8 godzin. Po przerwie do 30 sekund gra wraca bez nowego okna. W WebKit i Edge sprawdzono na obu ekranach walki symulowane ukrycie karty, pojedynczą nagrodę za bossa i wznowienie licznika mimo powtórzonych zdarzeń.
- [ ] Przejść ścieżkę walka → boss → łup → ulepszenie → powrót do walki w Safari na iPhonie i w Chrome na Androidzie. Uwzględnić powiększony tekst, obrót telefonu oraz wznowienie po zablokowaniu ekranu.
- [x] Sprawdzić systemowe uśpienie i wznowienie w Chrome 149 na emulatorze Pixel 4a. Na ekranie głównym i Arenie pojedyncze dotknięcie dało jeden atak. Licznik aktywnej gry nie zmienił się pomiędzy zdarzeniami ukrycia i pokazania karty przez około 5 sekund. Po wznowieniu naliczono automatyczne obrażenia, również przy powtórzonych zdarzeniach widoczności na Arenie.
- [x] Powiększyć mobilną planszę, uprościć nagłówek i sterowanie oraz reagować na dotyk przed zdarzeniem click. Edge i WebKit na obu ekranach zaliczyły po 10 naprzemiennych stuknięć, przewijanie bez ataku i próbę z ograniczeniem ruchu.
- [x] Zmierzyć dodanie liczby obrażeń do DOM w Edge (Pixel 5, procesor spowolniony 4×, Łucznicza, mediana 7 prób). Ostatni pomiar przed i po przebudowie dał 110 → 78 ms na ekranie głównym i 91 → 71 ms na Arenie. Czas do następnej klatki wyniósł odpowiednio 132 → 125 ms i 119 → 105 ms. Wyniki emulacji zależą od obciążenia komputera.
- [ ] Zmierzyć zimny start i czas od dotknięcia do widocznego trafienia na słabszym urządzeniu. Wykresy i galeria już ładują się na żądanie. Kolejną optymalizację wybrać na podstawie pomiaru pobierania grafik i renderowania animacji.
- [x] W lokalnej emulacji Pixel 5 w Edge wyłączyć cache i ograniczyć CPU 4×. Na Łuczniczej po optymalizacji ekran główny pominął 37 kB grafiki przywódcy. Arena odracza 90 kB portretu bohatera, gdy panel jest poza ekranem. Przy siedmiu atakach na ekran mediana do klatki po aktualizacji obrażeń wyniosła 98 → 93 ms i 88 → 73 ms. Pojedyncze zimne starty do wyświetlenia strefy z zapisu wyniosły 3,33 → 4,03 s i 1,92 → 1,54 s. Pomiar startu wymaga powtórzeń na urządzeniu.
- [x] Powtórzyć test w Playwright na lokalnym podglądzie. Pięć startów na ekran, wyłączony cache, Edge z profilem Pixel 5 i ograniczeniem CPU 4×. Mediana do zdekodowania panoramy Łuczniczej wyniosła 2,67 s na ekranie głównym i 2,29 s na Arenie. Mediana od pierwszego dotknięcia do klatki po aktualizacji obrażeń wyniosła 200 ms i 128 ms. W WebKit po obrocie aktywna strefa pozostała widoczna przy 780, 568 i 320 px na obu ekranach.
- [x] Zachować wskaźnik obrażeń po pokonaniu przeciwnika i pominąć animację ukrytego przywódcy na mapach Szczecina. W Playwright sprawdzić kończące trafienie na obu ekranach w Chromium i WebKit, także z ograniczonym ruchem.
- [x] Dokończyć pomiar po poprawce kończącego trafienia. Chromium dostarczone z Playwrightem, profil Pixel 5 (393 × 851 px), wyłączony cache, CPU spowolnione 4×, lokalny podgląd. Pięć niezależnych kontekstów na ekran. Mediany do zdekodowania panoramy z zapisu to 2,71 s na ekranie głównym i 2,33 s na Arenie. Od pierwszego dotknięcia do klatki po aktualizacji obrażeń to 265 ms i 209 ms. Poprzedni pomiar korzystał z Edge, więc zestawienie służy jako punkt odniesienia do kolejnych pomiarów w tym samym Chromium.
- **Odbiór.** Cała ścieżka działa bez zasłoniętych przycisków i poziomego przewijania. Wynik przed optymalizacją i po niej pochodzi z tego samego urządzenia i scenariusza.

### Odbiór lokalny UI/UX

- [x] Powtórzyć w Playwright pierwszą sesję przy 320 px, powrót przed bossem i po nim, podróż po pieczątkę, finał wyprawy, przejście do paszportu i reset tygodnia z zachowaniem albumu i salda. Scenariusze powrotu i wyprawy zaliczono w Chromium i WebKit.
- [x] Skorygować położenie aktywnej strefy po zmianie rozmiaru okna w WebKit. Przy powiększonym tekście przeszły trzy serie zmian między 780 × 320, 568 × 320 i 320 × 568 px na każdym ekranie walki.
- [x] Utrzymać przewinięcie atlasu także wtedy, gdy WebKit przywraca pozycję przewijania już po zmianie rozmiaru. Własne przewijanie gracza przerywa automatyczne centrowanie.
- [x] Uruchomić kontrolę typów, 95 testów i kompilację produkcyjną po korekcie atlasu.
- [x] Dopasować plik postaci przy Łuczniczej 43 do rozmiaru na ekranie i obniżyć priorytet jego pobierania. Profil Pixel 5 w Chromium pobiera 28 kB zamiast 59 kB na obu ekranach walki. Na lokalnym podglądzie, przy trzech zimnych startach na ekran, CPU ograniczonym czterokrotnie, opóźnieniu 80 ms i pobieraniu 200 kB/s, mediana do zdekodowania panoramy wyniosła 4,10 → 3,96 s na ekranie głównym i 4,21 → 4,01 s na Arenie.
- [x] Naprawić otwieranie starszych zapisów bez indeksu przeciwnika i dobicie bossa po wcześniejszym trafieniu. Playwright sprawdził pięć progów dostępu w atlasie, zachowanie złota i wybranej strefy po odświeżeniu oraz lokalny odbiór panoram, portretów i nagród bossów.
- Obserwacja nowych graczy oraz odbiór i pomiary na fizycznych telefonach pozostają otwarte. Zmiany tempa pierwszej rundy zależą od wyników obserwacji.

### 4. Domknąć konta, synchronizację i wydania

- [ ] Po uzupełnieniu sekretu Google OAuth w Supabase wykonać próbę na dwóch urządzeniach. Zagrać offline, równolegle zdobyć postęp na drugim urządzeniu, połączyć pierwsze i zmienić konto podczas synchronizacji.
- [ ] Sprawdzić na dwóch urządzeniach zachowanie całego zapisu, złota, ekwipunku i premii tygodniowej.
- [x] Sprawdzić testem regresji powrót offline z niedzieli na poniedziałek. Runda trafia do nowego tygodnia, a ponowne wczytanie zachowuje saldo.
- [x] Sprawdzić testem regresji zmianę konta podczas odczytu. Spóźniona odpowiedź poprzedniej sesji zostaje odrzucona, a zapis używa identyfikatora aktualnej sesji.
- [x] Dodać workflow GitHub Actions do automatycznej instalacji z `bun.lockb`, kontroli typów, testów i buildu Cloudflare.
- [x] Potwierdzić pierwszy przebieg workflow w GitHub Actions po podłączeniu repozytorium. [Udany przebieg dla wydania 3c3168e](https://github.com/kaczy-dev/kaczka/actions/runs/48224934350)
- **Odbiór.** Czysta kopia projektu buduje się powtarzalnie. Oba urządzenia wybierają oczekiwany zapis według reguł z `saveSync.ts`. Każde konto widzi swój postęp. Ten etap może ruszyć równolegle po udostępnieniu konfiguracji.

### 5. Rozbudować zawartość i ustalić zasady rankingu

- [x] Dodać pozłacanego bossa w co trzeciej rundzie. Wariant ma o 50% więcej HP i daje dwa razy więcej złota. Testy reducera potwierdziły pojawienie się bossa, zachowanie wariantu po odczytaniu zapisu i zgodność nagrody online i offline.
- [x] Wprowadzić wspólny próg 1000 pkt. Obowiązuje w Arenie rankingowej, a wcześniejsze zwycięstwa pozostają w statystykach gry. Filtr tygodnia w Arenie liczy zwycięstwa od poniedziałku o 00:00 UTC.
- [x] Sprawdzić migracje i ranking na lokalnej bazie PostgreSQL. Ponowienie ataku kończącego rundę nie dodaje zwycięstwa. Ręczne zgłoszenie sumy zwykłych rund nie trafia do tabeli Areny.
- [x] Dodać osobną Arenę rankingową online z progiem 1000 pkt i stałymi obrażeniami. Serwer przechowuje stan walki i zapisuje po jednym zwycięstwie dla każdej rundy. Oficjalna tabela pokazuje tylko te zwycięstwa.
- [ ] Zastosować migracje do `0004_verified_ranked_arena.sql` włącznie w Supabase przed publikacją klienta. Potwierdzić logowanie Google z przekierowaniem do Areny oraz wynik na dwóch urządzeniach. Polecenie `bun run db:migrate` korzysta z `DATABASE_URL` po stronie serwera.
- **Odbiór potwierdzania.** Powtórzenie akcji i równoległa gra na dwóch urządzeniach dają najwyżej jedno zwycięstwo dla tej samej rundy. Po wznowieniu połączenia serwer odtwarza ostatni zapisany stan tej sesji. Zmiana licznika w zwykłym zapisie i ponowne przesłanie go do chmury nie zmieniają oficjalnego wyniku.
- **Odbiór.** Gracz rozpoznaje cechę bossa i skutek zwycięstwa. Każdy porównywany wynik ma jawne zasady, a ponowienie zgłoszenia nie zwiększa wyniku.

### Otwarte próby i wdrożenie

1. Obserwacja pierwszej sesji nowych graczy. Po pierwszym bossie sprawdzić, czy gracz potrafi wskazać następny cel. Zapisać czas, miejsce przerwania i to, czy skorzystał z podpowiedzi.
2. Próba na fizycznym iPhonie i Androidzie. Porównać zimny start i czas od dotknięcia do trafienia na tym samym telefonie. Sprawdzić obrót, powiększony tekst i wznowienie po zablokowaniu ekranu.
3. Pierwszy workflow na `main` zakończył się pomyślnie. Zmiany po wydaniu `3c3168e` mają lokalną weryfikację.
4. Wdrożenie migracji Supabase i próba dwóch urządzeń. Ostatni zapisany odczyt gotowości zwrócił `400 missing OAuth secret` dla Google OAuth oraz `404 PGRST202` dla funkcji `ranked_arena_standings`. Po uzupełnieniu konfiguracji sprawdzić zapis online i offline, zmianę konta, powrót do `/ranked` i potwierdzony wynik Areny.

### Protokół próby pierwszej sesji i telefonu

Automatyczna próba na świeżym zapisie doprowadziła do pierwszego zwycięstwa po 88 atakach i dwóch użyciach Furii. Skrypt założył pierwszy przedmiot po 15. ataku, przeznaczał 250 ms symulowanego czasu na krok i po walce odnalazł pocztówkę Dworca Niebuszewo w wyprawie. Przebieg nie dostarcza danych o rezygnacji nowych graczy.

| Profil Edge | Zimny start do inicjalizacji zapisu | Dotyk do klatki po aktualizacji obrażeń |
| --- | --- | --- |
| iPhone 13 | 9,44 s | 146 ms |
| Pixel 7 | 9,41 s | 112 ms |

Mediany z trzech uruchomień lokalnego buildu produkcyjnego na każdy profil. Edge pracował z wyłączoną pamięcią podręczną, CPU ograniczonym czterokrotnie, opóźnieniem sieci 80 ms i pobieraniem 200 kB/s. Lokalny serwer przesyłał pliki bez kompresji HTTP. Pomiar reakcji obejmuje dwie klatki od dodania liczby obrażeń do DOM.

#### Powtórzenie pomiarów lokalnych

| Widok w profilu Pixel 7 | Zimny start do inicjalizacji zapisu | Dotyk do klatki po aktualizacji obrażeń |
| --- | --- | --- |
| Ekran główny | 3,02 s (2,85–3,35 s) | 188 ms (164–238 ms) |
| Arena | 2,64 s (2,35–2,81 s) | 147 ms (131–163 ms) |

Pięć prób na widok w Edge 159, każda w świeżym kontekście. CPU ograniczone czterokrotnie, cache wyłączony, sieć 80 ms i 200 kB/s. Żądania spoza lokalnego podglądu były blokowane, dlatego powyższych czasów nie porównujemy bezpośrednio z wcześniejszą serią, która ich nie blokowała. Jedno stuknięcie wywołało jeden zarejestrowany atak we wszystkich dziesięciu próbach.

Playwright powtórzył pełną pierwszą sesję w Edge i WebKit przy szerokościach 320, 375 i 390 px. Wszystkie sześć prób doprowadziło do pokonania bossa i przejścia przyciskiem „Walcz tam” na Dworzec Niebuszewo. Do bossa wykonano 75–158 ręcznych ataków i użyto Furii 2–5 razy. Pierwsze założenie łupu przypadło po 3–158 atakach, w jednym przebiegu dopiero po ataku kończącym rundę. Przebiegi używały trzech ustalonych początkowych ziaren losowości i kroku 250 ms zegara symulowanego. Z obserwacją graczy pozostaje sprawdzić, czy późny pierwszy łup wpływa na decyzję o kontynuowaniu.

Chrome 149 w emulatorze Androida Pixel 4a zarejestrował po jednym ataku na dotknięcie w dwóch pojedynczych próbach ekranu głównego. Obie serie zakończyły się przed zebraniem powtórzeń. Pierwszą przerwał błąd otwarcia kolejnej karty, a w drugiej emulator uległ rozłączeniu w trakcie pomiaru. Mediany dla tego środowiska pozostają otwarte. Komputer nie wykrył podłączonych fizycznych telefonów.

- **Pierwsza sesja.** Zacząć w osobnym profilu przeglądarki z pustym zapisem. Poprosić o rozpoczęcie gry i pozwolić grać samodzielnie. Zanotować czas pierwszego ataku, pierwszego pokonanego bossa, założenia lub ulepszenia łupu oraz chwilę zakończenia sesji. Po walce zapytać „Co zrobiłbyś dalej?” i zapisać odpowiedź gracza.
- **Zimny start.** Na każdym telefonie zanotować model, wersję przeglądarki i rodzaj połączenia. W osobnym profilu wykonać trzy niezależne wejścia bez zapisanych zasobów. Porównać medianę od rozpoczęcia ładowania do pierwszej widocznej reakcji na atak.
- **Reakcja na dotyk.** Nagrać ekran z widocznym momentem dotknięcia lub sfilmować ekran wraz z palcem drugim urządzeniem. Policzyć klatki do pierwszej widocznej liczby obrażeń, podać klatkaż i medianę z co najmniej trzech trafień. Powtórzyć walkę, odbiór łupu i kolejny atak w pionie, po obrocie i po wybudzeniu telefonu.

## Dotychczasowe prace i wcześniejsze ustalenia

- [x] Dodać sekwencję animacji bohatera, efekt trafienia i śmierć przeciwnika.
- [x] Urealnić i pokazać statystykę legendarnych dropów na 1000 walk.
- [x] Rozbudować Staty o wykresy 2D i animowany postęp osiągnięć.
- [x] Dodać testy mechaniki dropu i pełnego cyklu nagród.
- [x] Zweryfikować cały cykl gry w podglądzie na mobile i desktopie.
- [x] Ekran podsumowania nagród z wyzwań tygodniowych/sezonowych.
- [x] Przypomnienia 1 dzień i 1 godzinę przed końcem wyzwań.
- [x] Płatna zmiana jednego aktywnego wyzwania.

- [x] Toasty postępu wyzwań 50%/100% (weryfikacja)
- [x] Historia wyzwań: ukończone tygodnie/sezony i odebrane nagrody
- [x] Automatyczny zapis zdarzeń (także dropy offline) — zweryfikowane w grze
- [x] Zapis postępu w chmurze (logowanie Google, scalanie local↔cloud) — test z prawdziwym kontem czeka na pierwsze logowanie
- [x] Rundy: próg punktów (domyślnie 1000) w ustawieniach, boss po progu, licznik wygranych
- [x] Profil gracza (nick + awatar) z logowaniem Google, ranking zweryfikowanych graczy
- [x] Ranking: kategoria „Wygrane rundy”
- [x] Wariant „gang”: nowy wygląd sceny, warstwowe efekty, test na telefonie
- [x] Porada AI o rozwoju kaczki na podstawie opisu stylu walki
- [x] Eksport statystyk walk, dropów i osiągnięć do CSV
- [x] Suwaki głośności: muzyka, efekty walki, powiadomienia

<a id="final"></a>

## 10. Szczecin po godzinach — do wykonania na samym końcu

Po etapach 1–9 połączyć Atlas, „Rozejrzyj się”, spacer 3D i szlaki w jedną przygodę. Przykład pierwszej wizyty: na Dworcu gracz znajduje skasowany bilet, porównuje numer z domofonem przy Łuczniczej i wybiera, czy iść za mewą, czy zapytać barmana. Obie drogi dają wskazówkę i inną puentę. Powrót do kampanii zajmuje jedno dotknięcie.

### Kolejność wdrożenia

- [ ] **10.1. Jeden zapis odkryć.** Zinwentaryzować CityDiscovery, ZoneAtlas, StreetWalk, QuayWalk, cityTrails i Szlak Tropiciela. Wspólne identyfikatory miejsc, tropów i nagród. Przenieść dotychczasowe 22 fanty, pieczątki, pocztówki i postęp bez utraty kolekcji ani ponownej wypłaty. Sprawdzić dwukrotną migrację.
- [ ] **10.2. Przebudować „Rozejrzyj się”.** Przed wejściem pokazać liczbę nieodkrytych śladów i możliwy łup. W scenie dać jeden krótki cel, np. odnaleźć właściwy domofon po dźwięku lub wzorze migania. Po trafieniu odegrać reakcję mieszkańca i odsłonić fragment opowieści. Podpowiedź na żądanie najpierw wskazuje okolicę, potem obiekt. Dostępna lista tekstowa, dotyk 44 px, brak limitu czasu i przypadkowych ataków. Po zebraniu wszystkiego zaproponować najbliższy brakujący fant.
- [ ] **10.3. Atlas jako mapa wypraw.** Widoki mapy i listy, filtry „Nieodkryte”, „Do odbioru” i „Blisko końca”. Przypinanie celu na planszy, wznowienie od ostatniego przystanku, podgląd nagrody i warunku odblokowania. Zachować filtr, pozycję i aktywny trop po powrocie. Zablokowane miejsce ma dostępną alternatywę.
- [ ] **10.4. Przebudować spacer 3D.** Krótkie odcinki z wyborem drogi, poruszającymi się mieszkańcami i przedmiotami do obejrzenia. Pilot na Łuczniczej 43, 41 i 39, potem Łasztownia. Przeciągnięcie obraca kamerę, tap wybiera punkt, przycisk centruje widok. Ładować 3D dopiero po wejściu. Przy słabszej wydajności lub utracie WebGL przejść do panoramy 2,5D z tym samym postępem i nagrodami.
- [ ] **10.5. Przebudować wszystkie szlaki.** Każdy dostaje odrębną zagadkę, wybór i finał do powtórzenia. „Tajemnica spod Łuczniczej 43” łączy bilet, domofon i mostek. „Światła nad Odrą” wymagają odtworzenia sygnału dźwigów. „Dwa leśne tropy” pozwalają dopasować szkic wieży do odbicia w jeziorze. „Od straganu do Klatki 43” prowadzi śladem paragonu i zaginionego kufla. Tygodniowy Szlak Tropiciela łączy dostępne przystanki w zmienną trasę z wyborem kolejności. Zapewnić wariant bez rozpoznawania kolorów, dźwięku i presji czasu.
- [ ] **10.6. System zdobywania „Gablotka Gangu”.** Gracz wybiera pamiątkę, np. neon 43, ślad Fali lub ramkę profilu. Atlas wskazuje trzy konkretne części i miejsca ich zdobycia. Pierwsze odkrycie daje gwarantowaną część. Powtórki dają znaczek za pierwszy ukończony dodatkowy trop dnia. Trzy znaczki można wymienić na wybraną brakującą część. Pokazać postęp, historię odbiorów i podgląd wyposażenia. Komplet uruchamia scenkę, np. mewę wystawiającą mandat za parkowanie na ławce.
- [ ] **10.7. Codzienne logowanie „Bilet na siedem wizyt”.** Pierwsze wejście dnia daje stempel automatycznie, również gościom. Po 1., 3., 5. i 7. wizycie odpowiednio znaczek, wybór tropu z premią, wybrana część i unikalny kosmetyk z animowaną pocztówką. Pokaż wszystkie progi z góry. Przerwa zachowuje postęp. Kolejny bilet wybiera inny motyw dzielnicy. Bez obowiązkowego okna przy starcie i bez resetowania istniejących serii misji.

### Warunki odbioru finału

- [ ] Jeden stempel na dzień według Europe/Warsaw. Przetestować zmianę czasu, północ, przerwę, tryb offline, ponowne otwarcie, dwa urządzenia i przejście z gościa na konto. Odbiory mają trwałe identyfikatory. Zachować wybór całego zapisu gry i zabezpieczyć przed podwójną wypłatą.
- [ ] W Playwright przejść pełną trasę od przypięcia tropu do założenia nagrody na 320×568, 390×844, 844×390 i desktopie. Sprawdzić wznowienie po zamknięciu, duży tekst, klawiaturę, ograniczony ruch i awarię 3D. Na telefonach potwierdzić budżety etapu 3.
