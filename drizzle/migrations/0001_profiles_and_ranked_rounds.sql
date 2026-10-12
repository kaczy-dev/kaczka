CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nick text NOT NULL DEFAULT 'Kaczor',
  avatar text NOT NULL DEFAULT '🦆',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profile sa publiczne do odczytu" ON public.profiles
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Gracz tworzy wlasny profil" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Gracz edytuje wlasny profil" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Walidacja nicku i awatara (dlugosci) przez trigger
CREATE OR REPLACE FUNCTION public.validate_profile()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.nick := left(btrim(NEW.nick), 20);
  IF length(NEW.nick) < 2 THEN RAISE EXCEPTION 'Nick musi miec 2-20 znakow'; END IF;
  IF length(NEW.avatar) > 16 THEN RAISE EXCEPTION 'Nieprawidlowy awatar'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER profiles_validate BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_profile();

-- Profil zakladany automatycznie przy pierwszym logowaniu Google
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text;
BEGIN
  n := left(coalesce(nullif(btrim(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1), 'Kaczor'), 20);
  IF length(n) < 2 THEN n := 'Kaczor'; END IF;
  INSERT INTO public.profiles (user_id, nick) VALUES (NEW.id, n) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created_profile AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- Ranking: konto gracza, awatar i wygrane rundy
ALTER TABLE public.leaderboard_entries ADD COLUMN user_id uuid;
ALTER TABLE public.leaderboard_entries ADD COLUMN avatar text;
ALTER TABLE public.leaderboard_entries ADD COLUMN rounds_won integer NOT NULL DEFAULT 0;
CREATE INDEX leaderboard_entries_user_idx ON public.leaderboard_entries (user_id);

-- Wpis z kontem moze dodac tylko wlasciciel tego konta
DROP POLICY "Kazdy moze zglosic swoj wynik" ON public.leaderboard_entries;
CREATE POLICY "Kazdy moze zglosic swoj wynik" ON public.leaderboard_entries
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());