CREATE TABLE public.ranked_arena_sessions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  round_no integer NOT NULL DEFAULT 1,
  points integer NOT NULL DEFAULT 0,
  hp integer NOT NULL DEFAULT 20,
  next_action integer NOT NULL DEFAULT 1,
  last_action_at timestamptz
);
--> statement-breakpoint
CREATE TABLE public.ranked_arena_wins (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  round_no integer NOT NULL,
  won_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, round_no)
);
--> statement-breakpoint
CREATE INDEX ranked_arena_wins_won_at_idx ON public.ranked_arena_wins (won_at);
--> statement-breakpoint
ALTER TABLE public.ranked_arena_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ranked_arena_wins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ranked_arena_sessions, public.ranked_arena_wins FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE FUNCTION public.ranked_arena_turn(arena_user uuid, expected_action integer DEFAULT NULL)
RETURNS TABLE (
  round_no integer,
  points integer,
  hp integer,
  max_hp integer,
  next_action integer,
  retry_after_ms integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  player uuid := auth.uid();
  session public.ranked_arena_sessions%ROWTYPE;
  action_time timestamptz;
  interval_ms constant integer := 300;
BEGIN
  IF player IS NULL OR player IS DISTINCT FROM arena_user THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.ranked_arena_sessions (user_id) VALUES (player)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT s.* INTO STRICT session FROM public.ranked_arena_sessions AS s
  WHERE s.user_id = player FOR UPDATE;
  action_time := clock_timestamp();

  IF expected_action = session.next_action
     AND (session.last_action_at IS NULL
          OR action_time >= session.last_action_at + interval_ms * interval '1 millisecond') THEN
    session.hp := session.hp - 10;
    session.next_action := session.next_action + 1;
    session.last_action_at := action_time;

    IF session.hp <= 0 THEN
      IF session.points = 1000 THEN
        INSERT INTO public.ranked_arena_wins (user_id, round_no, won_at)
        VALUES (player, session.round_no, action_time)
        ON CONFLICT ON CONSTRAINT ranked_arena_wins_pkey DO NOTHING;
        session.round_no := session.round_no + 1;
        session.points := 0;
      ELSE
        session.points := session.points + 100;
      END IF;
      session.hp := CASE WHEN session.points < 1000 THEN 20
        WHEN session.round_no % 3 = 0 THEN 120 ELSE 80 END;
    END IF;

    UPDATE public.ranked_arena_sessions AS s
    SET round_no = session.round_no, points = session.points, hp = session.hp,
        next_action = session.next_action, last_action_at = session.last_action_at
    WHERE s.user_id = player;
  END IF;

  RETURN QUERY SELECT session.round_no, session.points, session.hp,
    CASE WHEN session.points < 1000 THEN 20
      WHEN session.round_no % 3 = 0 THEN 120 ELSE 80 END,
    session.next_action,
    GREATEST(0, interval_ms - CEIL(EXTRACT(EPOCH FROM (action_time - session.last_action_at)) * 1000))::integer;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.ranked_arena_turn(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ranked_arena_turn(uuid, integer) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.ranked_arena_standings(this_week boolean DEFAULT false)
RETURNS TABLE (place integer, nick text, avatar text, wins integer, is_me boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH totals AS (
    SELECT w.user_id, count(*)::integer AS wins
    FROM public.ranked_arena_wins AS w
    WHERE NOT this_week
       OR w.won_at >= (date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
    GROUP BY w.user_id
  )
  SELECT row_number() OVER (ORDER BY t.wins DESC, t.user_id)::integer,
    COALESCE(p.nick, 'Kaczor'), COALESCE(p.avatar, '🦆'),
    t.wins, COALESCE(t.user_id = auth.uid(), false)
  FROM totals AS t
  LEFT JOIN public.profiles AS p ON p.user_id = t.user_id
  ORDER BY t.wins DESC, t.user_id
  LIMIT 50;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.ranked_arena_standings(boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ranked_arena_standings(boolean) TO anon, authenticated;
