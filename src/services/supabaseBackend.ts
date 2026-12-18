import {
  AccountRole,
  Grade,
  NodeMasteryRecord,
  SubjectId,
  UserAccount,
  UserProgressState,
} from '../../packages/domain/types';
import { createDefaultProgress } from '../../packages/domain/storage';
import { getSupabaseClient } from '../lib/supabase';

export interface SupabaseSignUpInput {
  password: string;
  fullName: string;
  username: string;
  role?: 'student' | 'teacher';
  grade: Grade;
  schoolName?: string;
  className?: string;
  avatarId: string;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  username: string | null;
  fullName: string;
  role: AccountRole;
  grade: number;
  schoolName: string | null;
  className: string | null;
  avatarId: string;
  isActive: boolean;
  adminNote: string | null;
  emailConfirmed: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  isOnline: boolean;
  lastSeenAt: string | null;
  selectedSubject: SubjectId;
  xp: number;
  streakDays: number;
  completedLessons: number;
  totalStars: number;
}

export interface SchoolClassmate {
  id: string;
  username: string | null;
  fullName: string;
  avatarId: string;
  grade: number;
  schoolName: string | null;
  className: string | null;
  xp: number;
  streakDays: number;
  completedLessons: number;
  isOnline: boolean;
  lastSeenAt: string | null;
  matchType: 'class' | 'school';
}

export interface SecurityAuditLogRow {
  id: number;
  actor_id: string | null;
  target_user_id: string | null;
  event_type: string;
  details: Record<string, unknown>;
  created_at: string;
}

function clampGrade(g: number): Grade {
  const n = Math.round(g);
  if (n < 1) return 1;
  if (n > 12) return 12;
  return n as Grade;
}

function normalizeSubject(s?: string | null): SubjectId {
  if (s === 'math' || s === 'intl-informatics') return s;
  return 'informatics';
}

export const SupabaseBackend = {
  isEnabled(): boolean {
    return getSupabaseClient() !== null;
  },

  async signUp(input: SupabaseSignUpInput): Promise<{ success: boolean; account?: UserAccount; needsEmailConfirm?: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const cleanUsername = input.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      return { success: false, error: 'Tên đăng nhập chỉ gồm chữ thường, số, dấu gạch dưới (3–24 ký tự).' };
    }
    if (input.password.length < 8) {
      return { success: false, error: 'Mật khẩu phải có ít nhất 8 ký tự để đảm bảo an toàn.' };
    }

    const { error: regErr } = await supabase.rpc('register_username_account', {
      p_username: cleanUsername,
      p_password: input.password,
      p_full_name: input.fullName.trim(),
      p_grade: input.grade,
      p_school_name: input.schoolName?.trim() || null,
      p_class_name: input.className?.trim() || null,
      p_avatar_id: input.avatarId || 'tin_bot',
      p_role: input.role === 'teacher' ? 'teacher' : 'student',
    });

    if (regErr) {
      return { success: false, error: regErr.message };
    }

    const internalEmail = `${cleanUsername}@users.easystudys.local`;
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password: input.password,
    });

    if (signInErr) {
      return { success: false, error: signInErr.message };
    }

    const account = await this.fetchCurrentAccount();
    return { success: true, account: account ?? undefined };
  },

  async signIn(identifier: string, password: string): Promise<{ success: boolean; account?: UserAccount; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    let loginEmail = identifier.trim();
    if (!loginEmail.includes('@')) {
      const { data: resolvedEmail, error: rpcErr } = await supabase.rpc('resolve_login_email', {
        p_identifier: loginEmail,
      });
      if (rpcErr || !resolvedEmail) {
        return { success: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng.' };
      }
      loginEmail = resolvedEmail;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (error || !data.user) {
      return { success: false, error: error?.message || 'Email hoặc mật khẩu không đúng.' };
    }

    await supabase
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', data.user.id);

    const account = await this.fetchCurrentAccount();
    if (!account) {
      return { success: false, error: 'Tài khoản đang bị tạm khóa hoặc không tải được hồ sơ.' };
    }
    return { success: true, account };
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
  },

  async changePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };
    if (newPassword.length < 8) {
      return { success: false, error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async fetchCurrentAccount(): Promise<UserAccount | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) return null;

    const uid = userData.user.id;

    const [{ data: profile, error: profErr }, { data: progressRow }, { data: masteryRows }] =
      await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('user_progress').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('node_mastery').select('*').eq('user_id', uid),
      ]);

    if (profErr || !profile) return null;

    // Enforce account suspension
    if (profile.is_active === false) {
      await supabase.auth.signOut();
      return null;
    }

    const grade = clampGrade(progressRow?.selected_grade ?? profile.grade ?? 3);
    const defaultProg = createDefaultProgress(grade);
    const masteryMap: Record<string, NodeMasteryRecord> = {};

    if (Array.isArray(masteryRows)) {
      for (const row of masteryRows) {
        masteryMap[row.node_id] = {
          nodeId: row.node_id,
          box: Math.min(4, Math.max(1, Number(row.box) || 1)) as 1 | 2 | 3 | 4,
          consecutiveSuccess: Number(row.consecutive_success) || 0,
          stars: Number(row.stars) || 0,
          bestScore: Number(row.best_score) || 0,
          lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at).getTime() : Date.now(),
          nextDueAt: row.next_due_at ? new Date(row.next_due_at).getTime() : Date.now(),
          attemptsCount: Number(row.attempts_count) || 0,
          isCompleted: Boolean(row.is_completed),
        };
      }
    }

    const progress: UserProgressState = {
      ...defaultProg,
      selectedSubject: normalizeSubject(progressRow?.selected_subject),
      selectedGrade: grade,
      xp: Number(progressRow?.xp) || 0,
      streakDays: Number(progressRow?.streak_days) || 0,
      lastActiveDate: progressRow?.last_active_date || defaultProg.lastActiveDate,
      avatar: progressRow?.avatar_config || {
        base: profile.avatar_id || 'tin_bot',
        hat: 'none',
        color: '#38b764',
      },
      unlockedBadges: Array.isArray(progressRow?.unlocked_badges) ? progressRow.unlocked_badges : [],
      classCode: progressRow?.class_code || undefined,
      nickname: profile.full_name,
      mastery: masteryMap,
    };

    const role: AccountRole =
      profile.role === 'admin' ? 'admin' : profile.role === 'teacher' ? 'teacher' : 'student';

    return {
      id: profile.id,
      username: profile.username || userData.user.email?.split('@')[0] || 'user',
      passwordHash: '',
      role,
      fullName: profile.full_name,
      grade: clampGrade(profile.grade ?? 3),
      schoolName: profile.school_name || undefined,
      className: profile.class_name || undefined,
      avatarId: profile.avatar_id || 'tin_bot',
      contactEmail: profile.contact_email || undefined,
      createdAt: profile.created_at,
      lastLoginAt: profile.last_login_at || profile.created_at,
      progress,
    };
  },

  async updateProfile(
    userId: string,
    updates: {
      fullName?: string;
      grade?: Grade;
      schoolName?: string;
      className?: string;
      avatarId?: string;
      contactEmail?: string | null;
    }
  ): Promise<{ success: boolean; account?: UserAccount; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const payload: Record<string, unknown> = {};
    if (updates.fullName !== undefined) payload.full_name = updates.fullName.trim();
    if (updates.grade !== undefined) payload.grade = updates.grade;
    if (updates.schoolName !== undefined) payload.school_name = updates.schoolName.trim() || null;
    if (updates.className !== undefined) payload.class_name = updates.className.trim() || null;
    if (updates.avatarId !== undefined) payload.avatar_id = updates.avatarId;
    if (updates.contactEmail !== undefined) {
      const cleaned = updates.contactEmail ? updates.contactEmail.trim().toLowerCase() : null;
      if (cleaned && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
        return { success: false, error: 'Địa chỉ email không hợp lệ.' };
      }
      payload.contact_email = cleaned;
    }

    const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
    if (error) return { success: false, error: error.message };

    const account = await this.fetchCurrentAccount();
    return { success: true, account: account ?? undefined };
  },

  async syncProgress(userId: string, progress: UserProgressState): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    await supabase.from('user_progress').upsert(
      {
        user_id: userId,
        selected_subject: progress.selectedSubject || 'informatics',
        selected_grade: progress.selectedGrade,
        xp: Math.max(0, Math.floor(progress.xp)),
        streak_days: Math.max(0, Math.floor(progress.streakDays)),
        last_active_date: progress.lastActiveDate,
        avatar_config: progress.avatar,
        unlocked_badges: progress.unlockedBadges,
        class_code: progress.classCode || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    const records = Object.values(progress.mastery);
    if (records.length > 0) {
      const rows = records.map((m) => ({
        user_id: userId,
        node_id: m.nodeId,
        box: m.box,
        consecutive_success: m.consecutiveSuccess,
        stars: m.stars,
        best_score: Math.min(1, Math.max(0, Number(m.bestScore) || 0)),
        last_reviewed_at: new Date(m.lastReviewedAt || Date.now()).toISOString(),
        next_due_at: new Date(m.nextDueAt || Date.now()).toISOString(),
        attempts_count: m.attemptsCount,
        is_completed: m.isCompleted,
      }));
      await supabase.from('node_mastery').upsert(rows, { onConflict: 'user_id,node_id' });
    }
  },

  async adminListUsers(): Promise<{ data: AdminUserSummary[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase.rpc('admin_list_users_full');
    if (error) return { data: [], error: error.message };

    return {
      data: (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        email: String(row.email || ''),
        username: row.username ? String(row.username) : null,
        fullName: String(row.full_name || ''),
        role: row.role === 'admin' ? 'admin' : row.role === 'teacher' ? 'teacher' : 'student',
        grade: Number(row.grade) || 3,
        schoolName: row.school_name ? String(row.school_name) : null,
        className: row.class_name ? String(row.class_name) : null,
        avatarId: String(row.avatar_id || 'tin_bot'),
        isActive: row.is_active !== false,
        adminNote: row.admin_note ? String(row.admin_note) : null,
        emailConfirmed: Boolean(row.email_confirmed),
        createdAt: String(row.created_at || ''),
        lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
        isOnline: Boolean(row.is_online),
        lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : null,
        selectedSubject: normalizeSubject(row.selected_subject as string),
        xp: Number(row.xp) || 0,
        streakDays: Number(row.streak_days) || 0,
        completedLessons: Number(row.completed_lessons) || 0,
        totalStars: Number(row.total_stars) || 0,
      })),
    };
  },

  async adminListAuditLogs(): Promise<{ data: SecurityAuditLogRow[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase
      .from('security_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return { data: [], error: error.message };
    return { data: (data || []) as SecurityAuditLogRow[] };
  },

  async adminUpdateUserRole(targetUserId: string, newRole: AccountRole): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', targetUserId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async adminSetUserActive(targetUserId: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: isActive })
      .eq('id', targetUserId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async adminUpdateUserNote(targetUserId: string, adminNote: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase
      .from('profiles')
      .update({ admin_note: adminNote.trim() || null })
      .eq('id', targetUserId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async adminResetUserProgress(targetUserId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const { error } = await supabase.rpc('admin_reset_user_progress', {
      p_target_user_id: targetUserId,
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async pingPresence(isOnline: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.rpc('ping_presence', { p_is_online: isOnline });
  },

  async getSchoolClassmates(): Promise<{ data: SchoolClassmate[]; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { data: [], error: 'Supabase chưa được cấu hình.' };

    const { data, error } = await supabase.rpc('get_school_classmates');
    if (error) return { data: [], error: error.message };

    return {
      data: (data || []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        username: row.username ? String(row.username) : null,
        fullName: String(row.full_name || ''),
        avatarId: String(row.avatar_id || 'tin_bot'),
        grade: Number(row.grade) || 3,
        schoolName: row.school_name ? String(row.school_name) : null,
        className: row.class_name ? String(row.class_name) : null,
        xp: Number(row.xp) || 0,
        streakDays: Number(row.streak_days) || 0,
        completedLessons: Number(row.completed_lessons) || 0,
        isOnline: Boolean(row.is_online),
        lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : null,
        matchType: row.match_type === 'class' ? 'class' : 'school',
      })),
    };
  },

  async adminSendPasswordReset(email: string): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: 'Supabase chưa được cấu hình.' };

    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) return { success: false, error: error.message };
    return { success: true };
  },
};
