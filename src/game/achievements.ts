// Lekki system osiągnięć — czysty pure-function check po każdej akcji reducera.
import type { GameState } from "./useGameState";
import { MAX_UPGRADE } from "./data";
import { masteredCount, masteryTitle, pathKeys } from "./campaignMastery";

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  check: (s: GameState) => boolean;
}

export const FORGE_MILESTONES = [
  { id: "forge_apprentice", goal: 3, icon: "⚒️", title: "Czeladnik kuźni" },
  { id: "forge_journeyman", goal: 5, icon: "🔥", title: "Kowal Gangu" },
  { id: "max_upgrade", goal: MAX_UPGRADE, icon: "🔨", title: "Maksymalny Kowal" },
] as const;

type ForgeState = Pick<GameState, "inventory" | "equipped">;

export function highestUpgrade({ inventory, equipped }: ForgeState): number {
  const inventoryLevel = inventory.reduce((highest, item) => Math.max(highest, item.level), 0);
  return Object.values(equipped).reduce((highest, item) => Math.max(highest, item?.level ?? 0), inventoryLevel);
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "campaign_trident", icon: "🔱", title: masteryTitle, desc: "Zdobądź tytuły wszystkich trzech specjalizacji kampanii.",
    check: s => !!s.mastery && masteredCount(s.mastery) === pathKeys.length },
  { id: "first_blood",  icon: "🩸", title: "Pierwsza Krew",        desc: "Pokonaj 1. kaczego moba.",                check: s => (s.totals?.kills ?? 0) >= 1 },
  { id: "centurion",    icon: "💯", title: "Centurion",            desc: "Pokonaj 100 mobów łącznie.",              check: s => (s.totals?.kills ?? 0) >= 100 },
  { id: "millennial",   icon: "🌊", title: "Tysiąckaczek",         desc: "Pokonaj 1000 mobów łącznie.",             check: s => (s.totals?.kills ?? 0) >= 1000 },
  { id: "boss_slayer",  icon: "👑", title: "Bossobójca",           desc: "Pokonaj 5 bossów.",                        check: s => (s.totals?.bossKills ?? 0) >= 5 },
  { id: "king_killer",  icon: "⚔️", title: "Królobójca",           desc: "Pokonaj 25 bossów.",                       check: s => (s.totals?.bossKills ?? 0) >= 25 },
  { id: "click_storm",  icon: "👆", title: "Burza Kliknięć",       desc: "Kliknij 500 razy.",                        check: s => (s.totals?.clicks ?? 0) >= 500 },
  { id: "crit_master",  icon: "💥", title: "Mistrz Krytu",         desc: "Trafienia krytyczne ×50.",                check: s => (s.totals?.critHits ?? 0) >= 50 },
  { id: "rich_duck",    icon: "🪙", title: "Bogata Kaczka",        desc: "Zarób 1 000 sztuk złota łącznie.",        check: s => (s.totals?.goldEarned ?? 0) >= 1000 },
  { id: "scrooge",      icon: "💰", title: "Sknera",               desc: "Zarób 10 000 sztuk złota łącznie.",       check: s => (s.totals?.goldEarned ?? 0) >= 10000 },
  { id: "level_10",     icon: "⬆️", title: "Dwucyfra",             desc: "Osiągnij 10. poziom.",                    check: s => s.level >= 10 },
  { id: "level_25",     icon: "🌟", title: "Weteran Bagien",       desc: "Osiągnij 25. poziom.",                    check: s => s.level >= 25 },
  { id: "level_50",     icon: "🔥", title: "Pióro Mistrza",        desc: "Osiągnij 50. poziom.",                    check: s => s.level >= 50 },
  { id: "legendary",    icon: "🦆", title: "Złota Kaczka",         desc: "Zdobądź przedmiot legendarny.",           check: s =>
      [...s.inventory, ...Object.values(s.equipped)].some(i => i?.tier === "duck") },
  ...FORGE_MILESTONES.map(milestone => ({
    ...milestone,
    desc: `Ulepsz dowolny przedmiot do +${milestone.goal}.`,
    check: (state: GameState) => highestUpgrade(state) >= milestone.goal,
  })),
  { id: "full_set",     icon: "🛡️", title: "Pełen Komplet",        desc: "Załóż przedmiot w każdy slot.",           check: s =>
      ["weapon","helmet","armor","amulet"].every(sl => (s.equipped as any)[sl]) },
  { id: "explorer",     icon: "🗺️", title: "Odkrywca Bagien",     desc: "Odblokuj wszystkie strefy.",              check: s => s.unlockedZone >= 4 },
  { id: "first_cast",   icon: "✨", title: "Pierwszy Czar",       desc: "Użyj dowolnej umiejętności.",              check: s => (s.totals?.skillCasts ?? 0) >= 1 },
  { id: "combo_master", icon: "🎯", title: "Kombinator",          desc: "Użyj 2 różnych skilli w ciągu 10 s.",      check: s => {
      const now = Date.now();
      const recent = Object.values(s.skills ?? {}).filter((r: any) => r && (now - (r.cdUntil - 20_000)) < 10_000 && r.cdUntil > 0).length;
      return recent >= 2;
    } },
  { id: "reborn",       icon: "🥚", title: "Odrodzony",           desc: "Wykonaj pierwsze Odrodzenie (prestiż).",   check: s => (s.prestige?.resets ?? 0) >= 1 },
  { id: "ascended",     icon: "🌠", title: "Wniebowzięty",        desc: "Zbierz 10 punktów prestiżu.",              check: s => (s.prestige?.points ?? 0) >= 10 },
  { id: "skill_veteran",icon: "🌀", title: "Mistrz Skilli",       desc: "Rzuć 100 umiejętności łącznie.",           check: s => (s.totals?.skillCasts ?? 0) >= 100 },
];

export function findNewlyUnlocked(prevIds: string[], next: GameState): string[] {
  const set = new Set(prevIds);
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (!set.has(a.id) && a.check(next)) out.push(a.id);
  }
  return out;
}
