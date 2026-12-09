import { streamText } from "ai";
import { z } from "zod";
import { getOpenAIModel } from "./openai.server";

const CaptionInput = z.object({
  image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,/).max(2_000_000),
  level: z.number().int().min(1).max(100000),
  nick: z.string().max(40).optional(),
});

const INSTRUCTIONS = `Jesteś kronikarzem kaczego gangu w grze „Kaczygang” (idle/clicker RPG na bagnach).
Na podstawie zrzutu ekranu napisz jeden osobisty, zabawny podpis po polsku opisujący przygodę gracza — 1 zdanie, maks. 80 znaków, bez cudzysłowów, może mieć 1 emoji.
Odnieś się do tego, co widać (moby, boss, drop, poziom, statystyki). Jeśli obraz nie jest z gry, napisz krótki zabawny podpis o kaczce.`;

export async function handleCaption(request: Request): Promise<Response> {
  const model = getOpenAIModel();
  if (!model) return Response.json({ error: "Podpisy AI są chwilowo niedostępne." }, { status: 503 });
  let input: z.infer<typeof CaptionInput>;
  try {
    input = CaptionInput.parse(await request.json());
  } catch {
    return Response.json({ error: "Nieprawidłowe zdjęcie." }, { status: 400 });
  }
  const result = streamText({
    model,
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
    providerOptions: { openai: { store: false } },
  });
  return result.toTextStreamResponse({ headers: { "Cache-Control": "no-store" } });
}
