# Kaczygang - Idle/Clicker RPG

Klikasz kacze moby, zdobywasz XP i złoto, kupujesz oraz ulepszasz ekwipunek, walczysz z bossami w coraz trudniejszych bagnach. Cały postęp zapisywany lokalnie w przeglądarce (localStorage).

## Klimat
- Paleta "Bagienna Kaczka": głębokie zielenie (#1a3c2a, #2d5a3d) z mchowymi akcentami (#5a8a5c, #a0c49d)
- Typografia: bold sans-serif na nagłówki, czytelny body
- Drobne animacje: shake przy ataku, floating damage numbers, pulsowanie HP, błysk przy level up
- Emoji/ikony kaczek jako moby (🦆 z wariantami: zwykła, bojowa, król-kaczor)

## Główny ekran (single page)

```text
┌─────────────────────────────────────────┐
│  KACZYGANG    Lvl 12  XP ▓▓▓░░  Gold 340│
├──────────────┬──────────────────────────┤
│  STREFA:     │   [duży sprite moba]     │
│  Bagno II ▼  │   Bojowa Kaczka          │
│              │   HP ▓▓▓▓▓▓▓░░ 142/200   │
│  Moby: 7/10  │                          │
│  do bossa    │   [ KLIKNIJ / ATAKUJ ]   │
│              │   DPS auto: 12/s         │
├──────────────┴──────────────────────────┤
│ [Ekwipunek] [Sklep] [Statystyki]        │
└─────────────────────────────────────────┘
```

## Mechaniki MVP

**Poziomy / XP**
- Każdy mob daje XP i złoto skalowane do strefy
- Level up → +1 punkt do rozdania (Siła = obrażenia kliku, Zręczność = auto-DPS, Witalność = max HP gracza/regen)

**Walka**
- Klik = obrażenia ręczne (Siła × mnożnik broni)
- Auto-atak co 1s (Zręczność + DPS z ekwipunku)
- Mob umiera → loot (złoto, czasem item) → następny mob z tej samej strefy

**Strefy mobów** (odblokowywane progresywnie)
1. Sadzawka - słabe kaczęta
2. Bagno - bojowe kaczki
3. Trzcinowisko - kacze zbóje
4. Jezioro Mroku - kacze rycerze
5. Gniazdo Króla - elitarne moby
- Co 10 mobów = boss strefy (większe HP, lepszy loot, klucz do następnej strefy)

**Ekwipunek**
- 4 sloty: Broń, Hełm, Zbroja, Amulet
- Itemy mają tier (Pospolity/Rzadki/Epicki/Kaczy) i poziom ulepszenia +0 do +10
- Ulepszanie za złoto: rosnący koszt, +10% statystyk za każdy poziom
- Drop z mobów + zakup w sklepie

**Sklep**
- Rotujące oferty (refresh za złoto lub co X mobów)
- Mikstury HP, itemy do slotów, materiały do ulepszeń

**Zapis**
- Auto-save do localStorage co kilka sekund + przy ważnych zdarzeniach
- Przycisk "Reset gry" w ustawieniach

## Struktura techniczna
- Pojedyncza strona `/` (TanStack route `src/routes/index.tsx`)
- Stan gry w jednym hooku `useGameState` z reducerem + persistencja localStorage
- Dane statyczne (moby, strefy, itemy, ceny) w `src/game/data.ts`
- Komponenty: `MobArena`, `PlayerHud`, `ZonePicker`, `InventoryPanel`, `ShopPanel`, `StatsPanel`, `FloatingDamage`
- Tokeny kolorów w `src/styles.css` ustawione na paletę bagienną
- Responsywne (mobile-first, viewport ~500px działa dobrze)

Brak backendu - wszystko lokalne, brak logowania.

