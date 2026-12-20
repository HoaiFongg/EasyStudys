import { SubjectId } from '../../packages/domain/types';
import { getSupabaseClient } from '../lib/supabase';

export type ClassroomMemberStatus = 'pending' | 'approved' | 'rejected';

export interface ClassroomSummary {
  id: string;
  name: string;
  subject: SubjectId;
  grade: number;
  description: string | null;
  teacherId: string;
  inviteCode: string;
  inviteEnabled: boolean;
  createdAt: string;
  myRole: 'teacher' | ClassroomMemberStatus;
}

export interface ClassroomLookupResult {
  found: boolean;
  id?: string;
  name?: string;
  subject?: SubjectId;
  grade?: number;
  description?: string | null;
  teacherName?: string;
  inviteEnabled?: boolean;
  myStatus?: 'teacher' | 'none' | ClassroomMemberStatus;
}

export interface ClassroomMemberRow {
  id: string;
  userId: string;
  username: string | null;
  fullName: string;
  avatarId: string;
  grade: number;
  status: ClassroomMemberStatus;
  isOnline: boolean;
  lastSeenAt: string | null;
  requestedAt: string;
  reviewedAt: string | null;
  xp: number;
  streakDays: number;
  completedLessons: number;
  totalStars: number;
  submittedCount: number;
  avgScore: number | null;
}

export interface CustomQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface ClassroomAssignment {
  id: string;
  classroomId: string;
  createdBy: string;
  title: string;
  instructions: string | null;
  assignmentType: 'curriculum' | 'custom';
  curriculumNodeId: string | null;
  questions: CustomQuestion[];
  dueAt: string | null;
  maxPoints: number;
  createdAt: string;
}

export interface ClassroomSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  username?: string | null;
  fullName?: string;
  avatarId?: string;
  answers: {
    text?: string;
    selectedOptions?: Record<string, number>;
  };
  score: number | null;
  teacherFeedback: string | null;
  status: 'submitted' | 'graded';
  submittedAt: string;
  gradedAt: string | null;
}

function generateInviteCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function extractInviteCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://') || trimmed.includes('?')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://easystudys.local/${trimmed.replace(/^\/+/, '')}`);
      const code = url.searchParams.get('class');
      if (code) return code.trim().toLowerCase();
    }
  } catch {
    // Fallback to raw string
  }
  const match = trimmed.match(/[?&]class=([a-zA-Z0-9_-]+)/);
  if (match) return match[1].toLowerCase();
  return trimmed.toLowerCase();
}

export function buildClassroomInviteUrl(inviteCode: string): string {
  if (typeof window === 'undefined') return `?class=${inviteCode}`;
  const url = new URL(window.location.href);
  url.search = `?class=${encodeURIComponent(inviteCode)}`;
  url.hash = '';
  return url.toString();
}

export const ClassroomService = {
  async listMyClassrooms(userId: string): Promise<{ data: ClassroomSummary[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const [{ data: classes, error: cErr }, { data: memberships, error: mErr }] = await Promise.all([
      supabase.from('classrooms').select('*').order('created_at', { ascending: false }),
      supabase.from('classroom_members').select('classroom_id, status').eq('user_id', userId),
    ]);

    if (cErr) return { data: [], error: cErr.message };
    if (mErr) return { data: [], error: mErr.message };

    const statusByClass = new Map<string, ClassroomMemberStatus>();
    for (const m of memberships || []) {
      statusByClass.set(String(m.classroom_id), m.status as ClassroomMemberStatus);
    }

    const result: ClassroomSummary[] = (classes || []).map((c: Record<string, unknown>) => {
      const isTeacher = String(c.teacher_id) === userId;
      return {
        id: String(c.id),
        name: String(c.name),
        subject: (c.subject as SubjectId) || 'informatics',
        grade: Number(c.grade) || 7,
        description: c.description ? String(c.description) : null,
        teacherId: String(c.teacher_id),
        inviteCode: String(c.invite_code),
        inviteEnabled: c.invite_enabled !== false,
        createdAt: String(c.created_at),
        myRole: isTeacher ? 'teacher' : statusByClass.get(String(c.id)) || 'pending',
      };
    });

    return { data: result };
  },

  async createClassroom(input: {
    teacherId: string;
    name: string;
    subject: SubjectId;
    grade: number;
    description?: string;
  }): Promise<{ data?: ClassroomSummary; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase chưa được cấu hình.' };

    const inviteCode = generateInviteCode();
    const { data, error } = await supabase
      .from('classrooms')
      .insert({
        name: input.name.trim(),
        subject: input.subject,
        grade: input.grade,
        description: input.description?.trim() || null,
        teacher_id: input.teacherId,
        invite_code: inviteCode,
        invite_enabled: true,
      })
      .select('*')
      .single();

    if (error || !data) return { error: error?.message || 'Không thể tạo lớp học.' };

    return {
      data: {
        id: String(data.id),
        name: String(data.name),
        subject: (data.subject as SubjectId) || 'informatics',
        grade: Number(data.grade) || 7,
        description: data.description ? String(data.description) : null,
        teacherId: String(data.teacher_id),
        inviteCode: String(data.invite_code),
        inviteEnabled: data.invite_enabled !== false,
        createdAt: String(data.created_at),
        myRole: 'teacher',
      },
    };
  },

  async toggleInviteLink(classroomId: string, enabled: boolean): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('classrooms')
      .update({ invite_enabled: enabled })
      .eq('id', classroomId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async regenerateInviteCode(classroomId: string): Promise<{ inviteCode?: string; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase chưa được cấu hình.' };

    const nextCode = generateInviteCode();
    const { error } = await supabase
      .from('classrooms')
      .update({ invite_code: nextCode })
      .eq('id', classroomId);

    if (error) return { error: error.message };
    return { inviteCode: nextCode };
  },

  async updateClassroom(
    classroomId: string,
    updates: { name: string; subject: SubjectId; grade: number; description?: string }
  ): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('classrooms')
      .update({
        name: updates.name.trim(),
        subject: updates.subject,
        grade: updates.grade,
        description: updates.description?.trim() || null,
      })
      .eq('id', classroomId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async disbandClassroom(classroomId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase.from('classrooms').delete().eq('id', classroomId);
    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async lookupByCode(rawCodeOrLink: string): Promise<{ data?: ClassroomLookupResult; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase chưa được cấu hình.' };

    const code = extractInviteCodeFromInput(rawCodeOrLink);
    if (!code) return { data: { found: false } };

    const { data, error } = await supabase.rpc('lookup_classroom_by_code', { p_invite_code: code });
    if (error) return { error: error.message };

    const d = (data || {}) as Record<string, unknown>;
    if (!d.found) return { data: { found: false } };

    return {
      data: {
        found: true,
        id: String(d.id),
        name: String(d.name),
        subject: (d.subject as SubjectId) || 'informatics',
        grade: Number(d.grade) || 7,
        description: d.description ? String(d.description) : null,
        teacherName: String(d.teacher_name || ''),
        inviteEnabled: Boolean(d.invite_enabled),
        myStatus: (d.my_status as ClassroomLookupResult['myStatus']) || 'none',
      },
    };
  },

  async requestJoin(rawCodeOrLink: string): Promise<{ status?: string; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase chưa được cấu hình.' };

    const code = extractInviteCodeFromInput(rawCodeOrLink);
    const { data, error } = await supabase.rpc('request_join_classroom', { p_invite_code: code });
    if (error) return { error: error.message };
    return { status: String((data as Record<string, unknown>)?.status || 'pending') };
  },

  async listMembers(classroomId: string): Promise<{ data: ClassroomMemberRow[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase.rpc('list_classroom_members_with_profiles', {
      p_classroom_id: classroomId,
    });
    if (error) return { data: [], error: error.message };

    return {
      data: (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        userId: String(row.user_id),
        username: row.username ? String(row.username) : null,
        fullName: String(row.full_name || ''),
        avatarId: String(row.avatar_id || 'tin_bot'),
        grade: Number(row.grade) || 7,
        status: row.status as ClassroomMemberStatus,
        isOnline: Boolean(row.is_online),
        lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : null,
        requestedAt: String(row.requested_at || ''),
        reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
        xp: Number(row.xp) || 0,
        streakDays: Number(row.streak_days) || 0,
        completedLessons: Number(row.completed_lessons) || 0,
        totalStars: Number(row.total_stars) || 0,
        submittedCount: Number(row.submitted_count) || 0,
        avgScore: row.avg_score !== null && row.avg_score !== undefined ? Number(row.avg_score) : null,
      })),
    };
  },

  async reviewMember(memberId: string, status: 'approved' | 'rejected'): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('classroom_members')
      .update({ status, reviewed_at: new Date().toISOString() })
      .eq('id', memberId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async removeMember(memberId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase.from('classroom_members').delete().eq('id', memberId);
    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async listAssignments(classroomId: string): Promise<{ data: ClassroomAssignment[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase
      .from('classroom_assignments')
      .select('*')
      .eq('classroom_id', classroomId)
      .order('created_at', { ascending: false });

    if (error) return { data: [], error: error.message };

    return {
      data: (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        classroomId: String(row.classroom_id),
        createdBy: String(row.created_by),
        title: String(row.title),
        instructions: row.instructions ? String(row.instructions) : null,
        assignmentType: row.assignment_type === 'curriculum' ? 'curriculum' : 'custom',
        curriculumNodeId: row.curriculum_node_id ? String(row.curriculum_node_id) : null,
        questions: Array.isArray(row.questions) ? (row.questions as CustomQuestion[]) : [],
        dueAt: row.due_at ? String(row.due_at) : null,
        maxPoints: Number(row.max_points) || 10,
        createdAt: String(row.created_at),
      })),
    };
  },

  async createAssignment(input: {
    classroomId: string;
    createdBy: string;
    title: string;
    instructions?: string;
    assignmentType: 'curriculum' | 'custom';
    curriculumNodeId?: string;
    questions?: CustomQuestion[];
    dueAt?: string | null;
    maxPoints?: number;
  }): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase.from('classroom_assignments').insert({
      classroom_id: input.classroomId,
      created_by: input.createdBy,
      title: input.title.trim(),
      instructions: input.instructions?.trim() || null,
      assignment_type: input.assignmentType,
      curriculum_node_id: input.assignmentType === 'curriculum' ? input.curriculumNodeId || null : null,
      questions: input.assignmentType === 'custom' ? input.questions || [] : [],
      due_at: input.dueAt || null,
      max_points: input.maxPoints || 10,
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async deleteAssignment(assignmentId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase.from('classroom_assignments').delete().eq('id', assignmentId);
    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async listMySubmissions(studentId: string, assignmentIds: string[]): Promise<Record<string, ClassroomSubmission>> {
    const supabase = getSupabaseClient();
    if (!supabase || assignmentIds.length === 0) return {};

    const { data, error } = await supabase
      .from('classroom_submissions')
      .select('*')
      .eq('student_id', studentId)
      .in('assignment_id', assignmentIds);

    if (error || !data) return {};
    const map: Record<string, ClassroomSubmission> = {};
    for (const row of data as Record<string, unknown>[]) {
      const aid = String(row.assignment_id);
      map[aid] = {
        id: String(row.id),
        assignmentId: aid,
        studentId: String(row.student_id),
        answers: (row.answers as ClassroomSubmission['answers']) || {},
        score: row.score !== null && row.score !== undefined ? Number(row.score) : null,
        teacherFeedback: row.teacher_feedback ? String(row.teacher_feedback) : null,
        status: row.status === 'graded' ? 'graded' : 'submitted',
        submittedAt: String(row.submitted_at),
        gradedAt: row.graded_at ? String(row.graded_at) : null,
      };
    }
    return map;
  },

  async submitAssignment(input: {
    assignmentId: string;
    studentId: string;
    answers: ClassroomSubmission['answers'];
    autoScore?: number | null;
  }): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const hasAutoScore = input.autoScore !== undefined && input.autoScore !== null;
    const { error } = await supabase.from('classroom_submissions').upsert(
      {
        assignment_id: input.assignmentId,
        student_id: input.studentId,
        answers: input.answers,
        score: hasAutoScore ? input.autoScore : null,
        status: hasAutoScore ? 'graded' : 'submitted',
        submitted_at: new Date().toISOString(),
        graded_at: hasAutoScore ? new Date().toISOString() : null,
      },
      { onConflict: 'assignment_id,student_id' }
    );

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async listAssignmentSubmissions(assignmentId: string): Promise<{ data: ClassroomSubmission[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase.rpc('list_assignment_submissions_with_profiles', {
      p_assignment_id: assignmentId,
    });
    if (error) return { data: [], error: error.message };

    return {
      data: (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        assignmentId: String(row.assignment_id),
        studentId: String(row.student_id),
        username: row.username ? String(row.username) : null,
        fullName: String(row.full_name || ''),
        avatarId: String(row.avatar_id || 'tin_bot'),
        answers: (row.answers as ClassroomSubmission['answers']) || {},
        score: row.score !== null && row.score !== undefined ? Number(row.score) : null,
        teacherFeedback: row.teacher_feedback ? String(row.teacher_feedback) : null,
        status: row.status === 'graded' ? 'graded' : 'submitted',
        submittedAt: String(row.submitted_at),
        gradedAt: row.graded_at ? String(row.graded_at) : null,
      })),
    };
  },

  async gradeSubmission(
    submissionId: string,
    score: number,
    feedback: string
  ): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('classroom_submissions')
      .update({
        score,
        teacher_feedback: feedback.trim() || null,
        status: 'graded',
        graded_at: new Date().toISOString(),
      })
      .eq('id', submissionId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },
};
