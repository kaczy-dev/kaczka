import { createFileRoute } from "@tanstack/react-router";
import { handleStrategy } from "@/lib/ai/strategy.server";

export const Route = createFileRoute("/api/strategy")({
  server: { handlers: { POST: ({ request }) => handleStrategy(request) } },
});
