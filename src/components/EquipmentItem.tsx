import { Crown, Egg, Feather, Gem, Hammer, HardHat, Shield, Sword, type LucideIcon } from "lucide-react";
import { itemStat, SLOT_INFO, TIER_INFO, type Item, type Slot } from "@/game/data";
import "./equipment-item.css";

const slotIcons = {
  weapon: Sword,
  helmet: HardHat,
  armor: Shield,
  amulet: Gem,
} satisfies Record<Slot, LucideIcon>;

const itemIcons: Record<string, LucideIcon> = {
  "Pióropuszna Klinga": Sword,
  "Pióro-Zbroja": Feather,
  "Złote Jajko": Egg,
  "Kaczy Młot": Hammer,
  "Korona Piór": Crown,
};

export function EquipmentItem({ item, slot }: { item: Item; slot?: never } | { item?: never; slot: Slot }) {
  const type = item === undefined ? slot : item.slot;
  const Icon = (item && itemIcons[item.name]) || slotIcons[type];
  return (
    <div className="equipment-item">
      <span className="equipment-item-icon" data-slot={type} data-tier={item?.tier} aria-hidden="true">
        <Icon size={28} strokeWidth={1.6} />
      </span>
      <div className="equipment-item-details">
        {item ? <>
          <strong className={TIER_INFO[item.tier].color}>{item.name}{item.level > 0 && ` +${item.level}`}</strong>
          <span>{SLOT_INFO[type].label} · Poz. przedmiotu {item.itemLevel}</span>
          <span>{TIER_INFO[item.tier].label} · +{itemStat(item)} {type === "weapon" ? "obr./klik" : "DPS"}</span>
        </> : <>
          <strong>{SLOT_INFO[type].label}</strong>
          <span>Pusty slot</span>
        </>}
      </div>
    </div>
  );
}
