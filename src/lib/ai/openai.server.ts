import { createOpenAI } from "@ai-sdk/openai";

export function getOpenAIModel() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  return createOpenAI({ apiKey }).responses(process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini");
}
