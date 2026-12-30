import guest from "@/assets/przechodzien-w-czapce.webp";
import guestInPolo from "@/assets/przechodzien-w-polo.webp";
import vendor from "@/assets/scene-vendor.webp";
import bartender from "@/assets/scene-bartender.webp";

const behavior = {
  lucznicza: { image: guest, prop: "🪶", action: "feather" },
  "dworzec-niebuszewo": { image: guest, prop: "🎫", action: "ticket" },
  manhattan: { image: vendor, prop: "🍅", action: "tomato" },
  "pub-klatka-43": { image: bartender, prop: "🥨", action: "snack" },
} as const;

export function CityGuest({ place }: { place: keyof typeof behavior }) {
  const { image, prop, action } = behavior[place];
  return (
    <>
      <span className="city-local-guest" data-place={place} data-action={action}>
        <span className="city-guest-portrait">
          <img src={image} alt="" decoding="async" />
        </span>
        <span className="city-guest-prop">{prop}</span>
      </span>
      {(place === "lucznicza" || place === "dworzec-niebuszewo") &&
        <span className="city-local-guest" data-place={place} data-guest="polo">
          <img src={guestInPolo} alt="" decoding="async" />
        </span>}
    </>
  );
}
