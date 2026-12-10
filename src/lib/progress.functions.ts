import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { z } from "zod";

/** Pobiera zapisany w chmurze postęp zalogowanego gracza (RLS: tylko własny wiersz). */
export const getCloudProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ data: input, context }) => {
    if (input.userId !== context.userId) throw new Error("Cloud sync account changed");
    const { data, error } = await context.supabase
      .from("player_progress")
      .select("progress, updated_at")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

/** Zapisuje postęp tylko wtedy, gdy odczytany wiersz nadal jest aktualny. */
export const saveCloudProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      userId: z.string().uuid(),
      expectedUpdatedAt: z.string().datetime({ offset: true }).nullable(),
      progress: z.record(z.string(), z.unknown()),
    }),
  )
  .handler(async ({ data, context }) => {
    if (data.userId !== context.userId) throw new Error("Cloud sync account changed");

    const progress = data.progress as NonNullable<Json>;
    if (data.expectedUpdatedAt === null) {
      const { error } = await context.supabase.from("player_progress").insert({
        user_id: context.userId,
        progress,
        updated_at: new Date().toISOString(),
      });
      if (error?.code === "23505") return { ok: false };
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    const updatedAt = new Date(
      Math.max(Date.now(), Date.parse(data.expectedUpdatedAt) + 1),
    ).toISOString();
    const { data: updated, error } = await context.supabase
      .from("player_progress")
      .update({ progress, updated_at: updatedAt })
      .eq("user_id", context.userId)
      .eq("updated_at", data.expectedUpdatedAt)
      .select("updated_at")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { ok: updated !== null };
  });
