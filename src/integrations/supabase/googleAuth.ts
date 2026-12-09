import { supabase } from "./client";

export async function signInWithGoogle(path: "/" | "/ranked" = "/") {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: path === "/" ? window.location.origin : new URL(path, window.location.origin).href },
  });
}
