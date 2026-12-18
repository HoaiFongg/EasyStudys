import React, { useState } from 'react';
import { Grade, UserAccount } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS, getAvatarRole } from '../../packages/domain/account';
import { SupabaseBackend } from '../services/supabaseBackend';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button, Field, ModalShell } from './ui';
import { PixelMascot } from './PixelMascot';
import { sound } from '../../packages/game-core/audio';
import { UserPlus, LogIn, Users, Eye, EyeOff, Trash2, GraduationCap, ShieldCheck } from 'lucide-react';

interface AuthModalProps {
  initialTab?: 'register' | 'login' | 'accounts';
  onClose: () => void;
  onAuthSuccess: (account: UserAccount) => void;
}

const GRADE_GROUPS: Array<{ grades: Grade[] }> = [
  { grades: [1, 2, 3, 4, 5] },
  { grades: [6, 7, 8, 9] },
  { grades: [10, 11, 12] },
];

export const AuthModal: React.FC<AuthModalProps> = ({ initialTab = 'register', onClose, onAuthSuccess }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const useSupabase = SupabaseBackend.isEnabled();

  const [accounts, setAccounts] = useState(() => (useSupabase ? [] : AccountManager.getAccounts()));
  const [tab, setTab] = useState<'register' | 'login' | 'accounts'>(
    initialTab === 'accounts' && (useSupabase || accounts.length === 0) ? 'login' : initialTab
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [grade, setGrade] = useState<Grade>(3);
  const [accountRole, setAccountRole] = useState<'student' | 'teacher'>('student');
  const [schoolName, setSchoolName] = useState('');
  const [className, setClassName] = useState('');
  const [avatarId, setAvatarId] = useState('tin_bot');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPass) {
      sound.playMistake();
      setAlert({ type: 'error', msg: isEn ? 'Passwords do not match.' : 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    if (useSupabase) {
      setLoading(true);
      setAlert(null);
      const res = await SupabaseBackend.signUp({
        password,
        fullName,
        username,
        role: accountRole,
        grade: accountRole === 'teacher' ? 7 : grade,
        schoolName,
        className: accountRole === 'teacher' ? '' : className,
        avatarId,
      });
      setLoading(false);

      if (res.success && res.needsEmailConfirm) {
        sound.playVictory();
        setAlert({
          type: 'success',
          msg: isEn
            ? 'Account created! Please check your email to confirm before logging in.'
            : 'Tạo tài khoản thành công! Vui lòng kiểm tra email để xác nhận trước khi đăng nhập.',
        });
        setTab('login');
        return;
      }

      if (res.success && res.account) {
        sound.playVictory();
        setAlert({ type: 'success', msg: `${isEn ? 'Welcome' : 'Chào mừng'} ${res.account.fullName}!` });
        setTimeout(() => {
          onAuthSuccess(res.account!);
          onClose();
        }, 350);
      } else {
        sound.playMistake();
        setAlert({ type: 'error', msg: res.error || (isEn ? 'Could not create account.' : 'Không thể tạo tài khoản.') });
      }
      return;
    }

    const res = AccountManager.createAccount({ fullName, username, password, grade, schoolName, className, avatarId });
    if (res.success && res.account) {
      sound.playVictory();
      setAlert({ type: 'success', msg: `${isEn ? 'Welcome' : 'Chào mừng'} ${res.account.fullName}!` });
      setTimeout(() => {
        onAuthSuccess(res.account!);
        onClose();
      }, 350);
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || (isEn ? 'Could not create account.' : 'Không thể tạo tài khoản.') });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (useSupabase) {
      setLoading(true);
      setAlert(null);
      const res = await SupabaseBackend.signIn(email, password);
      setLoading(false);
      if (res.success && res.account) {
        sound.playVictory();
        onAuthSuccess(res.account);
        onClose();
      } else {
        sound.playMistake();
        setAlert({ type: 'error', msg: res.error || (isEn ? 'Invalid email or password.' : 'Sai email hoặc mật khẩu.') });
      }
      return;
    }

    const res = AccountManager.login(username, password);
    if (res.success && res.account) {
      sound.playVictory();
      onAuthSuccess(res.account);
      onClose();
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || (isEn ? 'Invalid credentials.' : 'Sai thông tin đăng nhập.') });
    }
  };

  const tabs = [
    { id: 'register' as const, label: isEn ? 'Create Account' : 'Tạo tài khoản', Icon: UserPlus },
    { id: 'login' as const, label: isEn ? 'Log In' : 'Đăng nhập', Icon: LogIn },
    ...(!useSupabase && accounts.length > 0
      ? [{ id: 'accounts' as const, label: `${isEn ? 'Saved' : 'Tài khoản'} (${accounts.length})`, Icon: Users }]
      : []),
  ];

  const levelTitle = (idx: number) => (idx === 0 ? t('level_elementary') : idx === 1 ? t('level_middle') : t('level_high'));

  return (
    <ModalShell
      title={
        tab === 'register'
          ? isEn
            ? 'Create EasyStudys Account'
            : 'Tạo tài khoản EasyStudys'
          : tab === 'login'
            ? isEn
              ? 'Log In to EasyStudys'
              : 'Đăng nhập EasyStudys'
            : isEn
              ? 'Accounts on This Device'
              : 'Tài khoản trên máy'
      }
      subtitle={
        isEn
          ? 'Sync XP, study streaks, and 4-box Leitner review across subjects'
          : 'Đồng bộ tiến độ XP, chuỗi ngày học và hộp ôn tập Leitner'
      }
      icon={<GraduationCap size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <span className="text-xs text-[var(--text-muted)]">{isEn ? 'Grades 1 – 12' : 'Lớp 1 – Lớp 12'}</span>
          <button onClick={onClose} className="text-xs text-[var(--accent)] hover:underline cursor-pointer">
            {isEn ? 'Continue as Guest >' : 'Học chế độ Khách >'}
          </button>
        </>
      }
    >
      <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 gap-1 shrink-0">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => {
              sound.playClick();
              setTab(id);
              setAlert(null);
            }}
            className={`px-3 py-2 text-xs font-medium flex items-center gap-1.5 border-b-2 cursor-pointer ${
              tab === id ? 'border-[var(--accent)] text-[var(--accent)] font-semibold' : 'border-transparent text-[var(--text-muted)]'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="p-5 overflow-y-auto flex-1 space-y-4">
        {alert && <AlertBanner type={alert.type} message={alert.msg} />}
        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            {useSupabase && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountRole('student')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                    accountRole === 'student'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] et-well text-[var(--text-secondary)]'
                  }`}
                >
                  <GraduationCap size={15} />
                  <span>{isEn ? 'Student Account' : 'Tài khoản Học sinh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountRole('teacher')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                    accountRole === 'teacher'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] et-well text-[var(--text-secondary)]'
                  }`}
                >
                  <Users size={15} />
                  <span>{isEn ? 'Teacher Account' : 'Tài khoản Giáo viên'}</span>
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`p-2 rounded-xl border flex items-center gap-2 text-left cursor-pointer ${
                    avatarId === av.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] et-well'
                  }`}
                >
                  <PixelMascot mascotId={av.id} size={28} animated={false} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{av.name}</div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">{getAvatarRole(av, language)}</div>
                  </div>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={isEn ? 'Full Name' : 'Họ và tên'} required>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="et-input w-full p-2 text-xs" />
              </Field>
              <Field label={isEn ? 'Username (ASCII)' : 'Tên đăng nhập (không dấu)'} required>
                <input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} className="et-input w-full p-2 text-xs font-mono" />
              </Field>
              <Field label={useSupabase ? (isEn ? 'Password (>= 8 chars)' : 'Mật khẩu (>= 8 ký tự)') : isEn ? 'Password (>= 4 chars)' : 'Mật khẩu (>= 4 ký tự)'} required>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={useSupabase ? 8 : 4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="et-input w-full p-2 pr-8 text-xs"
                  />
                  <button type="button" onClick={() => setShowPass((p) => !p)} className="absolute right-2.5 top-2 text-[var(--text-muted)]">
                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </Field>
              <Field label={isEn ? 'Confirm Password' : 'Xác nhận mật khẩu'} required>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  className="et-input w-full p-2 text-xs"
                />
              </Field>
            </div>
            {accountRole !== 'teacher' && (
              <div className="space-y-1.5">
                {GRADE_GROUPS.map((grp, gIdx) => (
                  <div key={gIdx} className="et-well rounded-xl p-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-semibold w-24 shrink-0 px-1">{levelTitle(gIdx)}:</span>
                    {grp.grades.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${
                          grade === g ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {t('grade_prefix')} {g}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <div className={`grid grid-cols-1 ${accountRole !== 'teacher' ? 'sm:grid-cols-2' : ''} gap-3`}>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder={isEn ? 'School (optional)' : 'Trường học (tùy chọn)'}
                className="et-input w-full p-2 text-xs"
              />
              {accountRole !== 'teacher' && (
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder={isEn ? 'Class (optional)' : 'Tên lớp (tùy chọn)'}
                  className="et-input w-full p-2 text-xs"
                />
              )}
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
              <UserPlus size={15} /> {loading ? (isEn ? 'Creating...' : 'Đang tạo...') : isEn ? 'Create Account' : 'Tạo tài khoản'}
            </Button>
          </form>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            {useSupabase ? (
              <Field label={isEn ? 'Username (or linked Email)' : 'Tên đăng nhập (hoặc Email đã liên kết)'} required>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isEn ? 'Username or email' : 'Nhập tên đăng nhập'}
                  className="et-input w-full p-2.5 text-xs font-mono"
                />
              </Field>
            ) : (
              <Field label={isEn ? 'Username' : 'Tên đăng nhập'} required>
                <input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} className="et-input w-full p-2.5 text-xs font-mono" />
              </Field>
            )}
            <Field label={isEn ? 'Password' : 'Mật khẩu'} required>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="et-input w-full p-2.5 pr-8 text-xs" />
                <button type="button" onClick={() => setShowPass((p) => !p)} className="absolute right-2.5 top-2.5 text-[var(--text-muted)]">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </Field>
            <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
              <LogIn size={15} /> {loading ? (isEn ? 'Signing in...' : 'Đang đăng nhập...') : isEn ? 'Log In' : 'Đăng nhập'}
            </Button>
          </form>
        )}

        {tab === 'accounts' && !useSupabase && (
          <div className="space-y-2">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                onClick={() => {
                  setUsername(acc.username);
                  setTab('login');
                  setAlert(null);
                }}
                className="et-well rounded-xl p-3 flex items-center justify-between cursor-pointer hover:border-[var(--accent-border)]"
              >
                <div className="flex items-center gap-3">
                  <PixelMascot mascotId={acc.avatarId} size={32} animated={false} />
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                      <span>{acc.fullName}</span>
                      <span className="font-mono text-[10px] text-[var(--accent)]">@{acc.username}</span>
                      {AccountManager.isAdmin(acc) && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">
                          <ShieldCheck size={9} /> ADMIN
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {AccountManager.isAdmin(acc) ? (isEn ? 'Full Admin Access' : 'Toàn quyền hệ thống') : `${t('grade_prefix')} ${acc.grade}`} · {acc.progress.xp} XP
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`${isEn ? 'Remove' : 'Gỡ'} "${acc.fullName}"?`)) {
                      AccountManager.deleteAccount(acc.id);
                      setAccounts(AccountManager.getAccounts());
                    }
                  }}
                  className="p-1.5 text-[var(--text-muted)] hover:text-rose-500"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
};
