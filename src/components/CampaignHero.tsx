import type { Technique } from "@/game/homeTechniques";
import { shouldReduceMotion } from "@/lib/reducedMotion";
import { memo, useLayoutEffect, useRef } from "react";
import leader from "@/assets/duck-gang-leader-480.webp";
import "./campaign-hero.css";



type Props = {
  hit?: number;
  move?: Technique;
  counter?: boolean;
  hook: boolean;
};

/** Visual only. Hit testing and the dodge clock belong to the combat controls. */
export const CampaignHero = memo(function CampaignHero({ hit, move = "slap", counter, hook }: Props) {
  const hero = useRef<HTMLDivElement>(null);
  const technique = counter ? "riposte" : move;
  const kick = technique === "soccer" || technique === "kick" || technique === "riposte";
  const ranged = technique === "venom" || technique === "laugh";
  useLayoutEffect(() => {
    const node = hero.current;
    const target = node?.parentElement?.querySelector<HTMLElement>(".mob-stage");
    if (!node || !target || hit == null || shouldReduceMotion()) return;
    const size = node.offsetWidth;
    const dx = target.offsetLeft + target.offsetWidth / 2 - node.offsetLeft - size / 2;
    const dy = target.offsetTop + target.offsetHeight * .56 - node.offsetTop - size * .5;
    const reach = technique === "headbutt" || technique === "peck" ? .2 : .43;
    const distance = Math.max(0, Math.abs(dx) - target.offsetWidth * .19);
    node.style.setProperty("--dash", Math.max(0, distance - size * reach) + "px");
    node.style.setProperty("--rise", Math.min(0, dy + size * (technique === "peck" || technique === "headbutt" ? .26 : 0)) + "px");
    node.style.setProperty("--flight", Math.max(8, distance - size * .18) + "px");
    node.style.setProperty("--lift", dy + size * .31 + "px");
  }, [hit, technique]);
  return (
    <>
      <div ref={hero} className="campaign-hero" aria-hidden="true">
        <div className="campaign-hero-facing">
          <div key={hit} className="campaign-hero-stride"
            data-technique={hit == null ? undefined : technique}
            data-action={hit == null ? undefined : counter ? "counter" : "attack"}>
            <img src={leader} width={480} height={480} alt="" draggable={false} />
            {hit != null && <>
              <span className="duck-joint" style={{ backgroundImage: "url(" + leader + ")" }} />
              {ranged ? <span className="duck-projectile">
                {technique === "laugh" ? <b>HA!</b> : <i />}
              </span> : technique !== "peck" && technique !== "headbutt" && <svg className="duck-sweep" viewBox="0 0 100 100">
                <path d={kick ? "M18 96Q99 82 96 16Q85 72 18 96" : "M15 17Q83 14 99 68Q78 25 15 17"} fill="currentColor" />
              </svg>}
            </>}
          </div>
        </div>
      </div>
      {hook && counter && (
        <div key={hit} className="campaign-riposte" aria-hidden="true">
          <svg viewBox="0 0 48 64" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M22 2v12m-9 0h18l5 8-7 11H15L8 22z"
              fill="#16293a"
              stroke="#ffe0a2"
              strokeWidth="3"
            />
            <path d="m13 26 8-11m0 16 10-14" stroke="#ffb745" strokeWidth="4" />
            <path d="M22 34v6a10 10 0 1 0 11 8l-1-3" stroke="#fff4cc" strokeWidth="5" />
          </svg>
        </div>
      )}
    </>
  );
});
