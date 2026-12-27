import { portSetCount } from "./portSet";
import { streetSetCount } from "./streetSet";
import { rusalkaSetCount } from "./rusalkaSet";
import type { Item } from "./data";

export const campaignTalentLevel = 5;
export const campaignTalents = [
  { id: "rhythm", name: "Rytm dzioba", description: "+0,1 s na kolejny cios combo." },
  { id: "current", name: "Z prądem", description: "+5% obrażeń Złotej Fali." },
] as const;
export type CampaignTalent = typeof campaignTalents[number]["id"];

export const campaignTalentTiers = {
  12: [
    { id: "returning-wave", name: "Fala powrotna", description: "Złota Fala odnawia się o 2 s szybciej." },
    { id: "steady-wind", name: "Stały wiatr", description: "Piórowy Wir odnawia się o 5 s szybciej." },
  ],
  20: [
    { id: "set-mastery", name: "Mistrz kompletu", description: "Dowolny pełny zestaw daje +0,12 s na kolejny cios combo." },
    { id: "independent", name: "Własna droga", description: "Bez pełnego zestawu masz +0,12 s na kolejny cios combo." },
  ],
} as const;
export type CampaignTalentTier = keyof typeof campaignTalentTiers;
export type AdvancedCampaignTalents = { [Tier in CampaignTalentTier]?: typeof campaignTalentTiers[Tier][number]["id"] };

export function readAdvancedCampaignTalents(value: AdvancedCampaignTalents | undefined): AdvancedCampaignTalents {
  return {
    12: campaignTalentTiers[12].find(talent => talent.id === value?.[12])?.id,
    20: campaignTalentTiers[20].find(talent => talent.id === value?.[20])?.id,
  };
}

export function talentCooldownReduction(state: { level: number; advancedCampaignTalents?: AdvancedCampaignTalents }, skill: string) {
  if (state.level < 12) return 0;
  const talent = state.advancedCampaignTalents?.[12];
  if (skill === "fala" && talent === "returning-wave") return 2000;
  if (skill === "wir" && talent === "steady-wind") return 5000;
  return 0;
}

export function campaignComboTalentMs(state: Parameters<typeof activeCampaignTalent>[0] & {
  advancedCampaignTalents?: AdvancedCampaignTalents;
  equipped: Partial<Record<Item["slot"], Item>>;
}) {
  const base = activeCampaignTalent(state) === "rhythm" ? 100 : 0;
  const talent = state.level >= 20 ? state.advancedCampaignTalents?.[20] : undefined;
  const complete = portSetCount(state.equipped) === 2 || streetSetCount(state.equipped) === 2 || rusalkaSetCount(state.equipped) === 2;
  return base + ((talent === "set-mastery" && complete) || (talent === "independent" && !complete) ? 120 : 0);
}

export function activeCampaignTalent(state: { level: number; campaignTalent?: CampaignTalent }) {
  return state.level >= campaignTalentLevel ? state.campaignTalent : undefined;
}

export function campaignWaveTalentMultiplier(state: Parameters<typeof activeCampaignTalent>[0]) {
  return activeCampaignTalent(state) === "current" ? 1.05 : 1;
}
