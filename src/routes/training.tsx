import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/training")({
  head: () => ({ meta: [{ title: "Trening bossów — Kaczygang" }] }),
});
