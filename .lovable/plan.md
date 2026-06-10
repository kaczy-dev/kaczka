## Cel
Dodać pakiet usprawnień Quality of Life do Kaczygangu — mniej klikania, szybsze decyzje, lepsze sterowanie z klawiatury i telefonu.

## Zakres

### 1. Auto-ulepszanie najlepszego sprzętu (`autoUpgrade`)
- Nowy toggle w panelu Statystyki / Ustawienia ("⚙️ Auto-ulepszanie założonych").
- Stan: `autoUpgrade: boolean` w `GameState` (+ migracja w `hydrate`).
- W reducerze po każdej akcji (`tick`, `click`, `buy`, `equip`): jeśli flaga włączona, w pętli próbuje ulepszać najtańszy do +10 założony przedmiot, dopóki starcza złota. Twardy limit iteracji (np. 25/akcję), żeby nie zjeść wszystkiego naraz przy dużych zasobach — co tick i tak pójdzie dalej.
- Log: "🔨 Auto-ulepszono X do +N".

### 2. Auto-equip lepszych dropów (`autoEquipBetter`)
- Toggle obok auto-sell w panelu ekwipunku.
- Stan: `autoEquipBetter: boolean` (+ migracja).
- W `dealDamageEx` po dodaniu nowego itemu do inventory: porównaj `itemStat(new)` z `itemStat(equipped[slot] ?? null)`; jeśli nowy lepszy → automatyczne `equip` (stary wraca do inventory). Działa też podczas symulacji offline (silent).
- Log: "✨ Auto-założono X (lepszy o +Δ)".

### 3. Masowe akcje w ekwipunku
- Nad listą inventory pasek narzędzi:
  - Filtry tier: `Wszystko / Pospolite / Rzadkie / Epickie / Legendarne` (toggle group).
  - Filtr slot: `Wszystko / Broń / Hełm / Zbroja / Amulet`.
  - Sortowanie: `Moc ↓ / Moc ↑ / Tier / Poziom`.
  - Przyciski: `Sprzedaj pospolite` (istnieje), nowy `Sprzedaj ≤ rzadkie`, nowy `Załóż najlepsze` (dla każdego slotu wybiera najmocniejszy item i go zakłada).
- Nowe akcje reducera: `sellTierAtMost` (tier max), `equipBestPerSlot`.
- Filtrowanie/sortowanie czysto w UI (memo), bez zmian w state.

### 4. Skróty klawiszowe + szybkie taby
- Rozszerzenie istniejącego `useHotkeys`:
  - `1`–`5` → przełącz tab (`inv/shop/stats/ach/log`).
  - `Spacja` → klik ataku (z ochroną przed scrollem strony).
  - `E` → załóż ostatni drop (`state.lastDrop`).
  - `U` → ulepsz aktualnie wybrany / podświetlony item (jeśli brak — najlepszy założony, dla którego stać na +1).
  - `S` → sprzedaj pospolite.
  - `R` → odśwież sklep (jeśli stać).
  - `?` → otwórz/zamknij `KeyboardHints` (już istnieje komponent).
- Tooltipy na guzikach z literką skrótu.

### 5. Mobilny pasek szybkich akcji
- Nowy komponent `MobileQuickActions` (sticky, tuż nad `mobile-bottom-nav`, widoczny tylko `< sm`).
- 4 przyciski kontekstowe wg aktywnego taba:
  - `inv`: Załóż najlepsze · Sprzedaj pospolite · Auto-equip toggle · Auto-upgrade toggle.
  - `shop`: Odśwież sklep · Kup wszystko na co stać · Auto-equip toggle · `→ Eq`.
  - `stats`: Wydaj +STR · +DEX · +VIT · Reset filtra.
  - `ach`: brak — pasek schowany.
  - `log`: Wyczyść log (nowa akcja `clearLog`).
- Stylowanie: glassmorphism spójne z `mobile-bottom-nav`, safe-area aware.

## Pliki

- `src/game/useGameState.ts` — nowe pola w `GameState` (`autoUpgrade`, `autoEquipBetter`), nowe akcje (`toggleAutoUpgrade`, `toggleAutoEquipBetter`, `sellTierAtMost`, `equipBestPerSlot`, `clearLog`), logika auto-upgrade w `withAchievements`/post-step, auto-equip w `dealDamageEx`, helper `tryAutoUpgrade(state)`, migracja w `hydrate`.
- `src/game/data.ts` — bez zmian (lub drobny helper `tierRank`).
- `src/hooks/useHotkeys.ts` — dodać mapowanie 1–5, E, U, S, R, ?; przekazać setter taba i akcje dispatch.
- `src/components/KeyboardHints.tsx` — uzupełnić listę skrótów.
- `src/components/MobileQuickActions.tsx` — nowy komponent.
- `src/routes/index.tsx`:
  - pasek filtrów/sortowania nad inventory + akcje masowe,
  - tooltipy skrótów na przyciskach,
  - render `<MobileQuickActions />` nad bottom navem,
  - przekazanie `setTab` do `useHotkeys`.
- `src/styles.css` — style `.mobile-quick-actions`, `.inv-toolbar`, `.qol-toggle-row`.

## Edge case'y
- Auto-upgrade nie może zablokować zakupów w sklepie — limit per-akcja (≤25 ulepszeń) chroni przed pętlą.
- Auto-equip w symulacji offline działa w trybie `silent` (bez logów per item, jedna zbiorcza linia w podsumowaniu).
- "Załóż najlepsze" porównuje po `itemStat(item) + level bonus` ≥ obecnego, inaczej pomija slot.
- Skróty klawiszowe ignorują zdarzenia z `<input>/<textarea>/[contenteditable]`.
- Wszystkie nowe akcje wpinają się w `withAchievements` (np. masowa sprzedaż może odblokować "Sknera").

## Walidacja
- `tsc --noEmit` (harness).
- Ręczny smoke w preview: nowy save (migracja), toggle auto-upgrade na +1000 złota, drop lepszego itemu → auto-equip, filtr "Epickie" w eq, skrót `2` → Sklep, `R` → refresh, mobile 390px → pasek nad bottom navem reaguje na zmianę taba.