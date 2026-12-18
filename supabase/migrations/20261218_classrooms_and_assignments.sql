-- Migration: Google Classroom-style Classrooms, Invite Links (with toggle & teacher approval), and Assignments

-- 1. Tables
CREATE TABLE IF NOT EXISTS public.classrooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL DEFAULT 'informatics',
  grade smallint NOT NULL DEFAULT 7,
  description text,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE,
  invite_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.classroom_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id uuid NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  UNIQUE (classroom_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.classroom_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id uuid NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  instructions text,
  assignment_type text NOT NULL DEFAULT 'custom' CHECK (assignment_type IN ('curriculum', 'custom')),
  curriculum_node_id text,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  due_at timestamptz,
  max_points integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.classroom_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.classroom_assignments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score numeric,
  teacher_feedback text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  graded_at timestamptz,
  UNIQUE (assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_classrooms_teacher ON public.classrooms(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classroom_members_user ON public.classroom_members(user_id, status);
CREATE INDEX IF NOT EXISTS idx_classroom_members_class ON public.classroom_members(classroom_id, status);
CREATE INDEX IF NOT EXISTS idx_classroom_assignments_class ON public.classroom_assignments(classroom_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_classroom_submissions_assign ON public.classroom_submissions(assignment_id);

-- 2. Private RLS helper functions (non-exposed schema)
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_classroom_teacher(p_classroom_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classrooms c
    WHERE c.id = p_classroom_id AND c.teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION private.is_approved_classroom_member(p_classroom_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classroom_members cm
    WHERE cm.classroom_id = p_classroom_id
      AND cm.user_id = auth.uid()
      AND cm.status = 'approved'
  );
$$;

-- 3. Enable RLS & Policies
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_submissions ENABLE ROW LEVEL SECURITY;

-- classrooms policies
DROP POLICY IF EXISTS "classrooms_select" ON public.classrooms;
CREATE POLICY "classrooms_select" ON public.classrooms
  FOR SELECT TO authenticated
  USING (
    teacher_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.classroom_members cm
      WHERE cm.classroom_id = id AND cm.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "classrooms_insert" ON public.classrooms;
CREATE POLICY "classrooms_insert" ON public.classrooms
  FOR INSERT TO authenticated
  WITH CHECK (teacher_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "classrooms_update" ON public.classrooms;
CREATE POLICY "classrooms_update" ON public.classrooms
  FOR UPDATE TO authenticated
  USING (teacher_id = (SELECT auth.uid()))
  WITH CHECK (teacher_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "classrooms_delete" ON public.classrooms;
CREATE POLICY "classrooms_delete" ON public.classrooms
  FOR DELETE TO authenticated
  USING (teacher_id = (SELECT auth.uid()));

-- classroom_members policies
DROP POLICY IF EXISTS "classroom_members_select" ON public.classroom_members;
CREATE POLICY "classroom_members_select" ON public.classroom_members
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.is_classroom_teacher(classroom_id)
    OR private.is_approved_classroom_member(classroom_id)
  );

DROP POLICY IF EXISTS "classroom_members_update" ON public.classroom_members;
CREATE POLICY "classroom_members_update" ON public.classroom_members
  FOR UPDATE TO authenticated
  USING (private.is_classroom_teacher(classroom_id))
  WITH CHECK (private.is_classroom_teacher(classroom_id));

DROP POLICY IF EXISTS "classroom_members_delete" ON public.classroom_members;
CREATE POLICY "classroom_members_delete" ON public.classroom_members
  FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR private.is_classroom_teacher(classroom_id)
  );

-- classroom_assignments policies
DROP POLICY IF EXISTS "classroom_assignments_select" ON public.classroom_assignments;
CREATE POLICY "classroom_assignments_select" ON public.classroom_assignments
  FOR SELECT TO authenticated
  USING (
    private.is_classroom_teacher(classroom_id)
    OR private.is_approved_classroom_member(classroom_id)
  );

DROP POLICY IF EXISTS "classroom_assignments_insert" ON public.classroom_assignments;
CREATE POLICY "classroom_assignments_insert" ON public.classroom_assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND private.is_classroom_teacher(classroom_id)
  );

DROP POLICY IF EXISTS "classroom_assignments_update" ON public.classroom_assignments;
CREATE POLICY "classroom_assignments_update" ON public.classroom_assignments
  FOR UPDATE TO authenticated
  USING (private.is_classroom_teacher(classroom_id))
  WITH CHECK (private.is_classroom_teacher(classroom_id));

DROP POLICY IF EXISTS "classroom_assignments_delete" ON public.classroom_assignments;
CREATE POLICY "classroom_assignments_delete" ON public.classroom_assignments
  FOR DELETE TO authenticated
  USING (private.is_classroom_teacher(classroom_id));

-- classroom_submissions policies
DROP POLICY IF EXISTS "classroom_submissions_select" ON public.classroom_submissions;
CREATE POLICY "classroom_submissions_select" ON public.classroom_submissions
  FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.classroom_assignments a
      WHERE a.id = assignment_id AND private.is_classroom_teacher(a.classroom_id)
    )
  );

DROP POLICY IF EXISTS "classroom_submissions_insert" ON public.classroom_submissions;
CREATE POLICY "classroom_submissions_insert" ON public.classroom_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.classroom_assignments a
      WHERE a.id = assignment_id AND private.is_approved_classroom_member(a.classroom_id)
    )
  );

DROP POLICY IF EXISTS "classroom_submissions_update" ON public.classroom_submissions;
CREATE POLICY "classroom_submissions_update" ON public.classroom_submissions
  FOR UPDATE TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.classroom_assignments a
      WHERE a.id = assignment_id AND private.is_classroom_teacher(a.classroom_id)
    )
  )
  WITH CHECK (
    student_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.classroom_assignments a
      WHERE a.id = assignment_id AND private.is_classroom_teacher(a.classroom_id)
    )
  );

-- 4. RPCs for Invite Link lookup, Join Request, Member listing, and Submission listing
CREATE OR REPLACE FUNCTION public.lookup_classroom_by_code(p_invite_code text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := lower(trim(COALESCE(p_invite_code, '')));
  v_class record;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT
    c.id, c.name, c.subject, c.grade, c.description, c.teacher_id, c.invite_enabled,
    p.full_name AS teacher_name
  INTO v_class
  FROM public.classrooms c
  JOIN public.profiles p ON p.id = c.teacher_id
  WHERE lower(c.invite_code) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  IF v_class.teacher_id = v_uid THEN
    v_status := 'teacher';
  ELSE
    SELECT cm.status INTO v_status
    FROM public.classroom_members cm
    WHERE cm.classroom_id = v_class.id AND cm.user_id = v_uid;
    v_status := COALESCE(v_status, 'none');
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'id', v_class.id,
    'name', v_class.name,
    'subject', v_class.subject,
    'grade', v_class.grade,
    'description', v_class.description,
    'teacher_name', v_class.teacher_name,
    'invite_enabled', v_class.invite_enabled,
    'my_status', v_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_classroom_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_classroom_by_code(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_join_classroom(p_invite_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := lower(trim(COALESCE(p_invite_code, '')));
  v_class record;
  v_existing text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT id, name, teacher_id, invite_enabled
  INTO v_class
  FROM public.classrooms
  WHERE lower(invite_code) = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy lớp học với mã hoặc đường link này.' USING ERRCODE = 'P0002';
  END IF;

  IF v_class.teacher_id = v_uid THEN
    RETURN jsonb_build_object('classroom_id', v_class.id, 'status', 'teacher');
  END IF;

  SELECT status INTO v_existing
  FROM public.classroom_members
  WHERE classroom_id = v_class.id AND user_id = v_uid;

  IF v_existing = 'approved' THEN
    RETURN jsonb_build_object('classroom_id', v_class.id, 'status', 'approved');
  END IF;

  IF NOT v_class.invite_enabled THEN
    RAISE EXCEPTION 'Đường link tham gia lớp học này hiện đang tắt bởi giáo viên.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.classroom_members (classroom_id, user_id, status, requested_at, reviewed_at)
  VALUES (v_class.id, v_uid, 'pending', now(), NULL)
  ON CONFLICT (classroom_id, user_id)
  DO UPDATE SET status = 'pending', requested_at = now(), reviewed_at = NULL;

  RETURN jsonb_build_object('classroom_id', v_class.id, 'status', 'pending');
END;
$$;

REVOKE ALL ON FUNCTION public.request_join_classroom(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_join_classroom(text) TO authenticated;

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
  reviewed_at timestamptz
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
    cm.reviewed_at
  FROM public.classroom_members cm
  JOIN public.profiles p ON p.id = cm.user_id
  WHERE cm.classroom_id = p_classroom_id
    AND (v_is_teacher OR cm.status = 'approved')
  ORDER BY
    CASE cm.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
    cm.requested_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_classroom_members_with_profiles(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_classroom_members_with_profiles(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_assignment_submissions_with_profiles(p_assignment_id uuid)
RETURNS TABLE (
  id uuid,
  assignment_id uuid,
  student_id uuid,
  username text,
  full_name text,
  avatar_id text,
  answers jsonb,
  score numeric,
  teacher_feedback text,
  status text,
  submitted_at timestamptz,
  graded_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_class_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT a.classroom_id INTO v_class_id
  FROM public.classroom_assignments a
  WHERE a.id = p_assignment_id;

  IF v_class_id IS NULL OR NOT private.is_classroom_teacher(v_class_id) THEN
    RAISE EXCEPTION 'Teacher access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    s.id,
    s.assignment_id,
    s.student_id,
    p.username,
    p.full_name,
    p.avatar_id,
    s.answers,
    s.score,
    s.teacher_feedback,
    s.status,
    s.submitted_at,
    s.graded_at
  FROM public.classroom_submissions s
  JOIN public.profiles p ON p.id = s.student_id
  WHERE s.assignment_id = p_assignment_id
  ORDER BY s.submitted_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_assignment_submissions_with_profiles(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_assignment_submissions_with_profiles(uuid) TO authenticated;
