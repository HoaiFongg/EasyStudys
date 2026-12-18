-- Migration: Support 'teacher' account role & restrict classroom creation/disbanding to teachers only

-- 1. Allow 'teacher' in profiles.role check constraint
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'teacher', 'admin'));

-- 2. Update handle_new_user() trigger to preserve 'teacher' role from raw_app_meta_data
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_grade smallint;
  v_full_name text;
  v_username text;
  v_avatar_id text;
  v_school text;
  v_class text;
  v_role text;
BEGIN
  v_grade := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'grade', '')::smallint, 3);
  IF v_grade < 1 OR v_grade > 12 THEN
    v_grade := 3;
  END IF;

  v_full_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(NEW.email, 'user'), '@', 1));
  v_username := NULLIF(lower(regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'username', ''), '[^a-zA-Z0-9_]', '', 'g')), '');
  v_avatar_id := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'avatar_id', ''), 'tin_bot');
  v_school := NULLIF(trim(NEW.raw_user_meta_data ->> 'school_name'), '');
  v_class := NULLIF(trim(NEW.raw_user_meta_data ->> 'class_name'), '');

  v_role := COALESCE(NEW.raw_app_meta_data ->> 'role', 'student');
  IF v_role NOT IN ('student', 'teacher', 'admin') THEN
    v_role := 'student';
    UPDATE auth.users
    SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"student"}'::jsonb
    WHERE id = NEW.id;
  END IF;

  INSERT INTO public.profiles (id, username, full_name, role, grade, school_name, class_name, avatar_id, last_login_at)
  VALUES (
    NEW.id,
    v_username,
    v_full_name,
    v_role,
    v_grade,
    v_school,
    v_class,
    v_avatar_id,
    now()
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_progress (user_id, selected_grade, avatar_config)
  VALUES (
    NEW.id,
    v_grade,
    jsonb_build_object('base', v_avatar_id, 'hat', 'none', 'color', '#38b764')
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.security_audit_logs (actor_id, target_user_id, event_type, details)
  VALUES (
    NEW.id,
    NEW.id,
    'user_registered',
    jsonb_build_object('email', NEW.email, 'grade', v_grade, 'role', v_role)
  );

  RETURN NEW;
END;
$function$;

-- 3. Update register_username_account to accept p_role ('student' or 'teacher')
DROP FUNCTION IF EXISTS public.register_username_account(text, text, text, smallint, text, text, text);

CREATE OR REPLACE FUNCTION public.register_username_account(
  p_username text,
  p_password text,
  p_full_name text,
  p_grade smallint DEFAULT 3,
  p_school_name text DEFAULT NULL,
  p_class_name text DEFAULT NULL,
  p_avatar_id text DEFAULT 'tin_bot',
  p_role text DEFAULT 'student'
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
  v_role text := CASE WHEN lower(trim(COALESCE(p_role, 'student'))) = 'teacher' THEN 'teacher' ELSE 'student' END;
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
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', v_role),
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

  RETURN jsonb_build_object('id', v_user_id, 'username', v_username, 'email', v_internal_email, 'role', v_role);
END;
$$;

REVOKE ALL ON FUNCTION public.register_username_account(text, text, text, smallint, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_username_account(text, text, text, smallint, text, text, text, text) TO anon, authenticated;

-- 4. Restrict classroom creation & disbanding (DELETE) to 'teacher' role only
DROP POLICY IF EXISTS "classrooms_insert" ON public.classrooms;
CREATE POLICY "classrooms_insert" ON public.classrooms
  FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role = 'teacher'
    )
  );

DROP POLICY IF EXISTS "classrooms_delete" ON public.classrooms;
CREATE POLICY "classrooms_delete" ON public.classrooms
  FOR DELETE TO authenticated
  USING (
    teacher_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid()) AND p.role = 'teacher'
    )
  );
