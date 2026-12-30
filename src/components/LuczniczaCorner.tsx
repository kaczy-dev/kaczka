import { memo } from "react";
import bystander from "@/assets/sasiad-z-luczniczej-360.webp";
import bystanderCompact from "@/assets/sasiad-z-luczniczej-192.webp";

export const LuczniczaCorner = memo(function LuczniczaCorner() {
  return (
    <figure className="lucznicza-corner">
      <figcaption className="lucznicza-plaque">
        Łucznicza <b>43</b>
        <small className="block text-center">41 · 39</small>
      </figcaption>
      <img
        src={bystander}
        srcSet={`${bystanderCompact} 192w, ${bystander} 360w`}
        sizes="(max-width: 767px) clamp(34px, min(12vw, 12dvh), 54px), (orientation: landscape) and (max-height: 480px) clamp(34px, min(12vw, 12dvh), 54px), clamp(44px, 13vw, 88px)"
        fetchPriority="low"
        decoding="async"
        width={360}
        height={623}
        alt="Siedząca postać w dżinsowej kurtce z butelką w ręku."
      />
    </figure>
  );
});
