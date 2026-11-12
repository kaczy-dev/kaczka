import { createFileRoute } from "@tanstack/react-router";
import { handleCaption } from "@/lib/ai/caption.server";

export const Route = createFileRoute("/api/caption")({
  server: { handlers: { POST: ({ request }) => handleCaption(request) } },
});
