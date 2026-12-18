import React, { useEffect, useMemo, useState } from 'react';
import { AccountRole, SubjectId, UserAccount } from '../../packages/domain/types';
import { AdminUserSummary, SecurityAuditLogRow, SupabaseBackend } from '../services/supabaseBackend';
import { formatPresenceStatus, isUserOnlineNow, useOnlineUserIds } from '../lib/presence';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from './ui';
import { PixelMascot } from './PixelMascot';
import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

interface AdminDashboardProps {
  currentAccount: UserAccount;
  onBackHome: () => void;
}

type AdminTab = 'analytics' | 'users' | 'audit';

const SUBJECT_LABELS: Record<SubjectId, { vi: string; en: string; color: string }> = {
  informatics: { vi: 'Tin học (GDPT)', en: 'Informatics', color: '#10b981' },
  math: { vi: 'Toán học (GDPT)', en: 'Mathematics', color: '#6366f1' },
  'intl-informatics': { vi: 'Tin học Quốc tế IC3', en: 'IC3 Spark / GS6', color: '#0ea5e9' },
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentAccount, onBackHome }) => {
  const { language } = useI18n();
  const isEn = language === 'en';

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AccountRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [presenceFilter, setPresenceFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const liveOnlineIds = useOnlineUserIds(true);

  const loadAll = async () => {
    setLoading(true);
    const [uRes, lRes] = await Promise.all([
      SupabaseBackend.adminListUsers(),
      SupabaseBackend.adminListAuditLogs(),
    ]);
    setUsers(uRes.data);
    setAuditLogs(lRes.data);
    if (uRes.error || lRes.error) {
      setAlert({ type: 'error', msg: uRes.error || lRes.error || 'Không thể tải dữ liệu Admin.' });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  useEffect(() => {
    setNoteDraft(selectedUser?.adminNote || '');
  }, [selectedUser]);

  const analytics = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.isActive).length;
    const onlineUsers = users.filter((u) => isUserOnlineNow(u.id, u.isOnline, u.lastSeenAt, liveOnlineIds)).length;
    const adminCount = users.filter((u) => u.role === 'admin').length;
    const totalXp = users.reduce((acc, u) => acc + u.xp, 0);
    const totalCompleted = users.reduce((acc, u) => acc + u.completedLessons, 0);
    const avgXp = totalUsers > 0 ? Math.round(totalXp / totalUsers) : 0;

    const gradeCounts = Array.from({ length: 12 }, (_, idx) => {
      const grade = idx + 1;
      return { grade, count: users.filter((u) => u.grade === grade).length };
    });
    const maxGradeCount = Math.max(1, ...gradeCounts.map((g) => g.count));

    const subjectCounts: Record<SubjectId, number> = {
      informatics: 0,
      math: 0,
      'intl-informatics': 0,
    };
    for (const u of users) {
      subjectCounts[u.selectedSubject] = (subjectCounts[u.selectedSubject] || 0) + 1;
    }

    const topLearners = [...users].sort((a, b) => b.xp - a.xp).slice(0, 5);

    return {
      totalUsers,
      activeUsers,
      onlineUsers,
      adminCount,
      totalXp,
      totalCompleted,
      avgXp,
      gradeCounts,
      maxGradeCount,
      subjectCounts,
      topLearners,
    };
  }, [users, liveOnlineIds]);

  const schoolOptions = useMemo(() => {
    const set = new Set<string>();
    for (const u of users) {
      if (u.schoolName?.trim()) set.add(u.schoolName.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [users]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const u of users) {
      if (schoolFilter !== 'all' && (u.schoolName || '').trim().toLowerCase() !== schoolFilter.toLowerCase()) {
        continue;
      }
      if (u.className?.trim()) set.add(u.className.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [users, schoolFilter]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.isActive) return false;
      if (statusFilter === 'suspended' && u.isActive) return false;
      const online = isUserOnlineNow(u.id, u.isOnline, u.lastSeenAt, liveOnlineIds);
      if (presenceFilter === 'online' && !online) return false;
      if (presenceFilter === 'offline' && online) return false;
      if (schoolFilter !== 'all' && (u.schoolName || '').trim().toLowerCase() !== schoolFilter.toLowerCase()) {
        return false;
      }
      if (classFilter !== 'all' && (u.className || '').trim().toLowerCase() !== classFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.schoolName || '').toLowerCase().includes(q) ||
        (u.className || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter, presenceFilter, schoolFilter, classFilter, liveOnlineIds]);

  const handleToggleRole = async (u: AdminUserSummary) => {
    if (u.id === currentAccount.id) {
      setAlert({ type: 'error', msg: isEn ? 'Cannot demote your own account.' : 'Không thể tự hạ quyền tài khoản đang đăng nhập.' });
      return;
    }
    const nextRole: AccountRole = u.role === 'admin' ? 'student' : 'admin';
    setBusyAction(true);
    const res = await SupabaseBackend.adminUpdateUserRole(u.id, nextRole);
    setBusyAction(false);
    if (res.success) {
      setAlert({ type: 'success', msg: `${u.fullName} → ${nextRole.toUpperCase()}` });
      await loadAll();
    } else {
      setAlert({ type: 'error', msg: res.error || 'Lỗi cập nhật quyền.' });
    }
  };

  const handleToggleActive = async (u: AdminUserSummary) => {
    if (u.id === currentAccount.id) {
      setAlert({ type: 'error', msg: isEn ? 'Cannot suspend your own account.' : 'Không thể tự khóa tài khoản đang đăng nhập.' });
      return;
    }
    const nextActive = !u.isActive;
    setBusyAction(true);
    const res = await SupabaseBackend.adminSetUserActive(u.id, nextActive);
    setBusyAction(false);
    if (res.success) {
      setAlert({
        type: 'success',
        msg: nextActive
          ? isEn ? `Activated ${u.fullName}` : `Đã mở khóa tài khoản ${u.fullName}`
          : isEn ? `Suspended ${u.fullName}` : `Đã tạm khóa tài khoản ${u.fullName}`,
      });
      await loadAll();
    } else {
      setAlert({ type: 'error', msg: res.error || 'Lỗi cập nhật trạng thái.' });
    }
  };

  const handleSendResetEmail = async (u: AdminUserSummary) => {
    setBusyAction(true);
    const res = await SupabaseBackend.adminSendPasswordReset(u.email);
    setBusyAction(false);
    if (res.success) {
      setAlert({
        type: 'success',
        msg: isEn ? `Password reset link sent to ${u.email}` : `Đã gửi liên kết đặt lại mật khẩu tới ${u.email}`,
      });
    } else {
      setAlert({ type: 'error', msg: res.error || 'Không gửi được email đặt lại mật khẩu.' });
    }
  };

  const handleResetProgress = async (u: AdminUserSummary) => {
    if (!window.confirm(isEn ? `Reset all XP and mastery for ${u.fullName}?` : `Đặt lại toàn bộ XP và tiến độ bài học của ${u.fullName}?`)) {
      return;
    }
    setBusyAction(true);
    const res = await SupabaseBackend.adminResetUserProgress(u.id);
    setBusyAction(false);
    if (res.success) {
      setAlert({ type: 'success', msg: isEn ? `Reset progress for ${u.fullName}` : `Đã đặt lại tiến độ của ${u.fullName}` });
      await loadAll();
    } else {
      setAlert({ type: 'error', msg: res.error || 'Lỗi đặt lại tiến độ.' });
    }
  };

  const handleSaveNote = async () => {
    if (!selectedUser) return;
    setBusyAction(true);
    const res = await SupabaseBackend.adminUpdateUserNote(selectedUser.id, noteDraft);
    setBusyAction(false);
    if (res.success) {
      setAlert({ type: 'success', msg: isEn ? 'Saved admin note.' : 'Đã lưu ghi chú quản trị.' });
      await loadAll();
    } else {
      setAlert({ type: 'error', msg: res.error || 'Lỗi lưu ghi chú.' });
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col gap-5 pb-10 anim-fade-up">
      {/* Header Bar */}
      <section className="et-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-amber-500" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {isEn ? 'EasyStudys Admin Console' : 'Bảng điều khiển Quản trị EasyStudys'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" onClick={loadAll} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>{isEn ? 'Refresh' : 'Làm mới'}</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onBackHome}>
            {isEn ? 'Back to Portal' : 'Về Trang chủ'}
          </Button>
        </div>
      </section>

      {alert && <AlertBanner type={alert.type} message={alert.msg} />}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] w-fit flex-wrap">
        {[
          { id: 'analytics' as const, label: isEn ? 'Analytics' : 'Phân tích số liệu', Icon: BarChart3 },
          { id: 'users' as const, label: `${isEn ? 'Users' : 'Tài khoản'} (${users.length})`, Icon: Users },
          { id: 'audit' as const, label: `${isEn ? 'Security Logs' : 'Nhật ký bảo mật'} (${auditLogs.length})`, Icon: Activity },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[var(--accent)] text-white font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon size={14} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: isEn ? 'Total Accounts' : 'Tổng tài khoản',
                value: analytics.totalUsers,
                sub: `${analytics.onlineUsers} online · ${analytics.activeUsers} ${isEn ? 'active' : 'hoạt động'} · ${analytics.adminCount} admin`,
                Icon: Users,
                tone: 'text-emerald-500',
              },
              {
                label: isEn ? 'Total XP Earned' : 'Tổng điểm XP',
                value: analytics.totalXp.toLocaleString(),
                sub: `${isEn ? 'Avg' : 'Trung bình'} ${analytics.avgXp} XP / ${isEn ? 'user' : 'người'}`,
                Icon: Award,
                tone: 'text-amber-500',
              },
              {
                label: isEn ? 'Lessons Completed' : 'Bài học hoàn thành',
                value: analytics.totalCompleted.toLocaleString(),
                sub: isEn ? 'Across all subjects' : 'Trên tất cả môn học',
                Icon: CheckCircle2,
                tone: 'text-sky-500',
              },
              {
                label: isEn ? 'Security Events' : 'Sự kiện bảo mật',
                value: auditLogs.length,
                sub: isEn ? 'Tracked in PostgreSQL' : 'Ghi nhận trên PostgreSQL',
                Icon: ShieldCheck,
                tone: 'text-indigo-500',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="et-surface rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">{kpi.label}</span>
                  <kpi.Icon size={16} className={kpi.tone} />
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums">{kpi.value}</div>
                <div className="text-[11px] text-[var(--text-muted)]">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Grade Distribution + Subject & Top Learners */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 et-surface rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{isEn ? 'Users by Grade (Grades 1–12)' : 'Phân bố học viên theo Khối lớp (Lớp 1–12)'}</h2>
                <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">{analytics.totalUsers} users</span>
              </div>
              <div className="grid grid-cols-12 gap-2 items-end h-40 pt-4">
                {analytics.gradeCounts.map((g) => {
                  const pct = Math.round((g.count / analytics.maxGradeCount) * 100);
                  return (
                    <div key={g.grade} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">{g.count}</span>
                      <div className="w-full bg-[var(--bg-subtle)] rounded-md h-28 flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-md transition-all"
                          style={{
                            height: `${Math.max(g.count > 0 ? 12 : 0, pct)}%`,
                            backgroundColor: 'var(--accent)',
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-secondary)]">L{g.grade}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="et-surface rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-semibold">{isEn ? 'Subject Focus & Top XP' : 'Môn học & Top XP'}</h2>
              <div className="space-y-2.5">
                {(Object.keys(SUBJECT_LABELS) as SubjectId[]).map((sid) => {
                  const meta = SUBJECT_LABELS[sid];
                  const count = analytics.subjectCounts[sid] || 0;
                  const pct = analytics.totalUsers > 0 ? Math.round((count / analytics.totalUsers) * 100) : 0;
                  return (
                    <div key={sid} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">{isEn ? meta.en : meta.vi}</span>
                        <span className="font-mono tabular-nums font-medium">{count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">{isEn ? 'Top Learners' : 'Bảng xếp hạng XP'}</div>
                {analytics.topLearners.map((u, idx) => (
                  <div key={u.id} className="flex items-center justify-between text-xs py-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] w-4">#{idx + 1}</span>
                      <span className="truncate font-medium">{u.fullName}</span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-amber-500 shrink-0">{u.xp} XP</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS */}
      {tab === 'users' && (
        <div className="space-y-4">
          {/* Search + Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-2.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? 'Search by name, username, email, school...' : 'Tìm theo tên, @username, email, trường, lớp...'}
                className="et-input w-full pl-9 pr-3 py-2 text-xs"
              />
            </div>
            <select
              value={presenceFilter}
              onChange={(e) => setPresenceFilter(e.target.value as 'all' | 'online' | 'offline')}
              className="et-input px-3 py-2 text-xs"
            >
              <option value="all">{isEn ? 'Online / Offline' : 'Tất cả trực tuyến'}</option>
              <option value="online">{isEn ? `Online (${analytics.onlineUsers})` : `Đang online (${analytics.onlineUsers})`}</option>
              <option value="offline">{isEn ? 'Offline' : 'Ngoại tuyến'}</option>
            </select>
            {schoolOptions.length > 0 && (
              <select
                value={schoolFilter}
                onChange={(e) => {
                  setSchoolFilter(e.target.value);
                  setClassFilter('all');
                }}
                className="et-input px-3 py-2 text-xs max-w-[180px]"
              >
                <option value="all">{isEn ? 'All Schools' : 'Tất cả trường'}</option>
                {schoolOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            )}
            {classOptions.length > 0 && (
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="et-input px-3 py-2 text-xs max-w-[150px]"
              >
                <option value="all">{isEn ? 'All Classes' : 'Tất cả lớp'}</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | AccountRole)}
              className="et-input px-3 py-2 text-xs"
            >
              <option value="all">{isEn ? 'All Roles' : 'Tất cả vai trò'}</option>
              <option value="admin">Admin</option>
              <option value="teacher">{isEn ? 'Teacher' : 'Giáo viên'}</option>
              <option value="student">Student</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
              className="et-input px-3 py-2 text-xs"
            >
              <option value="all">{isEn ? 'All Status' : 'Tất cả trạng thái'}</option>
              <option value="active">{isEn ? 'Active' : 'Đang hoạt động'}</option>
              <option value="suspended">{isEn ? 'Suspended' : 'Đã khóa'}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
            {/* Users Table */}
            <div className={`${selectedUser ? 'xl:col-span-2' : 'xl:col-span-3'} et-surface rounded-xl overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Account' : 'Tài khoản'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Role' : 'Quyền'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Grade' : 'Khối / Lớp'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Progress' : 'Tiến độ'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Status' : 'Trạng thái'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const activeRow = u.id === selectedUserId;
                      const online = isUserOnlineNow(u.id, u.isOnline, u.lastSeenAt, liveOnlineIds);
                      const presenceText = formatPresenceStatus(online, u.lastSeenAt, isEn);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedUserId(u.id)}
                          className={`border-b border-[var(--border-subtle)] last:border-b-0 cursor-pointer transition-colors ${
                            activeRow ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="relative shrink-0">
                                <PixelMascot mascotId={u.avatarId} size={28} animated={false} />
                                <span
                                  title={presenceText}
                                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-surface)] ${
                                    online ? 'bg-emerald-500' : 'bg-zinc-400'
                                  }`}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-[var(--text-primary)] truncate">{u.fullName}</div>
                                <div className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                                  @{u.username || '—'} · {u.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                                u.role === 'admin'
                                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                  : u.role === 'teacher'
                                    ? 'bg-sky-500/15 text-sky-500 border-sky-500/30'
                                    : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                              }`}
                            >
                              {u.role.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            <div>Lớp {u.grade}{u.className ? ` · ${u.className}` : ''}</div>
                            {u.schoolName && <div className="text-[10px] text-[var(--text-muted)] truncate max-w-[160px]">{u.schoolName}</div>}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            <div className="font-semibold text-amber-500">{u.xp} XP</div>
                            <div className="text-[10px] text-[var(--text-muted)]">
                              {u.completedLessons} bài · {u.streakDays} ngày
                            </div>
                          </td>
                          <td className="py-2.5 px-3 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  online ? 'bg-emerald-500' : 'bg-zinc-400'
                                }`}
                              />
                              <span className={`text-[11px] font-medium ${online ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--text-muted)]'}`}>
                                {presenceText}
                              </span>
                            </div>
                            {!u.isActive && (
                              <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded bg-rose-500/15 text-rose-500">
                                {isEn ? 'Suspended' : 'Đã khóa'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                          {isEn ? 'No matching users found.' : 'Không tìm thấy tài khoản nào phù hợp.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected User Action Drawer */}
            {selectedUser && (
              <div className="et-surface rounded-xl p-4 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <PixelMascot mascotId={selectedUser.avatarId} size={40} animated={false} />
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{selectedUser.fullName}</div>
                      <div className="font-mono text-[11px] text-[var(--accent)] truncate">@{selectedUser.username || '—'}</div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)] truncate">{selectedUser.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    aria-label="Close"
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="et-well rounded-lg p-3 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{isEn ? 'Presence:' : 'Trạng thái:'}</span>
                    <span className={`font-medium ${isUserOnlineNow(selectedUser.id, selectedUser.isOnline, selectedUser.lastSeenAt, liveOnlineIds) ? 'text-emerald-500' : 'text-[var(--text-secondary)]'}`}>
                      {formatPresenceStatus(
                        isUserOnlineNow(selectedUser.id, selectedUser.isOnline, selectedUser.lastSeenAt, liveOnlineIds),
                        selectedUser.lastSeenAt,
                        isEn
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Email:</span>
                    <span className="font-mono">{selectedUser.emailConfirmed ? (isEn ? 'Verified' : 'Đã xác thực') : isEn ? 'Pending' : 'Chưa xác thực'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{isEn ? 'Created:' : 'Ngày tạo:'}</span>
                    <span className="font-mono tabular-nums">{new Date(selectedUser.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{isEn ? 'Last Sign In:' : 'Đăng nhập cuối:'}</span>
                    <span className="font-mono tabular-nums">
                      {selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleString() : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">{isEn ? 'Stars:' : 'Tổng sao:'}</span>
                    <span className="font-mono tabular-nums">{selectedUser.totalStars}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    {isEn ? 'Admin Note' : 'Ghi chú quản trị viên'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder={isEn ? 'Internal note...' : 'Ghi chú nội bộ...'}
                      className="et-input flex-1 px-2.5 py-1.5 text-xs"
                    />
                    <Button variant="ghost" size="sm" onClick={handleSaveNote} disabled={busyAction}>
                      {isEn ? 'Save' : 'Lưu'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  {selectedUser.id !== currentAccount.id && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => handleToggleRole(selectedUser)} disabled={busyAction} className="justify-start">
                        <UserCheck size={14} className="text-amber-500" />
                        <span>
                          {selectedUser.role === 'admin'
                            ? isEn ? 'Demote to Student' : 'Hạ xuống quyền Student'
                            : isEn ? 'Promote to Admin' : 'Cấp quyền Admin'}
                        </span>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleToggleActive(selectedUser)} disabled={busyAction} className="justify-start">
                        {selectedUser.isActive ? <Lock size={14} className="text-rose-500" /> : <Unlock size={14} className="text-emerald-500" />}
                        <span>
                          {selectedUser.isActive
                            ? isEn ? 'Suspend Account' : 'Tạm khóa tài khoản'
                            : isEn ? 'Activate Account' : 'Mở khóa tài khoản'}
                        </span>
                      </Button>
                    </>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => handleSendResetEmail(selectedUser)} disabled={busyAction} className="justify-start">
                    <KeyRound size={14} className="text-sky-500" />
                    <span>{isEn ? 'Send Password Reset Email' : 'Gửi email đặt lại mật khẩu'}</span>
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleResetProgress(selectedUser)} disabled={busyAction} className="justify-start">
                    <RotateCcw size={14} />
                    <span>{isEn ? 'Reset Learning Progress' : 'Đặt lại tiến độ học tập'}</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="et-surface rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">{isEn ? 'Time' : 'Thời gian'}</th>
                  <th className="py-2.5 px-3 font-semibold">{isEn ? 'Event' : 'Sự kiện'}</th>
                  <th className="py-2.5 px-3 font-semibold">{isEn ? 'Target User ID' : 'Đối tượng (UUID)'}</th>
                  <th className="py-2.5 px-3 font-semibold">{isEn ? 'Details' : 'Chi tiết'}</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-sky-500">{log.event_type}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--text-secondary)]">{log.target_user_id || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--text-muted)] max-w-md truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[var(--text-muted)]">
                      {isEn ? 'No security events recorded.' : 'Chưa có nhật ký bảo mật nào.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
