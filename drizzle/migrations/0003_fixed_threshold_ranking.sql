ALTER TABLE public.leaderboard_entries
  ADD COLUMN ranked_rounds_won integer NOT NULL DEFAULT 0
    CHECK (ranked_rounds_won >= 0 AND ranked_rounds_won <= rounds_won);
--> statement-breakpoint
CREATE INDEX leaderboard_entries_ranked_rounds_idx
  ON public.leaderboard_entries (ranked_rounds_won DESC, level DESC)
  WHERE user_id IS NOT NULL AND ranked_rounds_won > 0;
--> statement-breakpoint
CREATE FUNCTION public.global_ranked_rounds_rank(_user_id uuid)
RETURNS TABLE (rank integer, total integer, ranked_rounds_won integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH best AS (
    SELECT user_id, MAX(ranked_rounds_won) AS wins
    FROM public.leaderboard_entries
    WHERE user_id IS NOT NULL AND ranked_rounds_won > 0
    GROUP BY user_id
  ), me AS (
    SELECT wins FROM best WHERE user_id = _user_id
  )
  SELECT
    (SELECT COUNT(*)::int + 1 FROM best WHERE wins > (SELECT wins FROM me)),
    (SELECT COUNT(*)::int FROM best),
    (SELECT wins FROM me)
  WHERE EXISTS (SELECT 1 FROM me);
$$;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.global_ranked_rounds_rank(uuid) TO anon, authenticated;
