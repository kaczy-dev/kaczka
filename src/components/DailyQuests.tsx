import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prioritizeDailyQuests, questPct, questProgress, templateFor, type DailyQuest } from "@/game/quests";
import type { GameState } from "@/game/useGameState";
import { activePath, paths } from "@/game/campaignMastery";

interface Props {
  state: GameState;
  onClaim: (questId: string) => void;
  onFight?: () => void;
  /** Kompaktowy wariant (np. na arenie). */
  compact?: boolean;
}

export function DailyQuests({ state, onClaim, onFight, compact = false }: Props) {
  const totals = state.totals as unknown as Record<string, number>;
  const baseline = state.daily.baseline as Record<string, number>;
  const quests = state.daily.quests;
  const challenge = onFight ? quests.find(quest => quest.metric === "roundsWon") : undefined;
  const challengeProgress = challenge ? questProgress(challenge, totals, baseline) : 0;
  const { ready, active, claimed, next } = prioritizeDailyQuests(quests, totals, baseline);
  const doneCount = claimed.length;
  const readyCount = ready.length;
  const path = activePath(state);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg tracking-wide">📜 Dzienne misje</h3>
        <div className="flex items-center gap-1.5">
          {state.daily.streak > 0 && (
            <Badge variant="secondary" className="text-[11px]">🔥 seria {state.daily.streak}</Badge>
          )}
          <Badge variant="outline" className="text-[11px] tabular-nums" aria-label={`Odebrane nagrody: ${doneCount} z ${quests.length}`}>
            {doneCount}/{quests.length}
          </Badge>
        </div>
      </div>

      {!compact && path && <p className="rounded-lg border p-2 text-sm">
        Mistrzostwo · {paths[path].name} · {(state.mastery?.[path] ?? 0) >= paths[path].goal
          ? `★ ${paths[path].title}` : `${paths[path].task} (${state.mastery?.[path] ?? 0}/${paths[path].goal}) · bez limitu czasu`}
      </p>}
      {!compact && (
        <p className="text-xs text-muted-foreground">
          Cele losują się codziennie. Odbierz nagrody przed północą — komplet daje bonus złota.
        </p>
      )}
      {!compact && readyCount === 0 && next && (
        <p className="text-sm text-muted-foreground">
          Najbliżej ukończenia · {templateFor(next.metric).label(next.target)}
          {" "}({questPct(next, totals, baseline)}%)
        </p>
      )}
      {challenge && (
        <section className="space-y-2 rounded-lg border border-gold/40 bg-gold/5 p-3" aria-label="Tryb Daily">
          <h4 className="font-display text-base text-gold">Tryb Daily</h4>
          <QuestRow
            quest={challenge}
            progress={challengeProgress}
            pct={questPct(challenge, totals, baseline)}
            onClaim={() => onClaim(challenge.id)}
          />
          {challengeProgress < challenge.target && (
            <Button onClick={onFight} className="min-h-11 w-full">Przejdź do walki w kampanii</Button>
          )}
        </section>
      )}
      {onFight && !challenge && (
        <p className="text-sm text-muted-foreground">Tryb Daily pojawi się wraz z następnym zestawem misji.</p>
      )}
      <div role="status" className={readyCount > 0 ? "quest-claim-status" : "sr-only"}>
        {readyCount > 0 ? `Nagrody do odebrania · ${readyCount}` : `Odebrane nagrody · ${doneCount} z ${quests.length}`}
      </div>

      {[...ready, ...active, ...claimed].filter(q => q !== challenge).map((q) => (
        <QuestRow
          key={q.id}
          quest={q}
          progress={questProgress(q, totals, baseline)}
          pct={questPct(q, totals, baseline)}
          onClaim={() => onClaim(q.id)}
        />
      ))}
    </div>
  );
}

function QuestRow({
  quest,
  progress,
  pct,
  onClaim,
}: {
  quest: DailyQuest;
  progress: number;
  pct: number;
  onClaim: () => void;
}) {
  const tpl = templateFor(quest.metric);
  const complete = progress >= quest.target;
  const claimable = complete && !quest.claimed;

  return (
    <Card
      className={`quest-card ${quest.claimed ? "is-claimed" : claimable ? "is-claimable" : ""}`}
    >
      <div className="flex items-start gap-2.5 p-3">
        <span className="quest-icon" aria-hidden>{quest.claimed ? "✅" : tpl.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold leading-tight">{tpl.label(quest.target)}</span>
            <span className="text-[11px] tabular-nums text-muted-foreground whitespace-nowrap">
              {Math.min(progress, quest.target).toLocaleString()}/{quest.target.toLocaleString()}
            </span>
          </div>

          <div
            className="quest-track mt-1.5"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label={`Postęp misji: ${tpl.label(quest.target)}`}
          >
            <span className="quest-fill" style={{ width: `${pct}%` }} />
            <span className="quest-pct">{pct}%</span>
          </div>

          <div className="quest-reward-row flex flex-wrap items-center justify-between gap-2 mt-2">
            <span className="text-[11px] text-muted-foreground">
              Nagroda: <b className="text-gold">{quest.rewardGold}🪙</b> · <b className="text-primary">{quest.rewardXp} xp</b>
            </span>
            <Button
              size="sm"
              variant={claimable ? "default" : "secondary"}
              aria-disabled={!claimable}
              tabIndex={claimable ? 0 : -1}
              onClick={() => { if (claimable) onClaim(); }}
              className="quest-claim-button h-7 text-[11px] px-2.5"
              aria-label={
                quest.claimed
                  ? "Nagroda odebrana"
                  : claimable
                  ? `Odbierz nagrodę: ${quest.rewardGold} złota i ${quest.rewardXp} XP`
                  : `Misja w toku, ${pct} procent`
              }
            >
              {quest.claimed ? "Odebrane" : claimable ? "🎁 Odbierz" : "W toku"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
