import { memo } from "react";
import leader from "@/assets/duck-gang-leader-480.webp";
import "./campaign-hero.css";

type Props = {
  hit?: number;
  counter?: boolean;
  hook: boolean;
};

/** Visual only. Hit testing and the dodge clock belong to the combat controls. */
export const CampaignHero = memo(function CampaignHero({ hit, counter, hook }: Props) {
  return (
    <>
      <div className="campaign-hero" aria-hidden="true">
        <div className="campaign-hero-facing">
          <div
            key={hit}
            className="campaign-hero-stride"
            data-action={hit == null ? undefined : counter ? "counter" : "attack"}
          >
            <img src={leader} width={480} height={480} alt="" draggable={false} />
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
