import { streamText } from "ai";
import { z } from "zod";
import { getOpenAIModel } from "./openai.server";

export const GOALS = {
  boss: "Szybsze pokonywanie bossów i wygrywanie rund",
  level: "Jak najszybszy wzrost poziomu",
  gold: "Farmienie złota i ulepszanie ekwipunku",
  legendary: "Polowanie na legendarne dropy",
  prestige: "Optymalne odrodzenia (prestiż)",
  rank: "Wspinaczka w rankingu graczy",
  idle: "Mało klikania, maksimum postępu offline",
} as const;

const StrategyInput = z.object({
  goal: z.enum(Object.keys(GOALS) as [keyof typeof GOALS, ...(keyof typeof GOALS)[]]),
  note: z.string().trim().max(300).optional(),
  stats: z.record(z.string().max(40), z.union([z.number(), z.string().max(120)])).refine((o) => Object.keys(o).length <= 40),
  achievements: z.object({ unlocked: z.number(), total: z.number(), recent: z.array(z.string().max(80)).max(10) }),
  events: z.object({
    days: z.number(),
    playMinutes: z.number(),
    sessions: z.number(),
    legendaryDrops: z.number(),
    prestiges: z.number(),
    lastActive: z.string().max(40).nullable(),
  }),
});

const INSTRUCTIONS = `Jesteś strategiem kaczego gangu w grze „Kaczygang” (idle/clicker RPG na bagnach).
Mechanika: siła → obrażenia kliknięcia i mnożnik krytyka; zręczność → auto-DPS i szansa krytyka; witalność → wytrzymałość.
Broń daje obrażenia kliknięcia, hełm/zbroja/amulet auto-DPS; ulepszenia do +10. Runda: punkty za moby (100, elita 150), po progu boss; wygrana runda = pokonany boss.
Odrodzenie daje stały mnożnik, ale resetuje poziom i złoto. Legendarne dropy: ok. 6,6 na 1000 walk.
Przygotuj spersonalizowaną strategię po polsku dla wybranego celu, opierając się na statystykach, osiągnięciach i dzienniku zdarzeń gracza.
Format (bez nagłówków markdown, maks. ok. 220 słów):
- 1–2 zdania diagnozy z odwołaniem do konkretnych liczb gracza,
- plan w 3 krokach: „Teraz:”, „W tej sesji:”, „W tym tygodniu:” — każdy z konkretnym, mierzalnym celem,
- 1 zdanie, czego unikać.
Ton luźny, gangsterski, z kaczym humorem.`;

export async function handleStrategy(request: Request): Promise<Response> {
  const model = getOpenAIModel();
  if (!model) return Response.json({ error: "Strategie AI są chwilowo niedostępne." }, { status: 503 });
  let input: z.infer<typeof StrategyInput>;
  try {
    input = StrategyInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Wybierz cel rozgrywki." }, { status: 400 });
  }
  const result = streamText({
    model,
    instructions: INSTRUCTIONS,
    messages: [{
      role: "user",
      content: `Mój cel: ${GOALS[input.goal]}${input.note ? `\nDodatkowo: ${input.note}` : ""}
Statystyki: ${JSON.stringify(input.stats)}
Osiągnięcia: ${JSON.stringify(input.achievements)}
Dziennik zdarzeń (ostatnie ${input.events.days} dni): ${JSON.stringify(input.events)}`,
    }],
    abortSignal: request.signal,
    providerOptions: { openai: { store: false } },
  });
  return result.toTextStreamResponse({ headers: { "Cache-Control": "no-store" } });
}
