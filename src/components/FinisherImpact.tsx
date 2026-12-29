import { useEffect, useRef } from "react";
import { finishers } from "@/game/campaignFinishers";
import type { SkillRuntime } from "@/game/skills";
import { shouldReduceMotion } from "@/lib/reducedMotion";

export function FinisherImpact({ wave }: { wave: SkillRuntime }) {
  const previous = useRef(wave.cdUntil);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const changed = previous.current !== wave.cdUntil;
    previous.current = wave.cdUntil;
    const node = layer.current;
    const path = wave.finisher;
    if (!changed || !node || !path || !Object.hasOwn(finishers, path) || document.hidden) return;
    node.dataset.path = path;
    node.hidden = false;
    node.querySelector("strong")!.textContent = finishers[path].name;
    const motion = !shouldReduceMotion();
    const animations = [
      node.animate([{opacity:1,offset:0},{opacity:1,offset:0.72},{opacity:0}],{duration:1100,fill:"forwards"}),
    ];
    if (motion) {
      node.querySelectorAll("i").forEach((ring,index) => {
        animations.push(ring.animate([
          {transform:"scale(.24)",opacity:0},
          {opacity:.95,offset:.24},
          {transform:"scale(1)",opacity:0},
        ],{duration:540,delay:index*95,easing:"ease-out"}));
      });
    }
    const hide = () => { node.hidden = true; };
    animations[0].onfinish = hide;
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      animations.forEach(animation => animation.cancel());
      hide();
    };
  }, [wave.cdUntil, wave.finisher]);
  return <div ref={layer} hidden className="campaign-finisher" aria-hidden="true">
    <i /><i /><strong />
  </div>;
}
