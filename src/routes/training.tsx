import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/training")({
  validateSearch: (search: Record<string, unknown>): { walk?: "lucznicza" } =>
    search.walk === "lucznicza" ? { walk: "lucznicza" } : {},
  head: () => ({ meta: [{ title: "Trening bossów — Kaczygang" }] }),
});
