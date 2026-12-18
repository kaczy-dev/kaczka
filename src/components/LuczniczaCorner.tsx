import { memo } from "react";
import bystander from "@/assets/lucznicza-bystander.webp";
import bystanderCompact from "@/assets/lucznicza-bystander-192.webp";

export const LuczniczaCorner = memo(function LuczniczaCorner() {
  return (
    <figure className="lucznicza-corner">
      <figcaption className="lucznicza-plaque">Łucznicza <b>43</b></figcaption>
      <img
        src={bystander}
        srcSet={`${bystanderCompact} 192w, ${bystander} 360w`}
        sizes="(max-width: 767px) clamp(34px, min(12vw, 12dvh), 54px), (orientation: landscape) and (max-height: 480px) clamp(34px, min(12vw, 12dvh), 54px), clamp(44px, 13vw, 88px)"
        fetchPriority="low"
        decoding="async"
        width={360}
        height={540}
        alt="Przechodzień w czapce siedzi na skrzynce z kuflem piwa."
      />
    </figure>
  );
});
