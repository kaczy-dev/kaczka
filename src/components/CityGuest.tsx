import guest from "@/assets/przechodzien-w-czapce.webp";
import guestInPolo from "@/assets/przechodzien-w-polo.webp";

export function CityGuest({ place }: { place: "lucznicza" | "dworzec-niebuszewo" }) {
  return (
    <>
      <img className="city-local-guest" data-place={place} src={guest}
        width={192} height={637} alt="" decoding="async" />
      <img className="city-local-guest" data-place={place} data-guest="polo" src={guestInPolo}
        width={192} height={547} alt="" decoding="async" />
    </>
  );
}
