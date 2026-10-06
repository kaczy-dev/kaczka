CREATE TABLE public.player_progress (
  user_id uuid NOT NULL PRIMARY KEY,
  progress jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.player_progress TO authenticated;
GRANT ALL ON public.player_progress TO service_role;

ALTER TABLE public.player_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Uzytkownik czyta wlasny postep"
  ON public.player_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Uzytkownik zapisuje wlasny postep"
  ON public.player_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Uzytkownik aktualizuje wlasny postep"
  ON public.player_progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);