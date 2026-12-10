# Kaczygang

## Uruchomienie lokalne

Użyj Bun do instalacji i Node.js 24 do uruchomienia projektu.

```sh
bun install --frozen-lockfile
bun run dev
```

Gra lokalna działa bez konfiguracji środowiska. Aby włączyć logowanie i synchronizację, skopiuj `.env.example` do `.env` i uzupełnij zmienne Supabase. Do zmiennych z prefiksem `VITE_` wpisuj wyłącznie wartości publiczne. Sekrety produkcyjne dodawaj w ustawieniach hostingu.

## Logowanie przez Google

W projekcie Supabase, który przechowuje zapisy i wyniki, włącz Google w **Authentication → Sign In / Providers**. Wpisz identyfikator klienta i sekret OAuth z Google Cloud. Jako dozwolony adres przekierowania w Google Cloud dodaj adres callback wyświetlony w konfiguracji dostawcy Supabase.

W **Authentication → URL Configuration** ustaw adres aplikacji i dodaj używane adresy powrotu, w tym `http://localhost:5173` do pracy lokalnej. Ten sam projekt Supabase zachowuje powiązania między identyfikatorami użytkowników, zapisami i rankingiem.

## Trener, strateg i galeria

Trener i strateg przygotowują porady w przeglądarce z bieżących statystyk, ekwipunku i reguł gry. Plan zapisuje się lokalnie i można go odhaczać na ekranie walki. Galeria proponuje podpis ze strefy, poziomu i daty dodania zdjęcia. Porady, plany i podpisy działają bez połączenia z usługą zewnętrzną.

## Ranking rund

Przed publikacją Areny rankingowej pod ścieżką `/ranked` zastosuj w Supabase migracje do `drizzle/migrations/0004_verified_ranked_arena.sql` włącznie. Dodaj do listy dozwolonych przekierowań Google w Supabase pełny adres Areny, w tym `http://localhost:5173/ranked` do pracy lokalnej. Arena wymaga zalogowania i połączenia z serwerem podczas walki. Postęp sesji i potwierdzone zwycięstwa są zapisywane w Supabase.

Jeśli baza używa już historii migracji Drizzle, ustaw serwerową zmienną `DATABASE_URL` dla docelowej bazy i uruchom `bun run db:migrate`. Na świeżej bazie Supabase zastosuj najpierw migrację z `supabase/migrations`, która tworzy tabelę rankingu. Jeśli wcześniejsze pliki SQL zostały zastosowane ręcznie, zastosuj tylko brakujące pliki w kolejności z katalogu `drizzle/migrations`. Adres bazy zawiera dane logowania. Przechowuj go w zmiennej środowiskowej lub prywatnym pliku `.env.local`.

## Weryfikacja

```sh
bun run test
bun run typecheck
bun run build
```
