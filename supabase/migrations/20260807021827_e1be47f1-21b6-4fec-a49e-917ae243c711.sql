CREATE TABLE public.leaderboard_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL,
  nick TEXT NOT NULL CHECK (char_length(nick) BETWEEN 2 AND 20),
  level INTEGER NOT NULL CHECK (level >= 1 AND level <= 100000),
  dps INTEGER NOT NULL CHECK (dps >= 0 AND dps <= 1000000000),
  click_dmg INTEGER NOT NULL DEFAULT 0 CHECK (click_dmg >= 0 AND click_dmg <= 1000000000),
  prestige INTEGER NOT NULL DEFAULT 0 CHECK (prestige >= 0 AND prestige <= 100000),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX leaderboard_entries_rank_idx ON public.leaderboard_entries (level DESC, dps DESC);
CREATE INDEX leaderboard_entries_created_at_idx ON public.leaderboard_entries (created_at DESC);

GRANT SELECT, INSERT ON public.leaderboard_entries TO anon;
GRANT SELECT, INSERT ON public.leaderboard_entries TO authenticated;
GRANT ALL ON public.leaderboard_entries TO service_role;

ALTER TABLE public.leaderboard_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ranking jest publiczny do odczytu"
  ON public.leaderboard_entries FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Kazdy moze zglosic swoj wynik"
  ON public.leaderboard_entries FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);