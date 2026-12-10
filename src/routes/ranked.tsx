import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/ranked")({
  head: () => ({ meta: [{ title: "Arena rankingowa — Kaczygang" }] }),
});
