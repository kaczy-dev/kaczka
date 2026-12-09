# Kaczygang

## Uruchomienie lokalne

Użyj Bun do instalacji i Node.js 24 do uruchomienia projektu.

```sh
bun install --frozen-lockfile
bun run dev
```

W pliku `.env` ustaw `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` oraz ich odpowiedniki z prefiksem `VITE_`. Do zmiennych z prefiksem `VITE_` wpisuj tylko wartości publiczne.

## Logowanie przez Google

W projekcie Supabase, który przechowuje zapisy i wyniki, włącz Google w **Authentication → Sign In / Providers**. Wpisz identyfikator klienta i sekret OAuth z Google Cloud. Jako dozwolony adres przekierowania w Google Cloud dodaj adres callback wyświetlony w konfiguracji dostawcy Supabase.

W **Authentication → URL Configuration** ustaw adres aplikacji i dodaj używane adresy powrotu, w tym `http://localhost:5173` do pracy lokalnej. Ten sam projekt Supabase zachowuje powiązania między identyfikatorami użytkowników, zapisami i rankingiem.

## Funkcje AI

Trener, podpisy i strategie korzystają z OpenAI Responses. Ustaw `OPENAI_API_KEY` w środowisku serwera. Opcjonalny `OPENAI_MODEL` zastępuje domyślny `gpt-4.1-mini` i musi obsługiwać tekst, obraz oraz Responses API. W Cloudflare dodaj klucz jako sekret Workera. Do lokalnej pracy z kluczem użyj prywatnego środowiska procesu lub pliku `.dev.vars`, gdy uruchamiasz aplikację przez Wrangler.

## Ranking rund

Przed publikacją Areny rankingowej pod ścieżką `/ranked` zastosuj w Supabase migracje do `drizzle/migrations/0004_verified_ranked_arena.sql` włącznie. Dodaj do listy dozwolonych przekierowań Google w Supabase pełny adres Areny, w tym `http://localhost:5173/ranked` do pracy lokalnej. Arena wymaga zalogowania i połączenia z serwerem podczas walki. Postęp sesji i potwierdzone zwycięstwa są zapisywane w Supabase.

Jeśli baza używa już historii migracji Drizzle, ustaw serwerową zmienną `DATABASE_URL` dla docelowej bazy i uruchom `bun run db:migrate`. Na świeżej bazie Supabase zastosuj najpierw migrację z `supabase/migrations`, która tworzy tabelę rankingu. Jeśli wcześniejsze pliki SQL zostały zastosowane ręcznie, zastosuj tylko brakujące pliki w kolejności z katalogu `drizzle/migrations`. Adres bazy zawiera dane logowania. Przechowuj go w zmiennej środowiskowej lub prywatnym pliku `.env.local`.

## Weryfikacja

```sh
bun run test
bun run typecheck
bun run build
```
