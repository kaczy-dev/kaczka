ALTER TABLE public.ranked_arena_sessions
  ADD COLUMN boost_available_at timestamptz,
  ADD COLUMN boost_used boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE FUNCTION public.ranked_arena_event_turn(arena_user uuid, expected_action integer DEFAULT NULL, activate_boost boolean DEFAULT false)
RETURNS TABLE (
  round_no integer,
  points integer,
  hp integer,
  max_hp integer,
  next_action integer,
  retry_after_ms integer,
  boost_status text,
  boost_wait_ms integer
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
  boost_threshold integer;
BEGIN
  IF player IS NULL OR player IS DISTINCT FROM arena_user THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.ranked_arena_sessions (user_id) VALUES (player)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT s.* INTO STRICT session FROM public.ranked_arena_sessions AS s
  WHERE s.user_id = player FOR UPDATE;
  action_time := clock_timestamp();
  boost_threshold := CASE session.round_no % 3
    WHEN 1 THEN 500 -- Ryk trybun
    WHEN 2 THEN 300 -- Ekspres Niebuszewo
    ELSE 1000       -- Sztorm nad Odrą
  END;

  IF activate_boost AND expected_action = session.next_action
     AND session.boost_available_at > action_time AND NOT session.boost_used THEN
    session.boost_available_at := action_time;
    session.next_action := session.next_action + 1;
    UPDATE public.ranked_arena_sessions AS s
    SET boost_available_at = session.boost_available_at, next_action = session.next_action
    WHERE s.user_id = player;
  ELSIF NOT activate_boost AND expected_action = session.next_action
     AND (session.last_action_at IS NULL
          OR action_time >= session.last_action_at + interval_ms * interval '1 millisecond') THEN
    IF NOT session.boost_used AND session.boost_available_at <= action_time THEN
      session.hp := session.hp - 20;
      session.boost_used := true;
    ELSE
      session.hp := session.hp - 10;
    END IF;
    session.next_action := session.next_action + 1;
    session.last_action_at := action_time;

    IF session.hp <= 0 THEN
      IF session.points = 1000 THEN
        INSERT INTO public.ranked_arena_wins (user_id, round_no, won_at)
        VALUES (player, session.round_no, action_time)
        ON CONFLICT ON CONSTRAINT ranked_arena_wins_pkey DO NOTHING;
        session.round_no := session.round_no + 1;
        session.points := 0;
        session.boost_available_at := NULL;
        session.boost_used := false;
      ELSE
        session.points := session.points + 100;
        IF session.points = boost_threshold THEN
          session.boost_available_at := action_time + interval '10 seconds';
        END IF;
      END IF;
      session.hp := CASE WHEN session.points < 1000 THEN 20
        WHEN session.round_no % 3 = 0 THEN 120 ELSE 80 END;
    END IF;

    UPDATE public.ranked_arena_sessions AS s
    SET round_no = session.round_no, points = session.points, hp = session.hp,
        next_action = session.next_action, last_action_at = session.last_action_at,
        boost_available_at = session.boost_available_at, boost_used = session.boost_used
    WHERE s.user_id = player;
  END IF;

  RETURN QUERY SELECT session.round_no, session.points, session.hp,
    CASE WHEN session.points < 1000 THEN 20
      WHEN session.round_no % 3 = 0 THEN 120 ELSE 80 END,
    session.next_action,
    GREATEST(0, interval_ms - CEIL(EXTRACT(EPOCH FROM (action_time - session.last_action_at)) * 1000))::integer,
    CASE
      WHEN session.boost_used THEN 'spent'
      WHEN session.boost_available_at IS NULL THEN 'none'
      WHEN session.boost_available_at <= action_time THEN 'active'
      ELSE 'pending'
    END,
    GREATEST(0, CEIL(EXTRACT(EPOCH FROM (session.boost_available_at - action_time)) * 1000))::integer;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.ranked_arena_event_turn(uuid, integer, boolean) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.ranked_arena_event_turn(uuid, integer, boolean) TO authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.ranked_arena_turn(arena_user uuid, expected_action integer DEFAULT NULL)
RETURNS TABLE (
  round_no integer,
  points integer,
  hp integer,
  max_hp integer,
  next_action integer,
  retry_after_ms integer
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT t.round_no, t.points, t.hp, t.max_hp, t.next_action, t.retry_after_ms
  FROM public.ranked_arena_event_turn(arena_user, expected_action, false) AS t;
$$;
