CREATE OR REPLACE FUNCTION public.global_rounds_rank(_user_id uuid)
RETURNS TABLE (rank integer, total integer, rounds_won integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH best AS (
    SELECT user_id, MAX(rounds_won) AS rw
    FROM public.leaderboard_entries
    WHERE user_id IS NOT NULL
    GROUP BY user_id
  ), me AS (
    SELECT rw FROM best WHERE user_id = _user_id
  )
  SELECT
    (SELECT COUNT(*)::int + 1 FROM best WHERE best.rw > (SELECT rw FROM me)) AS rank,
    (SELECT COUNT(*)::int FROM best) AS total,
    (SELECT rw::int FROM me) AS rounds_won
  WHERE EXISTS (SELECT 1 FROM me);
$$;
GRANT EXECUTE ON FUNCTION public.global_rounds_rank(uuid) TO anon, authenticated;