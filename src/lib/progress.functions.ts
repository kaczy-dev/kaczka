import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";

/** Pobiera zapisany w chmurze postęp zalogowanego gracza (RLS: tylko własny wiersz). */
export const getCloudProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("player_progress")
      .select("progress, updated_at")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

/** Nadpisuje chmurowy postęp zalogowanego gracza (upsert po user_id). */
export const saveCloudProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { progress: Record<string, unknown> }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("player_progress")
      .upsert({
        user_id: context.userId,
        progress: (data.progress ?? {}) as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });
