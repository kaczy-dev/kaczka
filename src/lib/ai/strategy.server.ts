import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.server";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const MODEL = "openai/gpt-6-astra";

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
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "Strategie AI są chwilowo niedostępne." }, { status: 500 });
  let input: z.infer<typeof StrategyInput>;
  try {
    input = StrategyInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Wybierz cel rozgrywki." }, { status: 400 });
  }
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  const result = streamText({
    model: provider.responses(MODEL),
    instructions: INSTRUCTIONS,
    messages: [{
      role: "user",
      content: `Mój cel: ${GOALS[input.goal]}${input.note ? `\nDodatkowo: ${input.note}` : ""}
Statystyki: ${JSON.stringify(input.stats)}
Osiągnięcia: ${JSON.stringify(input.achievements)}
Dziennik zdarzeń (ostatnie ${input.events.days} dni): ${JSON.stringify(input.events)}`,
    }],
    abortSignal: request.signal,
    providerOptions: {
      openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] },
    },
  });
  return withLovableAiGatewayRunIdHeader(result.toTextStreamResponse(), runIdFetch);
}
