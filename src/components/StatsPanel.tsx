import { MobileQuickActions } from "./MobileQuickActions";
import { forgeTrait } from "@/game/campaignForge";
import { evolutionUnlocked, evolutions } from "@/game/campaignEvolutions";
import { lazy, Suspense, useState } from "react";
import { KeyboardHints } from "@/components/KeyboardHints";
import { CampaignLoadouts } from "./CampaignLoadouts";
import { CampaignMastery } from "./CampaignMastery";
import { CampaignGoal } from "./CampaignGoal";
import type { SetRewardKey } from "@/game/setRewards";
import { PrestigePanel } from "@/components/PrestigePanel";
import { EventsSummary } from "@/components/EventsSummary";
import { EventsJournal } from "@/components/EventsJournal";
import { StatsAchievements } from "@/components/StatsAchievements";
import { RewardHistory } from "@/components/RewardHistory";
import { ChallengesPanel } from "@/components/ChallengesPanel";
import { CsvExportPanel } from "@/components/CsvExportPanel";
import { DuckCoach } from "@/components/DuckCoach";
import { GoalStrategist } from "@/components/GoalStrategist";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ACHIEVEMENTS } from "@/game/achievements";
import { furyStyles, isActive, SKILL_BY_ID, waveStyles, whirlwindStyles } from "@/game/skills";
import { portSetCount } from "@/game/portSet";
import { streetSetCount } from "@/game/streetSet";
import { rusalkaSetCount } from "@/game/rusalkaSet";
import { campaignComboTalentMs, campaignTalentLevel, campaignTalents, campaignTalentTiers, talentCooldownReduction } from "@/game/campaignTalents";
import { expectedLegendariesPer1000 } from "@/game/data";
import { formatDuration } from "@/game/events";
import { autoDps, clickDamage, comboWindowMs, critChance, critMult, MAX_VITALITY, type useGameState } from "@/game/useGameState";

const EventsCharts = lazy(() =>
  import("@/components/EventsCharts").then(({ EventsCharts }) => ({ default: EventsCharts })),
);
const ScreenshotGallery = lazy(() =>
  import("@/components/ScreenshotGallery").then(({ ScreenshotGallery }) => ({ default: ScreenshotGallery })),
);

function StylePicker<T extends string>({ name, options, selected, onSelect }: {
  name: string;
  options: readonly { id: T; name: string; description: string }[];
  selected?: T;
  onSelect: (id: T) => void;
}) {
  return options.map(style => (
    <label key={style.id} className="flex min-h-11 items-center gap-3 rounded-lg border p-2 has-checked:border-primary has-checked:bg-primary/10">
      <input type="radio" name={name} className="size-5 shrink-0 accent-primary"
        checked={selected === style.id} onChange={() => onSelect(style.id)} />
      <span className="text-sm"><strong className="block">{style.name}</strong>{style.description}</span>
    </label>
  ));
}

export default function StatsPanel({ state, dispatch, dps, clickDmg, onFight, onReward, onForge, onPanel }: {
  onPanel: (tab: string) => void;
  onForge: () => void;
  onFight: () => void;
  onReward: (key: SetRewardKey) => void;
  state: ReturnType<typeof useGameState>["state"];
  dispatch: ReturnType<typeof useGameState>["dispatch"];
  dps: number;
  clickDmg: number;
}) {
  const { strength, dexterity, vitality } = state.stats;
  const comboTalentMs = campaignComboTalentMs(state);
  const comboSeconds = (comboWindowMs(vitality) + comboTalentMs) / 1000;
  const waveCooldown = (SKILL_BY_ID.fala.cdMs - talentCooldownReduction(state, "fala")) / 1000;
  const whirlwindCooldown = (SKILL_BY_ID.wir.cdMs - talentCooldownReduction(state, "wir")) / 1000;
  const t = state.totals;
  const furyActive = isActive(state.skills.furia, Date.now());
  const expectedPer1000 = expectedLegendariesPer1000();
  const actualPer1000 = t.kills > 0 ? (t.legendaryDrops / t.kills) * 1000 : 0;
  return (
    <div className="campaign-profile mt-2 space-y-3">
      <CampaignGoal state={state} dispatch={dispatch} onFight={onFight} onReward={onReward} onForge={onForge} />
      <Card className="p-2 sm:p-3 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base">Postać · poziom {state.level}</h3>
          <Badge variant={state.unspentPoints > 0 ? "default" : "secondary"}>
            Punkty: {state.unspentPoints}
          </Badge>
        </div>
        <MobileQuickActions tab="stats" state={state} dispatch={dispatch} setTab={onPanel} />
        <dl className="grid gap-1 rounded-lg border p-2 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Warianty umiejętności</dt>
            <dd>{[
              furyStyles.find(style => style.id === state.furyStyle),
              state.level >= SKILL_BY_ID.fala.unlockLevel && waveStyles.find(style => style.id === state.waveStyle),
              state.level >= SKILL_BY_ID.wir.unlockLevel && whirlwindStyles.find(style => style.id === state.whirlwindStyle),
            ].map(style => style && style.id !== "base" ? style.name : "").filter(Boolean).join(" · ") || "Podstawowe"}</dd>
          </div>
          <div><dt className="text-muted-foreground">Założone zestawy</dt>
            <dd>Portowy {portSetCount(state.equipped)}/2 · Ekipa spod 43 {streetSetCount(state.equipped)}/2 · Wiatr znad Rusałki {rusalkaSetCount(state.equipped)}/2</dd>
            {portSetCount(state.equipped) === 2 && <dd>Zestaw portowy · idealna kontra wzmacnia Falę o 20% raz na przeciwnika.</dd>}
            {Object.values(state.equipped).map(item => item && item.level >= 5 && forgeTrait(item) && <dd key={item.id} className="text-xs">{item.name} · {forgeTrait(item)}</dd>)}

            {streetSetCount(state.equipped) === 2 && <dd>Ekipa spod 43 · Fala wydłuża aktywną Furię o 1 s.</dd>}
            {rusalkaSetCount(state.equipped) === 2 && <dd>Wiatr znad Rusałki · podczas Wiru Fala odnawia się o 3 s szybciej.</dd>}
          </div>
        </dl>
        <dl className="profile-timing grid gap-1 rounded-lg border p-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Okno combo</dt>
            <dd>{comboSeconds.toLocaleString("pl-PL")} s{comboTalentMs > 0 && ` · premie +${comboTalentMs} ms`}</dd>
            {streetSetCount(state.equipped) === 2 && <dd className="text-xs">Ekipa spod 43 · dodatkowe 0,4 s raz na bossa</dd>}
          </div>
          {state.level >= SKILL_BY_ID.fala.unlockLevel && <div>
            <dt className="text-muted-foreground">Odnowienie Fali</dt>
            <dd>{waveCooldown} s</dd>
            {state.waveStyle === "tide" && <dd className="text-xs">Przypływ · {waveCooldown - 4} s po trafieniu w oknie bossa</dd>}
          </div>}
          {state.level >= SKILL_BY_ID.wir.unlockLevel && <div>
            <dt className="text-muted-foreground">Odnowienie Wiru</dt>
            <dd>{whirlwindCooldown} s</dd>
          </div>}
        </dl>
        {t.bossKills === 0 ? <p className="text-sm">Następny cel · Pokonaj pierwszego bossa, by odblokować specjalizacje.</p>
          : state.level < SKILL_BY_ID.wir.unlockLevel && <p className="text-sm">
            {state.level < SKILL_BY_ID.fala.unlockLevel ? "Następny cel · Złota Fala na poziomie 5." : "Następny cel · Piórowy Wir na poziomie 12."}
          </p>}
        <StatAllocation key={`${strength}-${dexterity}-${vitality}`} state={state} dispatch={dispatch} />
      </Card>

      <CampaignMastery state={state} dispatch={dispatch} />
      <CampaignLoadouts state={state} dispatch={dispatch} />
      <Card className="space-y-2 p-3">
        <h3 id="campaign-talents" tabIndex={-1} className="scroll-mt-24 font-display text-base">Talenty kampanii</h3>
        {state.level < campaignTalentLevel ? <p className="text-sm">Wybór od poziomu {campaignTalentLevel}.</p> : (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm text-muted-foreground">Wybierz jeden talent. Zmiana jest darmowa.</legend>
            <StylePicker name="campaign-talent" options={campaignTalents} selected={state.campaignTalent}
              onSelect={talent => dispatch({ type: "setCampaignTalent", talent })} />
          </fieldset>
        )}
        {([12, 20] as const).map(tier => (
          <fieldset key={tier} className="grid gap-2 border-t pt-2">
            <legend className="pr-2 text-sm font-semibold">Poziom {tier}</legend>
            {state.level < tier ? <p className="text-sm text-muted-foreground">Odblokujesz po awansie.</p> : tier === 12 ? (
              <StylePicker name="campaign-talent-12" options={campaignTalentTiers[12]} selected={state.advancedCampaignTalents?.[12]}
                onSelect={talent => dispatch({ type: "setAdvancedCampaignTalent", choice: { tier: 12, talent } })} />
            ) : (
              <StylePicker name="campaign-talent-20" options={campaignTalentTiers[20]} selected={state.advancedCampaignTalents?.[20]}
                onSelect={talent => dispatch({ type: "setAdvancedCampaignTalent", choice: { tier: 20, talent } })} />
            )}
          </fieldset>
        ))}
      </Card>

      <Card className="space-y-2 p-3">
        <h3 className="font-display text-base">Ewolucje · walki z bossami</h3>
        {(["furia", "wir", "fala"] as const).map(id => {
          const evo = evolutions[id];
          const unlocked = evolutionUnlocked(state, id);
          return <div key={id} className="rounded-xl border bg-muted/20 p-3 text-sm">
            <strong className={unlocked ? "text-primary" : ""}>{unlocked && "✓ "}{evo.name}</strong>
            {!unlocked && <p className="text-xs text-muted-foreground">Poziom {evo.level} · pokonani bossowie {Math.min(t.bossKills, evo.kills)}/{evo.kills}</p>}
            <p>{evo.description}</p>
          </div>;
        })}
      </Card>
      <Card className="space-y-2 p-3">
        <h3 className="font-display text-base">Furia Dzioba · kampania</h3>
        {t.bossKills === 0 ? <p className="text-sm">Pokonaj pierwszego bossa, żeby wybrać specjalizację.</p> : (
          <fieldset disabled={furyActive} className="grid gap-2">
            <legend className="mb-2 text-sm text-muted-foreground">
              {furyActive ? "Poczekaj, aż Furia wygaśnie." : "Premia działa raz na użycie Furii. Zmiana jest darmowa."}
            </legend>
            <StylePicker name="campaign-fury" options={furyStyles} selected={state.furyStyle}
              onSelect={style => dispatch({ type: "setFuryStyle", style })} />
          </fieldset>
        )}
      </Card>

      {t.bossKills > 0 && (
        <Card className="space-y-2 p-3">
          <h3 className="font-display text-base">Złota Fala · kampania</h3>
          {state.level < SKILL_BY_ID.fala.unlockLevel
            ? <p className="text-sm">Wybór od poziomu {SKILL_BY_ID.fala.unlockLevel}.</p>
            : <fieldset className="grid gap-2">
                <legend className="mb-2 text-sm text-muted-foreground">Wariant zadziała przy kolejnym użyciu Fali.</legend>
                {state.level < SKILL_BY_ID.wir.unlockLevel && <p className="text-sm">Pod prąd od poziomu {SKILL_BY_ID.wir.unlockLevel}.</p>}
                <StylePicker name="campaign-wave" options={waveStyles.filter(style => style.id !== "vortex" || state.level >= SKILL_BY_ID.wir.unlockLevel)} selected={state.waveStyle}
                  onSelect={style => dispatch({ type: "setWaveStyle", style })} />
              </fieldset>}
        </Card>
      )}
      {t.bossKills > 0 && (
        <Card className="space-y-2 p-3">
          <h3 className="font-display text-base">Piórowy Wir · kampania</h3>
          {state.level < SKILL_BY_ID.wir.unlockLevel
            ? <p className="text-sm">Wybór od poziomu {SKILL_BY_ID.wir.unlockLevel}.</p>
            : <fieldset className="grid gap-2" disabled={isActive(state.skills.wir, Date.now())}>
                <legend className="mb-2 text-sm text-muted-foreground">Wariant możesz zmienić po wygaśnięciu Wiru.</legend>
                <StylePicker name="campaign-whirlwind" options={whirlwindStyles} selected={state.whirlwindStyle}
                  onSelect={style => dispatch({ type: "setWhirlwindStyle", style })} />
              </fieldset>}
        </Card>
      )}
      <Card className="p-2 sm:p-3 space-y-2">
        <h3 className="font-display text-base">📊 Łącznie</h3>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <Stat label="Kliknięć" value={t.clicks} />
          <Stat label="Trafień krytycznych" value={t.critHits} accent="text-destructive" />
          <Stat label="Pokonanych mobów" value={t.kills} />
          <Stat label="Pokonanych bossów" value={t.bossKills} accent="text-destructive" />
          <Stat label="Legendarnych dropów" value={t.legendaryDrops} accent="text-duck" />
          <Stat label="Złota zarobionego" value={`${t.goldEarned} 🪙`} accent="text-gold" />
          <Stat label="Zadane obrażenia" value={t.dmgDealt} />
          <Stat label="Czas gry" value={formatDuration(t.playSeconds)} />
          <Stat label="Osiągnięcia" value={`${state.achievements.length}/${ACHIEVEMENTS.length}`} accent="text-primary" />
        </div>
      </Card>

      <Card className="drop-rate-card p-3 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base">🦆 Drop na 1000 walk</h3>
            <p className="text-xs text-muted-foreground">Wynik oparty na prawdziwych dropach i liczbie pokonanych przeciwników.</p>
          </div>
          <Badge variant="outline" className="tabular-nums shrink-0">{t.kills} prób</Badge>
        </div>
        <div className="drop-rate-grid">
          <div><span>Twój wynik</span><strong>{t.kills > 0 ? actualPer1000.toFixed(1) : "—"}</strong><small>legend / 1000</small></div>
          <div><span>Realna średnia</span><strong>{expectedPer1000.toFixed(1)}</strong><small>bez bonusów afiksów</small></div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t.kills < 100
            ? "Mała próba — wynik może mocno się wahać. Po 1000 walk porównanie będzie znacznie bardziej miarodajne."
            : t.kills < 1000
              ? "Próba rośnie. Afiksy elit mogą lekko podnieść rzeczywisty wynik ponad bazową średnią."
              : "Duża próba — ten wynik dobrze opisuje Twoje faktyczne szczęście w dropach."}
        </p>
      </Card>

      <PrestigePanel state={state} dispatch={dispatch} />

      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie galerii…</p>}>
        <ScreenshotGallery level={state.level} zoneId={state.zoneId} />
      </Suspense>

      <EventsSummary />

      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Ładowanie wykresów…</p>}>
        <EventsCharts />
      </Suspense>

      <ChallengesPanel
        gold={state.gold}
        onSpend={(amount, label) => dispatch({ type: "spendGold", amount, label })}
        onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })}
      />

      <StatsAchievements
        onReward={(gold, xp, label) => dispatch({ type: "grantReward", gold, xp, label })}
        lifetimeLegendaries={t.legendaryDrops}
      />

      <RewardHistory />

      <CsvExportPanel state={state} />

      <DuckCoach state={state} />
      <GoalStrategist state={state} />

      <EventsJournal />

      <KeyboardHints
        hints={[
          { keys: ["Space", "Enter"], desc: "Atakuj moba" },
          { keys: ["A"], desc: "Przejdź do Areny" },
          { keys: ["1", "2", "3", "4", "5", "6", "7"], desc: "Zmień zakładkę (6 = 🏅 Ranking)" },
          { keys: ["E", "PPM"], desc: "Zmień technikę ataku" },
          { keys: ["G"], desc: "Załóż ostatni drop" },
          { keys: ["U"], desc: "Załóż najlepsze w każdy slot" },
          { keys: ["S"], desc: "Sprzedaj wszystkie pospolite" },
          { keys: ["R"], desc: "Odśwież sklep (25🪙)" },
          { keys: ["Q"], desc: "⚡ Furia Dzioba" },
          { keys: ["W"], desc: "💰 Złota Fala" },
          { keys: ["T"], desc: "🌪️ Piórowy Wir" },
          { keys: ["/"], desc: "Skup focus na przycisku Atakuj" },
        ]}
      />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular-nums font-semibold text-right ${accent ?? ""}`}>{value}</span>
    </>
  );
}


function StatAllocation({ state, dispatch }: Pick<ReturnType<typeof useGameState>, "state" | "dispatch">) {
  const { strength, dexterity, vitality } = state.stats;
  const comboTalentMs = campaignComboTalentMs(state);
  const comboSeconds = (comboWindowMs(vitality) + comboTalentMs) / 1000;
  const empty = { strength: 0, dexterity: 0, vitality: 0 };
  const [points, setPoints] = useState(empty);
  const cost = points.strength + points.dexterity + points.vitality;
  const draft = { ...state, stats: {
    strength: strength + points.strength,
    dexterity: dexterity + points.dexterity,
    vitality: vitality + points.vitality,
  } };
  const preview = (before: number, after: number) => before === after
    ? before.toLocaleString("pl-PL")
    : `${before.toLocaleString("pl-PL")} → ${after.toLocaleString("pl-PL")}`;
  const rows = [
    { key: "strength", label: "💪 Siła", desc: `Cios ${preview(clickDamage(state), clickDamage(draft))} · Krytyk ${preview(critMult(state), critMult(draft))}×` },
    { key: "dexterity", label: "🏹 Zręczność", desc: `DPS ${preview(autoDps(state), autoDps(draft))} · Szansa krytyka ${preview(critChance(state) * 100, critChance(draft) * 100)}%` },
    { key: "vitality", label: "❤️ Witalność", desc: `Czas na kolejny cios combo ${preview(comboSeconds, (comboWindowMs(draft.stats.vitality) + comboTalentMs) / 1000)} s` },
  ] as const;
  return (
    <>
      {rows.map(r => (
        <div key={r.key} className="flex items-center gap-2">
          <div className="flex-1">
            <div className="font-semibold">{r.label}: {preview(state.stats[r.key], draft.stats[r.key])}</div>
            <div className="text-xs text-muted-foreground">{r.desc}</div>
          </div>
          {points[r.key] > 0 && <Button variant="outline" size="sm" className="min-h-11 min-w-11"
            aria-label={`${r.label} −1`} onClick={() => setPoints({ ...points, [r.key]: points[r.key] - 1 })}>−1</Button>}
          <Button size="sm" className="min-h-11 min-w-11" aria-label={`${r.label} +1`}
            disabled={state.unspentPoints <= cost || (r.key === "vitality" && draft.stats.vitality >= MAX_VITALITY)}
            onClick={() => setPoints({ ...points, [r.key]: points[r.key] + 1 })}>
            {r.key === "vitality" && draft.stats.vitality >= MAX_VITALITY ? "Maks." : "+1"}
          </Button>
        </div>
      ))}
      {cost > 0 && <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-2">
        <p role="status" className="text-sm">Podgląd · po zmianie zostanie {state.unspentPoints - cost} pkt</p>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" variant="outline" onClick={() => setPoints(empty)}>Cofnij</Button>
          <Button className="min-h-11 flex-1" disabled={cost > state.unspentPoints}
            onClick={() => {
              dispatch({ type: "allocatePoints", points });
              setPoints(empty);
            }}>Zastosuj ({cost} pkt)</Button>
        </div>
      </div>}
    </>
  );
}
