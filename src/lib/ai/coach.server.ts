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

export const CoachInput = z.object({
  style: z.string().trim().min(3).max(600),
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
  }),
});

const INSTRUCTIONS = `Jesteś trenerem w grze „Kaczygang” — idle/clicker RPG o kaczym gangu na bagnach.
Dokładna mechanika (trzymaj się jej, nie wymyślaj innych):
- Siła: +2 obrażenia kliknięcia za punkt i +0,03 do mnożnika krytyka (bazowo ×2, max ×5).
- Zręczność: +1 auto-DPS za punkt i +0,5% szansy na krytyka (bazowo 5%, max 50%).
- Witalność: obecnie NIE daje żadnego bonusu (kaczka nie ma HP i nie może zginąć) — nigdy nie polecaj w nią inwestować.
- Każdy poziom daje punkty statystyk do rozdania; nierozdane punkty to zmarnowana siła.
Broń zwiększa obrażenia kliknięcia; hełm, zbroja i amulet zwiększają auto-DPS. Przedmioty można ulepszać do +10. Odrodzenie (prestiż) daje stały mnożnik.
Runda: zbierasz punkty za moby, po progu pojawia się boss.
Na podstawie stylu walki gracza i jego statystyk daj krótką, konkretną poradę po polsku (maks. ok. 150 słów):
1–2 zdania diagnozy, potem 3–4 punkty z myślnikiem (rozdanie punktów statystyk, ekwipunek/ulepszenia, kiedy prestiż, taktyka na bossa).
Ton luźny, gangsterski, z humorem o kaczkach. Bez nagłówków markdown.`;

export async function handleCoach(request: Request): Promise<Response> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "Porady AI są chwilowo niedostępne." }, { status: 500 });

  let input: z.infer<typeof CoachInput>;
  try {
    input = CoachInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Opisz swój styl walki (3–600 znaków)." }, { status: 400 });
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
    messages: [
      {
        role: "user",
        content: `Mój styl walki: ${input.style}\n\nMoje statystyki: ${JSON.stringify(input.stats)}`,
      },
    ],
    abortSignal: request.signal,
    providerOptions: {
      openai: {
        store: false,
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  return withLovableAiGatewayRunIdHeader(result.toTextStreamResponse(), runIdFetch);
}
