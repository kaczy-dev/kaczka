import type { Landmark } from "./scenes";
import { CraneLights } from "@/components/CraneLights";
import { PubGuests } from "@/components/PubGuests";
import { WaveSceneReaction } from "./WaveSceneReaction";

// Positions on the 320 × 213 reference panoramas. CSS shares the image's cover crop.
type Detail = [x: number, y: number, width: number, height: number, color: string];
const lights: Partial<Record<Landmark, Detail[]>> = {
  "dworzec-niebuszewo": [
    [153, 89, 15, 17, "#ffbd73"],
    [191, 81, 13, 16, "#ffce89"],
    [226, 82, 12, 14, "#ffbb6e"],
    [165, 111, 21, 21, "#ffd991"],
  ],
  manhattan: [
    [31, 31, 32, 28, "#ffab37"],
    [85, 78, 22, 18, "#ffc868"],
    [289, 54, 30, 30, "#ffad38"],
    [117, 143, 6, 45, "#ffa32e"],
    [203, 151, 7, 48, "#ffb32a"],
  ],
  "pub-klatka-43": [
    [279, 20, 92, 42, "#ff601c"],
    [166, 15, 64, 39, "#ffb548"],
    [35, 136, 18, 23, "#ffb224"],
    [99, 108, 16, 19, "#ffaa2d"],
    [156, 152, 52, 81, "#ff922f"],
  ],
  lucznicza: [
    [81, 83, 10, 19, "#ffba62"],
    [95, 50, 10, 17, "#ffad56"],
    [204, 161, 10, 7, "#ffedcd"],
    [200, 184, 5, 37, "#ffe7b2"],
  ],
  "park-kasprowicza": [
    [43, 17, 49, 42, "#ffdf95"],
    [162, 141, 42, 4, "#feffca"],
    [222, 176, 35, 3, "#fbffaf"],
  ],
  szmaragdowe: [
    [144, 118, 54, 3, "#b7ffe6"],
    [201, 150, 26, 3, "#82ffef"],
    [83, 126, 37, 2, "#eaffc4"],
  ],
  quistorp: [
    [43, 31, 54, 55, "#ffd278"],
    [164, 51, 17, 28, "#ffda82"],
    [179, 111, 19, 23, "#ffcf6a"],
  ],
  zamek: [
    [212, 83, 21, 21, "#fbd699"],
    [110, 178, 11, 16, "#ffcc6d"],
    [187, 181, 9, 16, "#ffba57"],
  ],
};
export function Details({ id }: { id: Landmark }) {
  if (id === "lasztownia") return <div className="city-scene-motion"><CraneLights /><WaveSceneReaction place={id} /></div>;
  const points = lights[id];
  if (id === "waly-chrobrego") return <div className="city-scene-motion"><WaveSceneReaction place={id} /></div>;
  if (!points) return null;
  return (
    <div className="city-scene-motion scene-details">
      {id === "manhattan" && (
        <>
          <span className="market-paving-reflections" />
          <span className="market-vendor" />
          <span className="market-shoppers" />
          <WaveSceneReaction place={id} />
        </>
      )}
      {id === "pub-klatka-43" && (
        <>
          <span className="pub-neon-glow" />
          <PubGuests />
          <WaveSceneReaction place={id} />
        </>
      )}
      {id === "lucznicza" && (
        <>
          <span className="street-car" />
          <span className="street-paving-reflections" />
          <WaveSceneReaction place={id} />
        </>
      )}
      {id === "dworzec-niebuszewo" && <WaveSceneReaction place={id} />}
      {id === "quistorp" && <>
        <span className="quistorp-shafts" />
        <WaveSceneReaction place={id} />
      </>}
      {id === "park-kasprowicza" && (
        <>
          <div className="rusalka-fog">
            <span />
            <span />
          </div>
          <div className="rusalka-leaves" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <WaveSceneReaction place={id} />
        </>
      )}
      {points.map(([x, y, w, h, color], i) => (
        <i
          key={i}
          style={{
            left: x / 3.2 + "%",
            top: y / 2.13 + "%",
            width: w / 3.2 + "%",
            height: h / 2.13 + "%",
            color,
            animationDelay: -i * 1.73 + "s",
          }}
        />
      ))}
      {id === "zamek" && (
        <>
          <span className="castle-hand" />
          <span className="castle-arcade-light" />
          <span className="castle-pennant" />
          <span className="castle-pennant castle-pennant-second" />
          <WaveSceneReaction place={id} />
        </>
      )}
      {id === "szmaragdowe" && <>
        <span className="lake-dragonfly" />
        <WaveSceneReaction place={id} />
      </>}
    </div>
  );
}
