import { memo, useEffect, useRef, useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Backpack, BookOpen, ChartNoAxesColumn, Ellipsis, Medal, ScrollText, Store, Swords, Trophy, X } from "lucide-react";
import { useMobileCombat } from "@/hooks/use-mobile";

const extraPanels = [
  { id: "shop", label: "Sklep", icon: Store },
  { id: "stats", label: "Staty", icon: ChartNoAxesColumn },
  { id: "ach", label: "Trofea", icon: Trophy },
  { id: "rank", label: "Ranking", icon: Medal },
  { id: "log", label: "Dziennik", icon: BookOpen },
];

interface Props {
  tab: string;
  panelsRef: RefObject<HTMLDivElement | null>;
  onCombat: () => void;
  onPanel: (tab: string) => void;
  questsReady: number;
  points: number;
}

export const MobileNavigation = memo(function MobileNavigation({
  tab, panelsRef, onCombat, onPanel, questsReady, points,
}: Props) {
  const [inCombat, setInCombat] = useState(true);
  const selected = useRef<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const mobile = useMobileCombat();
  useEffect(() => {
    const panels = panelsRef.current;
    const bar = nav.current;
    if (!mobile || !panels || !bar) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const visibleHeight = bar.getBoundingClientRect().top;
      setInCombat(panels.getBoundingClientRect().top > visibleHeight / 3);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(bar);
    if (panels.parentElement) observer.observe(panels.parentElement);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mobile, panelsRef]);

  const active = inCombat ? "combat" : tab;
  const moreActive = extraPanels.some(panel => panel.id === active);
  const actions = [
    { id: "combat", label: "Walka", icon: Swords },
    { id: "inv", label: "Sprzęt", icon: Backpack },
    { id: "quests", label: "Misje", icon: ScrollText },
  ];

  return (
    <nav ref={nav} className="mobile-bottom-nav" aria-label="Sekcje gry">
      {actions.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" className="mobile-nav-btn" aria-pressed={active === id}
          aria-controls={id === "combat" ? "game-combat" : "game-panels"}
          onClick={() => id === "combat" ? onCombat() : onPanel(id)}>
          <Icon size={20} aria-hidden />
          {label}
          {id === "quests" && questsReady > 0 && (
            <span className="mobile-nav-dot"><span className="sr-only">Nagroda do odebrania</span></span>
          )}
        </button>
      ))}
      <Dialog.Root>
        <Dialog.Trigger className="mobile-nav-btn" aria-pressed={moreActive}>
          <Ellipsis size={20} aria-hidden />
          Więcej
          {points > 0 && <span className="mobile-nav-dot"><span className="sr-only">Punkty do wydania</span></span>}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="game-menu-overlay" />
          <Dialog.Content className="game-menu" aria-describedby={undefined}
            onCloseAutoFocus={event => {
              if (!selected.current) return;
              event.preventDefault();
              onPanel(selected.current);
              selected.current = null;
            }}>
            <header>
              <Dialog.Title>Więcej</Dialog.Title>
              <Dialog.Close aria-label="Zamknij"><X size={20} /></Dialog.Close>
            </header>
            {extraPanels.map(({ id, icon: Icon, label }) => (
              <Dialog.Close key={id} onClick={() => { selected.current = id; }} aria-current={active === id}>
                <Icon size={20} aria-hidden />{label}
                {id === "stats" && points > 0 && <span>Do wydania · {points} pkt</span>}
              </Dialog.Close>
            ))}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </nav>
  );
});
