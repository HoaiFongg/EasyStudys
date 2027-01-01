import React, { useEffect, useState } from 'react';
import { AccountRole, Grade, UserAccount } from '../../packages/domain/types';
import { AccountManager, getRankTitle } from '../../packages/domain/account';
import { AdminUserSummary, SchoolClassmate, SecurityAuditLogRow, SupabaseBackend } from '../services/supabaseBackend';
import { formatPresenceStatus, isUserOnlineNow, useOnlineUserIds } from '../lib/presence';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button, Field, ModalShell, UserAvatar } from './ui';
import { PixelXpIcon, PixelFlameIcon, PixelStarIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import { User, Edit3, Key, LogOut, Users, Award, ShieldCheck, Activity, School } from 'lucide-react';

interface UserProfileModalProps {
  account: UserAccount;
  asPage?: boolean;
  onClose: () => void;
  onLogout: () => void;
  onSwitchAccount: () => void;
  onUpdateSuccess: (updated: UserAccount) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  account,
  asPage = false,
  onClose,
  onLogout,
  onSwitchAccount,
  onUpdateSuccess,
}) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const useSupabase = SupabaseBackend.isEnabled();
  const isAdmin = AccountManager.isAdmin(account);

  const [editing, setEditing] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showClassmates, setShowClassmates] = useState(false);
  const [classmatesTab, setClassmatesTab] = useState<'class' | 'school'>('class');
  const [classmates, setClassmates] = useState<SchoolClassmate[]>([]);
  const [loadingClassmates, setLoadingClassmates] = useState(false);
  const liveOnlineIds = useOnlineUserIds(useSupabase);
  const [fullName, setFullName] = useState(account.fullName);
  const [grade, setGrade] = useState<Grade>(account.grade);
  const [schoolName, setSchoolName] = useState(account.schoolName || '');
  const [className, setClassName] = useState(account.className || '');
  const [contactEmail, setContactEmail] = useState(account.contactEmail || '');
  const [avatarId] = useState(account.avatarId);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLogRow[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const completed = Object.values(account.progress.mastery).filter((m) => m.isCompleted).length;
  const threeStars = Object.values(account.progress.mastery).filter((m) => m.stars === 3).length;

  useEffect(() => {
    if (!showClassmates || !useSupabase) return;
    let cancelled = false;
    setLoadingClassmates(true);
    SupabaseBackend.getSchoolClassmates()
      .then((res) => {
        if (cancelled) return;
        setClassmates(res.data);
        if (res.error) setAlert({ type: 'error', msg: res.error });
        if (!account.className) setClassmatesTab('school');
      })
      .finally(() => {
        if (!cancelled) setLoadingClassmates(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showClassmates, useSupabase, account.schoolName, account.className]);

  useEffect(() => {
    if (!showAdminPanel || !isAdmin || !useSupabase) return;
    let cancelled = false;
    setLoadingAdmin(true);
    Promise.all([SupabaseBackend.adminListUsers(), SupabaseBackend.adminListAuditLogs()])
      .then(([uRes, lRes]) => {
        if (cancelled) return;
        setAdminUsers(uRes.data);
        setAuditLogs(lRes.data);
        if (uRes.error || lRes.error) {
          setAlert({ type: 'error', msg: uRes.error || lRes.error || 'Lỗi tải dữ liệu Admin.' });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingAdmin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showAdminPanel, isAdmin, useSupabase]);

  const handleToggleUserRole = async (target: AdminUserSummary) => {
    if (target.id === account.id) {
      setAlert({
        type: 'error',
        msg: isEn ? 'Cannot demote your own active admin account.' : 'Không thể tự hạ quyền tài khoản Admin đang đăng nhập.',
      });
      return;
    }
    const nextRole: AccountRole = target.role === 'admin' ? 'student' : 'admin';
    const res = await SupabaseBackend.adminUpdateUserRole(target.id, nextRole);
    if (res.success) {
      sound.playVictory();
      setAdminUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, role: nextRole } : u)));
      const logsRes = await SupabaseBackend.adminListAuditLogs();
      setAuditLogs(logsRes.data);
      setAlert({ type: 'success', msg: `${target.fullName} → ${nextRole.toUpperCase()}` });
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || 'Lỗi cập nhật quyền.' });
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (useSupabase) {
      setSaving(true);
      const res = await SupabaseBackend.updateProfile(account.id, { fullName, grade, schoolName, className, avatarId, contactEmail: contactEmail || null });
      setSaving(false);
      if (res.success && res.account) {
        sound.playVictory();
        setAlert({ type: 'success', msg: isEn ? 'Profile updated.' : 'Đã cập nhật hồ sơ.' });
        setEditing(false);
        onUpdateSuccess(res.account);
      } else {
        sound.playMistake();
        setAlert({ type: 'error', msg: res.error || (isEn ? 'Update failed.' : 'Lỗi cập nhật.') });
      }
      return;
    }

    const res = AccountManager.updateProfile(account.id, { fullName, grade, schoolName, className, avatarId });
    if (res.success && res.account) {
      sound.playVictory();
      setAlert({ type: 'success', msg: isEn ? 'Profile updated.' : 'Đã cập nhật hồ sơ.' });
      setEditing(false);
      onUpdateSuccess(res.account);
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || (isEn ? 'Update failed.' : 'Lỗi cập nhật.') });
    }
  };

  const changePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPass) {
      sound.playMistake();
      setAlert({ type: 'error', msg: isEn ? 'Passwords do not match.' : 'Mật khẩu không khớp.' });
      return;
    }

    if (useSupabase) {
      setSaving(true);
      const res = await SupabaseBackend.changePassword(newPassword);
      setSaving(false);
      if (res.success) {
        sound.playVictory();
        setAlert({ type: 'success', msg: isEn ? 'Password changed securely.' : 'Đã đổi mật khẩu thành công.' });
        setShowPass(false);
        setNewPassword('');
        setConfirmPass('');
      } else {
        sound.playMistake();
        setAlert({ type: 'error', msg: res.error || (isEn ? 'Could not change password.' : 'Không thể đổi mật khẩu.') });
      }
      return;
    }

    const res = AccountManager.updateProfile(account.id, { newPassword });
    if (res.success && res.account) {
      sound.playVictory();
      setAlert({ type: 'success', msg: isEn ? 'Password changed.' : 'Đã đổi mật khẩu.' });
      setShowPass(false);
      setNewPassword('');
      setConfirmPass('');
      onUpdateSuccess(res.account);
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || (isEn ? 'Could not change password.' : 'Không thể đổi mật khẩu.') });
    }
  };

  const profileBody = (
      <div className="p-5 overflow-y-auto flex-1 space-y-4">
        {alert && <AlertBanner type={alert.type} message={alert.msg} />}
        {showClassmates && useSupabase ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
                <School size={16} />
                <span>{isEn ? 'School & Classmates' : 'Bạn cùng trường & cùng lớp'}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowClassmates(false)}>
                {isEn ? 'Back to Profile' : 'Quay lại Hồ sơ'}
              </Button>
            </div>

            {!account.schoolName ? (
              <div className="et-well rounded-xl p-5 text-center space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  {isEn
                    ? 'Add your School and Class in your profile to see classmates and schoolmates.'
                    : 'Hãy cập nhật tên Trường và Lớp trong hồ sơ để xem bạn học cùng trường, cùng lớp.'}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setShowClassmates(false);
                    setEditing(true);
                  }}
                >
                  <Edit3 size={13} /> {isEn ? 'Update School & Class' : 'Cập nhật Trường & Lớp'}
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">{account.schoolName}</span>
                    {account.className && <span> · {account.className}</span>}
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                    {account.className && (
                      <button
                        type="button"
                        onClick={() => setClassmatesTab('class')}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          classmatesTab === 'class'
                            ? 'bg-[var(--accent)] text-white font-semibold'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isEn ? 'Same Class' : 'Cùng lớp'} ({classmates.filter((m) => m.matchType === 'class').length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setClassmatesTab('school')}
                      className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        classmatesTab === 'school'
                          ? 'bg-[var(--accent)] text-white font-semibold'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {isEn ? 'Same School' : 'Cùng trường'} ({classmates.length})
                    </button>
                  </div>
                </div>

                {loadingClassmates ? (
                  <div className="et-well rounded-xl p-6 text-center text-xs text-[var(--text-muted)]">
                    {isEn ? 'Loading...' : 'Đang tải danh sách...'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {classmates
                      .filter((m) => (classmatesTab === 'class' ? m.matchType === 'class' : true))
                      .map((m) => {
                        const online = isUserOnlineNow(m.id, m.isOnline, m.lastSeenAt, liveOnlineIds);
                        const presenceText = formatPresenceStatus(online, m.lastSeenAt, isEn);
                        const isMe = m.id === account.id;
                        return (
                          <div key={m.id} className="et-well rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative shrink-0">
                                <UserAvatar name={m.fullName} size={32} />
                                <span
                                  title={presenceText}
                                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-surface)] ${
                                    online ? 'bg-emerald-500' : 'bg-zinc-400'
                                  }`}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{m.fullName}</span>
                                  {isMe && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                      {isEn ? 'You' : 'Bạn'}
                                    </span>
                                  )}
                                  <span className="font-mono text-[10px] text-[var(--text-muted)]">@{m.username || 'user'}</span>
                                </div>
                                <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-2 flex-wrap">
                                  <span>{t('grade_prefix')} {m.grade}{m.className ? ` · ${m.className}` : ''}</span>
                                  <span className={online ? 'text-emerald-600 dark:text-emerald-400 font-medium' : ''}>
                                    · {presenceText}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <div className="font-semibold text-amber-500">{m.xp} XP</div>
                              <div className="text-[10px] text-[var(--text-muted)]">
                                {m.completedLessons} {isEn ? 'lessons' : 'bài'} · {m.streakDays} {t('streak_days')}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    {classmates.filter((m) => (classmatesTab === 'class' ? m.matchType === 'class' : true)).length === 0 && (
                      <div className="et-well rounded-xl p-6 text-center text-xs text-[var(--text-muted)]">
                        {isEn ? 'No classmates found yet.' : 'Chưa có bạn học nào khớp trường/lớp này.'}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        ) : showAdminPanel && isAdmin && useSupabase ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-500">
                <ShieldCheck size={16} />
                <span>{isEn ? 'Admin Security & User Management' : 'Bảng điều khiển Quản trị viên (PostgreSQL RLS)'}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAdminPanel(false)}>
                {isEn ? 'Back to Profile' : 'Quay lại Hồ sơ'}
              </Button>
            </div>

            {loadingAdmin ? (
              <div className="et-well rounded-xl p-6 text-center text-xs text-[var(--text-muted)]">
                {isEn ? 'Loading PostgreSQL data...' : 'Đang tải dữ liệu từ PostgreSQL...'}
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">
                    {isEn ? `Registered Users (${adminUsers.length})` : `Danh sách người dùng (${adminUsers.length})`}
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {adminUsers.map((u) => (
                      <div key={u.id} className="et-well rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold flex items-center gap-1.5 flex-wrap">
                            <span className="truncate">{u.fullName}</span>
                            <span className="font-mono text-[10px] text-[var(--text-muted)]">@{u.username || 'user'}</span>
                            <span
                              className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                u.role === 'admin'
                                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                  : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              }`}
                            >
                              {u.role.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {t('grade_prefix')} {u.grade} · {u.xp} XP · {u.streakDays} {t('streak_days')}
                          </div>
                        </div>
                        {u.id !== account.id && (
                          <Button variant="ghost" size="sm" onClick={() => handleToggleUserRole(u)}>
                            {u.role === 'admin' ? (isEn ? 'Set Student' : 'Hạ Student') : isEn ? 'Set Admin' : 'Cấp Admin'}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Activity size={13} className="text-sky-500" />
                    <span>{isEn ? 'Security Audit Logs' : 'Nhật ký bảo mật (security_audit_logs)'}</span>
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {auditLogs.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-muted)] et-well rounded-lg p-3">
                        {isEn ? 'No audit events recorded yet.' : 'Chưa có sự kiện bảo mật nào.'}
                      </div>
                    ) : (
                      auditLogs.map((log) => (
                        <div key={log.id} className="et-well rounded-lg px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-sky-500">{log.event_type}</span>
                          <span className="text-[var(--text-muted)] truncate flex-1">{JSON.stringify(log.details)}</span>
                          <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : !editing ? (
          <>
            <div className="et-well rounded-xl p-4 flex items-center gap-4">
              <div className="shrink-0">
                <UserAvatar name={account.fullName} size={56} />
              </div>
              <div>
                <div className="font-bold text-base flex items-center gap-2">
                  <span>{account.fullName}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      <ShieldCheck size={10} /> ADMIN
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--accent)] font-medium">
                  {account.role === 'teacher'
                    ? `${isEn ? 'Teacher' : 'Giáo viên'}${account.schoolName ? ` · ${account.schoolName}` : ''}`
                    : `${t('grade_prefix')} ${account.grade}${account.className ? ` · ${account.className}` : ''}`}
                </div>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] bg-amber-500/10 text-amber-500 border border-amber-500/30">
                  {getRankTitle(account.progress.xp, account.grade, account.progress.selectedSubject, language)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: isEn ? 'XP Points' : 'Điểm XP', value: account.progress.xp, icon: <PixelXpIcon size={17} />, cls: 'text-amber-500' },
                { label: isEn ? 'Day Streak' : 'Chuỗi ngày', value: account.progress.streakDays, icon: <PixelFlameIcon size={17} />, cls: 'text-orange-500' },
                { label: isEn ? 'Completed' : 'Hoàn thành', value: completed, icon: <Award size={17} className="text-emerald-500" />, cls: 'text-emerald-500' },
                { label: isEn ? '3 Stars' : 'Đạt 3 sao', value: threeStars, icon: <PixelStarIcon size={17} filled />, cls: 'text-amber-500' },
              ].map((s) => (
                <div key={s.label} className="et-well rounded-xl p-3 text-center flex flex-col items-center gap-1">
                  {s.icon}
                  <div className={`font-mono text-base font-bold ${s.cls}`}>{s.value}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">{s.label}</div>
                </div>
              ))}
            </div>
            {showPass && (
              <form onSubmit={changePass} className="et-well rounded-xl p-4 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="password"
                    required
                    minLength={useSupabase ? 8 : 4}
                    placeholder={useSupabase ? (isEn ? 'New password (>= 8 chars)' : 'Mật khẩu mới (>= 8 ký tự)') : isEn ? 'New password (>= 4 chars)' : 'Mật khẩu mới (>=4 ký tự)'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="et-input p-2 text-xs"
                  />
                  <input
                    type="password"
                    required
                    placeholder={isEn ? 'Confirm password' : 'Nhập lại mật khẩu'}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="et-input p-2 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowPass(false)}>
                    {isEn ? 'Cancel' : 'Hủy'}
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={saving}>
                    {isEn ? 'Save' : 'Lưu'}
                  </Button>
                </div>
              </form>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => setEditing(true)}>
                <Edit3 size={13} /> {isEn ? 'Edit' : 'Chỉnh sửa'}
              </Button>
              {!showPass && (
                <Button variant="ghost" size="sm" onClick={() => setShowPass(true)}>
                  <Key size={13} /> {isEn ? 'Password' : 'Đổi mật khẩu'}
                </Button>
              )}
              {useSupabase && (
                <Button variant="ghost" size="sm" onClick={() => setShowClassmates(true)}>
                  <School size={13} className="text-emerald-500" /> {isEn ? 'School & Class' : 'Cùng trường / lớp'}
                </Button>
              )}
              {isAdmin && useSupabase && (
                <Button variant="ghost" size="sm" onClick={() => setShowAdminPanel(true)}>
                  <ShieldCheck size={13} className="text-amber-500" /> {isEn ? 'Admin Console' : 'Quản trị hệ thống'}
                </Button>
              )}
              {!useSupabase && (
                <Button variant="ghost" size="sm" onClick={onSwitchAccount}>
                  <Users size={13} /> {isEn ? 'Switch User' : 'Đổi tài khoản'}
                </Button>
              )}
              <Button variant="danger" size="sm" onClick={onLogout} className="ml-auto">
                <LogOut size={13} /> {isEn ? 'Log Out' : 'Đăng xuất'}
              </Button>
            </div>
          </>
        ) : (
          <form onSubmit={saveProfile} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={isEn ? 'Full Name' : 'Họ tên'} required>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="et-input w-full p-2 text-xs" />
              </Field>
              {account.role !== 'teacher' && (
                <Field label={isEn ? 'Grade' : 'Khối lớp'}>
                  <select value={grade} onChange={(e) => setGrade(Number(e.target.value) as Grade)} className="et-input w-full p-2 text-xs">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                        {t('grade_prefix')} {g}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label={isEn ? 'School' : 'Trường'}>
                <input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="et-input w-full p-2 text-xs" />
              </Field>
              {account.role !== 'teacher' && (
                <Field label={isEn ? 'Class' : 'Lớp'}>
                  <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} className="et-input w-full p-2 text-xs" />
                </Field>
              )}
              {useSupabase && (
                <Field label={isEn ? 'Linked Email (optional)' : 'Email liên kết (tùy chọn)'}>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder={isEn ? 'Link email if desired' : 'Nhập email nếu muốn liên kết'}
                    className="et-input w-full p-2 text-xs font-mono"
                  />
                </Field>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                {isEn ? 'Cancel' : 'Hủy'}
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={saving}>
                {saving ? (isEn ? 'Saving...' : 'Đang lưu...') : isEn ? 'Save Changes' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        )}
      </div>
  );

  if (asPage) {
    return (
      <div className="max-w-3xl mx-auto w-full anim-fade-up pb-8">
        <div className="et-surface rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <User size={18} />
            </span>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold truncate">
                {`${isEn ? 'Profile' : 'Hồ sơ'} · ${account.fullName}`}
              </h1>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {`@${account.username}${isAdmin ? ' · ADMIN' : ''}`}
              </p>
            </div>
          </div>
          {profileBody}
        </div>
      </div>
    );
  }

  return (
    <ModalShell
      title={`${isEn ? 'Profile' : 'Hồ sơ'} · ${account.fullName}`}
      subtitle={`@${account.username}${isAdmin ? ' · ADMIN' : ''}`}
      icon={<User size={18} />}
      onClose={onClose}
      maxWidthClass={showAdminPanel || showClassmates ? 'max-w-3xl' : 'max-w-xl'}
    >
      {profileBody}
    </ModalShell>
  );
};
