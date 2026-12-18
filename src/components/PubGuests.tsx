import regular from "@/assets/lucznicza-bystander-192.webp";
import visitors from "@/assets/scene-shoppers.webp";

export function PubGuests() {
  return (
    <div className="pub-guests" aria-hidden="true">
      <img className="pub-regular" src={regular} alt="" decoding="async" />
      <img className="pub-visitors" src={visitors} alt="" decoding="async" />
    </div>
  );
}
