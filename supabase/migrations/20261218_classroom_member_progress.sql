-- Migration: Include student learning progress & classroom submission stats in list_classroom_members_with_profiles

DROP FUNCTION IF EXISTS public.list_classroom_members_with_profiles(uuid);

CREATE OR REPLACE FUNCTION public.list_classroom_members_with_profiles(p_classroom_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  username text,
  full_name text,
  avatar_id text,
  grade smallint,
  status text,
  is_online boolean,
  last_seen_at timestamptz,
  requested_at timestamptz,
  reviewed_at timestamptz,
  xp integer,
  streak_days integer,
  completed_lessons bigint,
  total_stars bigint,
  submitted_count bigint,
  avg_score numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_teacher boolean;
  v_is_approved boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  v_is_teacher := private.is_classroom_teacher(p_classroom_id);
  v_is_approved := private.is_approved_classroom_member(p_classroom_id);

  IF NOT v_is_teacher AND NOT v_is_approved THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    cm.id,
    cm.user_id,
    p.username,
    p.full_name,
    p.avatar_id,
    p.grade,
    cm.status,
    p.is_online,
    p.last_seen_at,
    cm.requested_at,
    cm.reviewed_at,
    COALESCE(up.xp, 0) AS xp,
    COALESCE(up.streak_days, 0) AS streak_days,
    COALESCE((SELECT COUNT(*) FROM public.node_mastery nm WHERE nm.user_id = cm.user_id AND nm.is_completed = true), 0) AS completed_lessons,
    COALESCE((SELECT SUM(nm.stars) FROM public.node_mastery nm WHERE nm.user_id = cm.user_id), 0) AS total_stars,
    COALESCE((
      SELECT COUNT(*)
      FROM public.classroom_submissions cs
      JOIN public.classroom_assignments ca ON ca.id = cs.assignment_id
      WHERE ca.classroom_id = p_classroom_id AND cs.student_id = cm.user_id
    ), 0) AS submitted_count,
    (
      SELECT ROUND(AVG(cs.score), 1)
      FROM public.classroom_submissions cs
      JOIN public.classroom_assignments ca ON ca.id = cs.assignment_id
      WHERE ca.classroom_id = p_classroom_id AND cs.student_id = cm.user_id AND cs.score IS NOT NULL
    ) AS avg_score
  FROM public.classroom_members cm
  JOIN public.profiles p ON p.id = cm.user_id
  LEFT JOIN public.user_progress up ON up.user_id = cm.user_id
  WHERE cm.classroom_id = p_classroom_id
    AND (v_is_teacher OR cm.status = 'approved')
  ORDER BY
    CASE cm.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
    COALESCE(up.xp, 0) DESC,
    cm.requested_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_classroom_members_with_profiles(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_classroom_members_with_profiles(uuid) TO authenticated;
