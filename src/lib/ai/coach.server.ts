import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";

export const CoachInput = z.object({
  style: z.string().trim().max(600),
  stats: z.object({
    level: z.number(),
    dps: z.number(),
    clickDmg: z.number(),
    strength: z.number(),
    dexterity: z.number(),
    vitality: z.number(),
    prestige: z.number(),
    roundsWon: z.number(),
    zone: z.string().max(60),
    equipped: z.array(z.string().max(80)).max(4),
    unspentPoints: z.number(),
    gold: z.number(),
    inventory: z.array(z.string().max(200)).max(12),
    upgrades: z.array(z.string().max(200)).max(4),
    rebirth: z.object({ available: z.boolean(), minimumLevel: z.number(), gain: z.number(), multiplierNow: z.number(), multiplierAfter: z.number() }),
  }),
});

const INSTRUCTIONS = `Jesteś trenerem w grze „Kaczygang” — idle/clicker RPG o kaczym gangu na bagnach.
Dokładna mechanika (trzymaj się jej, nie wymyślaj innych):
- Siła: +2 obrażenia kliknięcia za punkt i +0,03 do mnożnika krytyka (bazowo ×2, max ×5).
- Zręczność: +1 auto-DPS za punkt i +0,5% szansy na krytyka (bazowo 5%, max 50%).
- Witalność: obecnie NIE daje żadnego bonusu (kaczka nie ma HP i nie może zginąć) — nigdy nie polecaj w nią inwestować.
- Każdy poziom daje punkty statystyk do rozdania; nierozdane punkty to zmarnowana siła.
Broń zwiększa obrażenia kliknięcia; hełm, zbroja i amulet zwiększają auto-DPS. Przedmioty można ulepszać do +10. Odrodzenie jest dostępne od poziomu 25, resetuje poziom, złoto, sprzęt i strefy, ale zachowuje statystyki łączne i osiągnięcia. Każdy punkt prestiżu daje +10% obrażeń, DPS i złota. Korzystaj z podanych danych rebirth, nie proponuj odrodzenia poniżej progu.
Runda: zbierasz punkty za moby, po progu pojawia się boss.
Na podstawie stylu walki gracza i jego statystyk daj krótką, konkretną poradę po polsku (maks. ok. 150 słów):
1–2 zdania diagnozy, potem 3–4 punkty z myślnikiem (rozdanie punktów statystyk, ekwipunek/ulepszenia, kiedy prestiż, taktyka na bossa).
Podaj konkretny podział wszystkich wolnych punktów (suma musi być równa unspentPoints). Przy 0 punktów podaj plan na następny poziom. Wskaż konkretny posiadany przedmiot i cenę ulepszenia z upgrades, uwzględnij złoto; nie wymyślaj sprzętu. Gdy brak sprzętu, poleć zdobycie lub założenie rzeczy z inventory. Powiedz ile poziomów brakuje do odrodzenia albo ile punktów i jaki mnożnik da teraz; nie sugeruj, że zachowa sprzęt. Styl pusty oznacza doradzanie na podstawie samej postaci.
Ton luźny, gangsterski, z humorem o kaczkach. Bez nagłówków markdown.`;

export async function handleCoach(request: Request): Promise<Response> {
  let input: z.infer<typeof CoachInput>;
  try {
    input = CoachInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Nie udało się odczytać danych postaci." }, { status: 400 });
  }

  try {
    const result = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `Styl: ${input.style || "Dobierz na podstawie postaci"}\nPostać: ${JSON.stringify(input.stats)}` }],
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
    }, { signal: request.signal });
    const encoder = new TextEncoder();
    return new Response(new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const event of result) {
            if (event.type === "response.output_text.delta") controller.enqueue(encoder.encode(event.delta));
            if (event.type === "response.refusal.delta") controller.enqueue(encoder.encode(event.delta));
            if (event.type === "response.incomplete") throw new Error("Incomplete advice");
          }
          controller.close();
        } catch (error) {
          if (error instanceof GatewayError) console.error("Coach stream", error.code, error.ids);
          controller.error(new Error("Porada została przerwana."));
        }
      },
    }), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof GatewayError) console.error("Coach", error.code, error.ids);
    const status = error instanceof GatewayError ? error.httpStatus ?? 503 : 503;
    return Response.json({ error: status === 402 ? "Brak środków na poradę AI." : "Trener jest chwilowo niedostępny. Spróbuj ponownie później." }, { status });
  }
}
