import small from "@/assets/stadion-krygiera-480.webp";
import large from "@/assets/stadion-krygiera-960.webp";

export function StadiumPanorama({ hero = false }: { hero?: boolean }) {
  return (
    <figure className={hero ? "relative isolate overflow-hidden rounded-xl border border-border" : "space-y-2"}>
      <img
        src={small}
        srcSet={`${small} 480w, ${large} 960w`}
        sizes={hero ? "(max-width: 640px) 100vw, 648px" : "(max-width: 576px) 90vw, 512px"}
        width={960}
        height={640}
        loading={hero ? "eager" : "lazy"}
        alt="Ilustracja oświetlonej trybuny z granatowo-bordowymi barwami Pogoni"
        className={hero ? "block aspect-[2/1] w-full object-cover object-[50%_42%]" : "block aspect-video w-full rounded-md object-cover"}
      />
      {hero && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#101326] via-[#101326e8] to-transparent px-4 pb-4 pt-12 text-white">
          <h1 className="font-display text-xl sm:text-3xl">Arena rankingowa</h1>
          <p className="text-sm text-[#ffe0ec]">Stadion im. Floriana Krygiera</p>
        </figcaption>
      )}
    </figure>
  );
}
