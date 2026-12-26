import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/training")({
  validateSearch: (search: Record<string, unknown>): {
    walk?: "lucznicza";
    from?: "campaign" | "arena" | "training";
    arena?: "lucznicza";
  } => {
    if (search.walk !== "lucznicza") {
      return search.arena === "lucznicza" ? { arena: "lucznicza" } : {};
    }
    const { from } = search;
    return from === "campaign" || from === "arena" || from === "training"
      ? { walk: "lucznicza", from }
      : { walk: "lucznicza" };
  },
  head: () => ({ meta: [{ title: "Trening bossów — Kaczygang" }] }),
});
