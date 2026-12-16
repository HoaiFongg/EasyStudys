-- Run this in Supabase Dashboard -> SQL Editor if not applied via MCP
-- 1. Optional linked email column on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS contact_email text UNIQUE;

-- 2. Resolve login email by username OR linked contact_email OR auth email
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT u.email
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.username = lower(trim(p_identifier))
     OR lower(p.contact_email) = lower(trim(p_identifier))
     OR lower(u.email) = lower(trim(p_identifier))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_login_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO anon, authenticated;

-- 3. Username-only registration RPC (always creates 'student' role, auto-confirms synthetic internal email)
CREATE OR REPLACE FUNCTION public.register_username_account(
  p_username text,
  p_password text,
  p_full_name text,
  p_grade smallint DEFAULT 3,
  p_school_name text DEFAULT NULL,
  p_class_name text DEFAULT NULL,
  p_avatar_id text DEFAULT 'tin_bot'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username text := lower(trim(COALESCE(p_username, '')));
  v_full_name text := trim(COALESCE(p_full_name, ''));
  v_grade smallint := COALESCE(p_grade, 3);
  v_avatar text := COALESCE(NULLIF(trim(p_avatar_id), ''), 'tin_bot');
  v_internal_email text;
  v_user_id uuid := gen_random_uuid();
BEGIN
  IF v_username !~ '^[a-z0-9_]{3,24}$' THEN
    RAISE EXCEPTION 'Tên đăng nhập chỉ gồm chữ thường, số, dấu gạch dưới (3–24 ký tự).' USING ERRCODE = '22023';
  END IF;

  IF length(COALESCE(p_password, '')) < 8 THEN
    RAISE EXCEPTION 'Mật khẩu phải có ít nhất 8 ký tự.' USING ERRCODE = '22023';
  END IF;

  IF length(v_full_name) < 2 THEN
    RAISE EXCEPTION 'Vui lòng nhập họ và tên.' USING ERRCODE = '22023';
  END IF;

  IF v_grade < 1 OR v_grade > 12 THEN
    v_grade := 3;
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) THEN
    RAISE EXCEPTION 'Tên đăng nhập "%" đã tồn tại.', v_username USING ERRCODE = '23505';
  END IF;

  v_internal_email := v_username || '@users.easystudys.local';

  IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_internal_email) THEN
    RAISE EXCEPTION 'Tên đăng nhập "%" đã tồn tại.', v_username USING ERRCODE = '23505';
  END IF;

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    phone_change, phone_change_token, email_change_token_current, reauthentication_token,
    is_sso_user, is_anonymous
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_user_id, 'authenticated', 'authenticated', v_internal_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"],"role":"student"}'::jsonb,
    jsonb_build_object(
      'full_name', v_full_name,
      'username', v_username,
      'grade', v_grade,
      'school_name', NULLIF(trim(COALESCE(p_school_name, '')), ''),
      'class_name', NULLIF(trim(COALESCE(p_class_name, '')), ''),
      'avatar_id', v_avatar
    ),
    now(), now(),
    '', '', '', '', '', '', '', '',
    false, false
  );

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  )
  VALUES (
    gen_random_uuid(), v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_internal_email),
    'email', v_user_id::text, now(), now(), now()
  );

  RETURN jsonb_build_object('id', v_user_id, 'username', v_username, 'email', v_internal_email);
END;
$$;

REVOKE ALL ON FUNCTION public.register_username_account(text, text, text, smallint, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_username_account(text, text, text, smallint, text, text, text) TO anon, authenticated;

-- 4. Update admin_list_users_full to display linked contact_email if present
CREATE OR REPLACE FUNCTION public.admin_list_users_full()
RETURNS TABLE (
  id uuid, email text, username text, full_name text, role text, grade smallint,
  school_name text, class_name text, avatar_id text, is_active boolean, admin_note text,
  email_confirmed boolean, created_at timestamptz, last_login_at timestamptz,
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
