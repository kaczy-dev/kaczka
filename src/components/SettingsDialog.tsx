import { Settings } from "lucide-react";
import { AccessibilityPanel } from "@/components/AccessibilityPanel";
import { CloudSyncPanel } from "@/components/CloudSyncPanel";
import { GameSettingsPanel } from "@/components/GameSettingsPanel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { useGameState, GameState } from "@/game/useGameState";
import { GraphicsSettings } from "@/graphics/GraphicsSettings";
import { hasPublicSupabaseConfig } from "@/integrations/supabase/client";

type Campaign = {
  state: Pick<GameState, "round" | "autoSellCommon" | "autoEquipBetter" | "autoUpgrade">;
  dispatch: ReturnType<typeof useGameState>["dispatch"];
};

export function SettingsDialog({ campaign }: { campaign?: Campaign }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 min-h-[44px] min-w-[44px] shrink-0"
          aria-label="Ustawienia"
          title="Ustawienia"
        >
          <Settings size={19} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1rem)] flex-col gap-3 rounded-xl p-3 sm:p-5">
        <DialogTitle className="pr-10 font-display">Ustawienia</DialogTitle>
        <DialogDescription className="sr-only">
          Grafika, dźwięk, dostępność i opcje gry.
        </DialogDescription>
        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-1 pb-1">
          <Card className="space-y-2 p-3">
            <h3 className="font-display text-base">Grafika</h3>
            <GraphicsSettings />
          </Card>
          <GameSettingsPanel
            round={
              campaign && {
                target: campaign.state.round.target,
                onChange: (target) => campaign.dispatch({ type: "setRoundTarget", target }),
              }
            }
          />
          <AccessibilityPanel />
          {campaign && <CampaignOptions {...campaign} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CampaignOptions({ state, dispatch }: Campaign) {
  return (
    <>
      <Card className="p-2 sm:p-3 space-y-2">
        <h3 className="font-display text-base">Automatyzacja i reset</h3>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">♻️ Auto-sprzedaż pospolitych</div>
            <div className="text-xs text-muted-foreground">
              Wpadające pospolite dropy lecą od razu na 🪙.
            </div>
          </div>
          <Switch
            checked={state.autoSellCommon}
            onCheckedChange={() => dispatch({ type: "toggleAutoSellCommon" })}
            aria-label="Auto-sprzedaż pospolitych przedmiotów"
          />
        </label>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">Automatycznie zakładaj lepszy sprzęt</div>
            <div className="text-xs text-muted-foreground">
              Po zdobyciu lepszego przedmiotu poprzedni wraca do plecaka.
            </div>
          </div>
          <Switch
            checked={state.autoEquipBetter}
            onCheckedChange={() => dispatch({ type: "toggleAutoEquipBetter" })}
            aria-label="Automatyczne zakładanie lepszego sprzętu"
          />
        </label>
        <label className="qol-toggle-row cursor-pointer">
          <div className="flex-1">
            <div className="font-semibold text-sm">🔨 Auto-ulepszanie założonych</div>
            <div className="text-xs text-muted-foreground">
              Za nadmiar złota ulepsza najtańszy slot. Max 25 ulepszeń / sekundę.
            </div>
          </div>
          <Switch
            checked={state.autoUpgrade}
            onCheckedChange={() => dispatch({ type: "toggleAutoUpgrade" })}
            aria-label="Auto-ulepszanie założonych przedmiotów"
          />
        </label>
        <div className="pt-3 border-t border-border">
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={() => {
              if (confirm("Zresetować całą grę? Postęp przepadnie.")) dispatch({ type: "reset" });
            }}
          >
            🗑️ Reset gry
          </Button>
        </div>
      </Card>

      {hasPublicSupabaseConfig() ? (
        <CloudSyncPanel />
      ) : (
        <p className="text-sm text-muted-foreground">Postęp zapisuje się w tej przeglądarce.</p>
      )}
    </>
  );
}
