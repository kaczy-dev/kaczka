# Animowana walka i wiarygodne statystyki

## Zakres

### 1. Sekwencja walki w scenie
- Bohater-kaczka dostanie krótką, czytelną sekwencję: przygotowanie, skok w stronę celu, błysk cięcia, odrzut i powrót.
- Trafienie uruchomi warstwowe efekty 2D: smugę, dwa pierścienie energii, iskry i krótki rozbłysk sceny; trafienie krytyczne będzie mocniejsze.
- Pokonany przeciwnik nie zmieni się natychmiast w kolejnego: najpierw odtworzy animację śmierci (odrzut, obrót, zanikanie i drobiny), a potem pojawi się następny cel.
- Sterowanie i naliczanie obrażeń pozostaną responsywne; podczas krótkiej animacji śmierci kolejne kliknięcia nie wywołają wizualnego chaosu.
- Efekty zostaną wyłączone lub uproszczone w trybie ograniczonych animacji i zachowają czytelność w wysokim kontraście.

### 2. Realistyczna statystyka legendarnych dropów
- Dodam trwały licznik wszystkich faktycznie wylosowanych legendarnych przedmiotów, również podczas postępu automatycznego/offline.
- Panel pokaże wynik gracza jako `legendarne / 1000 pokonanych przeciwników` oraz oczekiwaną wartość wynikającą z prawdziwych szans gry.
- Dla bazowych zasad oczekiwanie wynosi około **6,6 legendarnych na 1000 walk**: około 5 z bossów i 1,6 ze zwykłych przeciwników; elitarne afiksy mogą tę wartość lekko podnieść.
- Osiągnięcia będą korzystać z trwałego licznika, a nie wyłącznie z krótkiej historii zdarzeń. Dzięki temu postęp nie zniknie po retencji i nie pominie dropów automatycznych.
- Zapis gry dostanie bezpieczną migrację dla istniejących graczy.

### 3. Staty: wykresy i progres osiągnięć
- Istniejące wykresy czasu gry i legendarnych dropów zostaną osadzone jako spójna sekcja panelu Staty z wyborem 7/14/30 dni.
- Dodam kartę „Drop w 1000 walk” z wynikiem rzeczywistym, wartością oczekiwaną i czytelnym opisem próby, żeby mała liczba walk nie sugerowała fałszywej precyzji.
- Paski osiągnięć dostaną animowane narastanie, błysk po przekroczeniu progu i stan gotowy do odebrania; animacje nie zmienią wymiarów kart.
- Wykresy pozostaną dostępne jako tabela dla czytników ekranu.

## Szczegóły techniczne
- Rozdzielę wynik akcji walki od samego renderowania, aby interfejs wiedział, czy klik był zwykłym trafieniem, krytykiem czy zabiciem.
- Prawdopodobieństwa dropu zostaną opisane jedną testowalną funkcją zamiast powielonych progów w reducerze i panelu statystyk.
- Kanoniczne liczniki `kills` i `legendaryDrops` będą źródłem postępu; historia zdarzeń pozostanie źródłem wykresów dziennych.
- Dodam stabilne selektory/testowe scenariusze bez zmiany zasad rozgrywki.

## Walidacja pełnego cyklu
- Testy jednostkowe: migracja zapisu, bazowy wynik na 1000 walk, bossowe i zwykłe losowanie, inkrementacja legendarnych, brak cofania postępu osiągnięć.
- Test przeglądarkowy z przygotowanym lokalnym stanem: zabicie celu → animacja śmierci → legendarny drop → wzrost licznika → odblokowanie osiągnięcia → jeden toast → odbiór nagrody.
- Osobno sprawdzę telefon i desktop, kliknięcie oraz klawiaturę, brak błędów konsoli, wysoki kontrast i ograniczone animacje.
