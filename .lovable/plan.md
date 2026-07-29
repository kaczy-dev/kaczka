## Cel
Dodać 3 aktywne umiejętności z cooldownem, żeby walka miała głębię decyzyjną zamiast jednego klika. Skille dostępne z klawiatury (Q / W / R) i mobilnego paska nad przyciskiem Atakuj.

## Skille (v1, balansowalne)

| Skill | Ikona | Efekt | CD | Odblokowanie |
|---|---|---|---|---|
| **Furia Dzioba** | ⚡ | Następne 5 s: +150% click dmg, +50% szansy krytu | 20 s | level 1 |
| **Złota Fala** | 💰 | Instant: zadaje `clickDmg × 8` obrażeń mobowi, +50% złota z tego moba | 35 s | level 5 |
| **Piórowy Wir** | 🌪️ | Następne 8 s: DPS × 3, obrażenia zliczają się jako "clicks" (procują achievementy krytu) | 60 s | level 12 |

Wszystkie wartości w jednym pliku `src/game/skills.ts` — łatwy balans.

## Stan (`GameState`)

```ts
skills: {
  furia:   { cdUntil: number; activeUntil: number }
  fala:    { cdUntil: number }
  wir:     { cdUntil: number; activeUntil: number }
}
```

`cdUntil` / `activeUntil` = `Date.now()` timestamp (spójne z istniejącym `lastTickAt`). Migracja w `hydrate`: brak pola → puste `{ cdUntil: 0, activeUntil: 0 }`.

## Reducer (`useGameState.ts`)

Nowa akcja `castSkill { id: 'furia' | 'fala' | 'wir' }`:
1. Sprawdza `now >= cdUntil`; jeśli nie — no-op + log „⏳ Skill niegotowy".
2. Ustawia `cdUntil = now + cd`, dla buffów `activeUntil = now + duration`.
3. Dla `fala`: od razu wykonuje `dealDamageEx` z mnożnikiem × 8 i flagą `bonusGoldMul: 1.5`.
4. Log: „⚡ Furia Dzioba!" / „💰 Złota Fala — 1234 dmg" / „🌪️ Piórowy Wir!".

Modyfikacje `performClick` i `tick`:
- `performClick`: jeśli `furia` aktywna → dmg × 2.5, critChance += 0.5 (cap 0.95).
- `tick`: jeśli `wir` aktywny → dps × 3, a każdy tick liczy się jako `totals.clicks++` (dla achievementów).
- Odliczanie buffów w `tick`: gdy `activeUntil` minęło → nic nie robimy, po prostu warunki `now < activeUntil` przestają być spełnione.

Selektor `getActiveMultipliers(state, now)` w `selectors.ts` — pure, używany zarówno w reducerze, jak i w UI (do podświetlenia „aktywny").

## UI

Nowy komponent `src/components/SkillBar.tsx`:
- Rząd 3 przycisków nad ATAKUJ (i w `/battle`).
- Każdy przycisk: ikona, nazwa, hotkey chip (Q/W/R), radialny cooldown overlay (SVG `stroke-dashoffset` z `requestAnimationFrame` co 100 ms — nie chcemy re-renderować całego state co klatka).
- Stan wizualny: `ready` (glow + pulsuj), `active` (ramka gradient + label „AKTYWNY 3.2s"), `cooldown` (przygaszony, licznik „12s").
- Zablokowany do odblokowania levelem: kłódka + „Lvl 5".
- A11y: `aria-label="Furia Dzioba, gotowy"` / `„...cooldown 12 sekund"`; `aria-keyshortcuts="q"`.
- Respektuje `high-contrast` (solidne tła + border) i `reduce-motion` (bez pulsu).

Wskaźnik aktywnego buffa na pasku HP moba: chip „⚡ FURIA 3.2s" pojawiający się nad HP gdy buff aktywny (pod istniejącą etykietą LOW HP).

## Skróty + mobile

- `useHotkeys`: `q` / `w` / `r` → `castSkill`. Dołączyć do `KeyboardHints`.
- `MobileQuickActions` w zakładce Arena / na dole na `/battle` — 3 skille zamiast obecnych akcji tabu (nowy tab lub kontekst na `battle` route).

## Narrator + captions

- Na cast: „Furia Dzioba aktywna" / „Złota Fala!" / „Piórowy Wir!" przez `pushCaption` + `narratorQueue.speak` (interrupt).
- Na koniec buffa: cichy log bez narratora, żeby nie spamować.

## Achievementy (`achievements.ts`)

3 nowe:
- `first_cast` — „Pierwszy Czar" — użyj dowolnego skilla.
- `combo_master` — „Kombinator" — użyj 2 różnych skilli w ciągu 10 s.
- `skill_veteran` — „Mistrz Skilli" — 100 castów łącznie (`totals.skillCasts`).

`totals.skillCasts` — nowe pole, migracja `?? 0`.

## Pliki

- `src/game/skills.ts` — definicje (SKILL_DEFS, typy, `getSkillState`, `isSkillReady`, `isSkillActive`).
- `src/game/useGameState.ts` — pola `skills`, akcja `castSkill`, migracja, integracja z `performClick` / `tick` / `dealDamageEx`, `totals.skillCasts`.
- `src/game/achievements.ts` — 3 nowe achievementy.
- `src/components/SkillBar.tsx` — nowy.
- `src/components/SkillCooldownRing.tsx` — nowy, rAF loop wewnątrz (nie w reduce).
- `src/hooks/useHotkeys.ts` — bez zmian API, mapowanie w route.
- `src/components/KeyboardHints.tsx` — 3 nowe wpisy.
- `src/routes/index.tsx` — render `<SkillBar />` nad Atakuj, hotkeys.
- `src/routes/battle.tsx` — to samo, plus chip aktywnego buffa nad HP.
- `src/components/MobileQuickActions.tsx` — kontekst „arena" pokazujący skille.
- `src/styles.css` — `.skill-btn`, `.skill-ready`, `.skill-active`, `.skill-locked`, `.skill-cd-ring`, warianty HC/reduce-motion.
- `src/hooks/useNarrator.ts` — reakcja na nowe zdarzenia w logu (regex „⚡|💰|🌪️" na castach) lub bezpośredni `speak` z reducera przez pub/sub.

## Edge case'y

- Cast podczas offline: pomijamy w `simulateOffline` (skille to aktywna decyzja, nie autopilot). Cooldowny naliczają się realtime, więc po powrocie są gotowe.
- Klik podczas Furia + Wir jednocześnie: mnożniki się mnożą (feature, nie bug — nagroda za timing).
- `activeUntil > cdUntil`: niemożliwe przy obecnych wartościach, ale test jednostkowy pilnuje inwariantu.
- Reduce-motion: cooldown ring nadal się animuje (informacyjny), ale bez pulsu/glow.
- HC: ring rysowany w `--ring` / `hc-yellow`, tło przycisku solidne.

## Walidacja

- `tsgo` (typecheck).
- Vitest: `castSkill` na cooldownie = no-op, `castSkill` gdy locked = no-op, `Furia` mnoży click dmg dokładnie ×2.5 przez 5 s, `Fala` zadaje `clickDmg×8` i daje 1.5× gold z killa, `skillCasts` inkrementuje.
- Smoke w preview: Q → Furia, licznik CD widoczny, drugie Q blokowane, po 20 s znów gotowe; W przy pełnym HP moba jednostrzałowo zabija (jeśli dmg wystarczy); R przez 8 s znacząco przyspiesza DPS bar.

## Poza zakresem (świadomie)

- Drzewko rozwoju skilli (poziom skilla, punkty) — v2, po walidacji, że gracze używają.
- Skille pasywne — v2.
- Cross-device sync stanu cooldownów — nie ma sensu, są krótkie.
