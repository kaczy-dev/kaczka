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

const CaptionInput = z.object({
  image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,/).max(2_000_000),
  level: z.number().int().min(1).max(100000),
  nick: z.string().max(40).optional(),
});

const INSTRUCTIONS = `Jesteś kronikarzem kaczego gangu w grze „Kaczygang” (idle/clicker RPG na bagnach).
Na podstawie zrzutu ekranu napisz jeden osobisty, zabawny podpis po polsku opisujący przygodę gracza — 1 zdanie, maks. 80 znaków, bez cudzysłowów, może mieć 1 emoji.
Odnieś się do tego, co widać (moby, boss, drop, poziom, statystyki). Jeśli obraz nie jest z gry, napisz krótki zabawny podpis o kaczce.`;

export async function handleCaption(request: Request): Promise<Response> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "Podpisy AI są chwilowo niedostępne." }, { status: 500 });
  let input: z.infer<typeof CaptionInput>;
  try {
    input = CaptionInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Nieprawidłowe zdjęcie." }, { status: 400 });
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
        content: [
          { type: "text", text: `Gracz${input.nick ? ` ${input.nick}` : ""}, poziom ${input.level}. Podpisz ten zrzut.` },
          { type: "image", image: new URL(input.image) },
        ],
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
