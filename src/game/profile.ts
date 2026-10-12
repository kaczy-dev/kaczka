// Profil gracza (nick + awatar) powiązany z kontem Google.
import { supabase } from "@/integrations/supabase/client";

export const AVATARS = ["🦆", "🐤", "🐥", "🦢", "🪿", "🐸", "🐊", "🦩", "😎", "👑", "🔥", "💀"] as const;

export interface Profile {
  user_id: string;
  nick: string;
  avatar: string;
}

export async function fetchMyProfile(): Promise<Profile | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("user_id, nick, avatar")
    .eq("user_id", u.user.id)
    .maybeSingle();
  if (error) throw error;
  if (data) return data;
  // Konto sprzed automatycznego zakładania profilu — tworzymy je teraz.
  const nick = (u.user.user_metadata?.name as string | undefined)?.slice(0, 20) || "Kaczor";
  const { data: created, error: e2 } = await supabase
    .from("profiles")
    .insert({ user_id: u.user.id, nick: nick.length >= 2 ? nick : "Kaczor" })
    .select("user_id, nick, avatar")
    .single();
  if (e2) throw e2;
  return created;
}

export async function updateMyProfile(patch: { nick?: string; avatar?: string }): Promise<Profile> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Zaloguj się, aby edytować profil");
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", u.user.id)
    .select("user_id, nick, avatar")
    .single();
  if (error) throw error;
  window.dispatchEvent(new Event("kaczygang:profile"));
  return data;
}
