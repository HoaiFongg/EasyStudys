-- Migration: Online/Offline presence + Same School / Same Classmates RPC
-- 1. Add presence columns to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_profiles_school_class
  ON public.profiles (lower(trim(school_name)), lower(trim(class_name)))
  WHERE is_active = true AND school_name IS NOT NULL;

-- 2. Heartbeat RPC for authenticated users to update their own online status
CREATE OR REPLACE FUNCTION public.ping_presence(p_is_online boolean DEFAULT true)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET
    is_online = COALESCE(p_is_online, true),
    last_seen_at = now()
  WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.ping_presence(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ping_presence(boolean) TO authenticated;

-- 3. Classmates & Schoolmates RPC (returns safe, non-sensitive fields only)
CREATE OR REPLACE FUNCTION public.get_school_classmates()
RETURNS TABLE (
  id uuid,
  username text,
  full_name text,
  avatar_id text,
  grade smallint,
  school_name text,
  class_name text,
  xp integer,
  streak_days integer,
  completed_lessons bigint,
  is_online boolean,
  last_seen_at timestamptz,
  match_type text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_school text;
  v_class text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT
    NULLIF(lower(trim(p.school_name)), ''),
    NULLIF(lower(trim(p.class_name)), '')
  INTO v_school, v_class
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF v_school IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.full_name,
    p.avatar_id,
    p.grade,
    p.school_name,
    p.class_name,
    COALESCE(up.xp, 0) AS xp,
    COALESCE(up.streak_days, 0) AS streak_days,
    COALESCE((SELECT COUNT(*) FROM public.node_mastery nm WHERE nm.user_id = p.id AND nm.is_completed = true), 0) AS completed_lessons,
    p.is_online,
    p.last_seen_at,
    CASE
      WHEN v_class IS NOT NULL AND NULLIF(lower(trim(p.class_name)), '') = v_class THEN 'class'
      ELSE 'school'
    END AS match_type
  FROM public.profiles p
  LEFT JOIN public.user_progress up ON up.user_id = p.id
  WHERE p.is_active = true
    AND NULLIF(lower(trim(p.school_name)), '') = v_school
  ORDER BY
    CASE WHEN v_class IS NOT NULL AND NULLIF(lower(trim(p.class_name)), '') = v_class THEN 0 ELSE 1 END,
    COALESCE(up.xp, 0) DESC,
    p.full_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_school_classmates() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_school_classmates() TO authenticated;

-- 4. Update admin_list_users_full to include is_online and last_seen_at
DROP FUNCTION IF EXISTS public.admin_list_users_full();

CREATE OR REPLACE FUNCTION public.admin_list_users_full()
RETURNS TABLE (
  id uuid, email text, username text, full_name text, role text, grade smallint,
  school_name text, class_name text, avatar_id text, is_active boolean, admin_note text,
  email_confirmed boolean, created_at timestamptz, last_login_at timestamptz,
  is_online boolean, last_seen_at timestamptz,
  selected_subject text, xp integer, streak_days integer, completed_lessons bigint, total_stars bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    COALESCE(p.contact_email, CASE WHEN u.email LIKE '%@users.easystudys.local' THEN NULL ELSE u.email END)::text AS email,
    p.username, p.full_name, p.role, p.grade, p.school_name, p.class_name, p.avatar_id,
    p.is_active, p.admin_note,
    (p.contact_email IS NOT NULL OR (u.email NOT LIKE '%@users.easystudys.local' AND u.email_confirmed_at IS NOT NULL)) AS email_confirmed,
    p.created_at,
    COALESCE(p.last_login_at, u.last_sign_in_at) AS last_login_at,
    p.is_online,
    p.last_seen_at,
    COALESCE(up.selected_subject, 'informatics') AS selected_subject,
    COALESCE(up.xp, 0) AS xp,
    COALESCE(up.streak_days, 0) AS streak_days,
    COALESCE((SELECT COUNT(*) FROM public.node_mastery nm WHERE nm.user_id = p.id AND nm.is_completed = true), 0) AS completed_lessons,
    COALESCE((SELECT SUM(nm.stars) FROM public.node_mastery nm WHERE nm.user_id = p.id), 0) AS total_stars
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  LEFT JOIN public.user_progress up ON up.user_id = p.id
  ORDER BY p.created_at DESC;
END;
$$;
