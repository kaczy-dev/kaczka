import { memo } from "react";
import bystander from "@/assets/lucznicza-bystander.webp";

export const LuczniczaCorner = memo(function LuczniczaCorner() {
  return (
    <figure className="lucznicza-corner">
      <figcaption className="lucznicza-plaque">Łucznicza <b>43</b></figcaption>
      <img src={bystander} width={360} height={540} alt="Przechodzień w czapce siedzi na skrzynce z kuflem piwa." />
    </figure>
  );
});
