import React, { useState } from 'react';
import { Grade, UserAccount } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS } from '../../packages/domain/account';
import { AlertBanner, Button, Field, ModalShell } from './ui';
import { PixelMascot } from './PixelMascot';
import { sound } from '../../packages/game-core/audio';
import { UserPlus, LogIn, Users, Eye, EyeOff, Trash2, GraduationCap } from 'lucide-react';

interface AuthModalProps {
  initialTab?: 'register' | 'login' | 'accounts';
  onClose: () => void;
  onAuthSuccess: (account: UserAccount) => void;
}

const LEVELS: Array<{ label: string; grades: Grade[] }> = [
  { label: 'Tiểu học', grades: [1, 2, 3, 4, 5] },
  { label: 'THCS', grades: [6, 7, 8, 9] },
  { label: 'THPT', grades: [10, 11, 12] },
];

export const AuthModal: React.FC<AuthModalProps> = ({ initialTab = 'register', onClose, onAuthSuccess }) => {
  const [accounts, setAccounts] = useState(() => AccountManager.getAccounts());
  const [tab, setTab] = useState<'register' | 'login' | 'accounts'>(
    initialTab === 'accounts' && accounts.length === 0 ? 'login' : initialTab
  );
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [grade, setGrade] = useState<Grade>(3);
  const [schoolName, setSchoolName] = useState('');
  const [className, setClassName] = useState('');
  const [avatarId, setAvatarId] = useState('tin_bot');
  const [showPass, setShowPass] = useState(false);
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPass) { sound.playMistake(); setAlert({ type: 'error', msg: 'Mật khẩu xác nhận không khớp.' }); return; }
    const res = AccountManager.createAccount({ fullName, username, password, grade, schoolName, className, avatarId });
    if (res.success && res.account) {
      sound.playVictory();
      setAlert({ type: 'success', msg: `Chào mừng ${res.account.fullName}!` });
      setTimeout(() => { onAuthSuccess(res.account!); onClose(); }, 350);
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || 'Không thể tạo tài khoản.' });
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = AccountManager.login(username, password);
    if (res.success && res.account) {
      sound.playVictory();
      onAuthSuccess(res.account);
      onClose();
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || 'Sai thông tin đăng nhập.' });
    }
  };

  const tabs = [
    { id: 'register' as const, label: 'Tạo tài khoản', Icon: UserPlus },
    { id: 'login' as const, label: 'Đăng nhập', Icon: LogIn },
    ...(accounts.length > 0 ? [{ id: 'accounts' as const, label: `Tài khoản (${accounts.length})`, Icon: Users }] : []),
  ];

  return (
    <ModalShell
      title={tab === 'register' ? 'Tạo tài khoản học tập' : tab === 'login' ? 'Đăng nhập EasyTin' : 'Tài khoản trên máy'}
      subtitle="Đồng bộ tiến độ XP, chuỗi ngày học và hộp ôn tập Leitner"
      icon={<GraduationCap size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      footer={<><span className="text-xs text-[var(--text-muted)]">Lớp 1 – Lớp 12</span><button onClick={onClose} className="text-xs text-[var(--accent)] hover:underline cursor-pointer">Học chế độ Khách &gt;</button></>}
    >
      <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 gap-1 shrink-0">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => { sound.playClick(); setTab(id); setAlert(null); }} className={`px-3 py-2 text-xs font-medium flex items-center gap-1.5 border-b-2 cursor-pointer ${tab === id ? 'border-[var(--accent)] text-[var(--accent)] font-semibold' : 'border-transparent text-[var(--text-muted)]'}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="p-5 overflow-y-auto flex-1 space-y-4">
        {alert && <AlertBanner type={alert.type} message={alert.msg} />}
        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button key={av.id} type="button" onClick={() => setAvatarId(av.id)} className={`p-2 rounded-xl border flex items-center gap-2 text-left cursor-pointer ${avatarId === av.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] et-well'}`}>
                  <PixelMascot mascotId={av.id} size={28} animated={false} />
                  <div className="min-w-0"><div className="text-xs font-semibold truncate">{av.name}</div><div className="text-[10px] text-[var(--text-muted)] truncate">{av.role}</div></div>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Họ và tên" required><input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="et-input w-full p-2 text-xs" /></Field>
              <Field label="Tên đăng nhập (không dấu)" required><input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} className="et-input w-full p-2 text-xs font-mono" /></Field>
              <Field label="Mật khẩu (>= 4 ký tự)" required>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="et-input w-full p-2 pr-8 text-xs" />
                  <button type="button" onClick={() => setShowPass((p) => !p)} className="absolute right-2.5 top-2 text-[var(--text-muted)]">{showPass ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                </div>
              </Field>
              <Field label="Xác nhận mật khẩu" required><input type={showPass ? 'text' : 'password'} required value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} className="et-input w-full p-2 text-xs" /></Field>
            </div>
            <div className="space-y-1.5">
              {LEVELS.map((grp) => (
                <div key={grp.label} className="et-well rounded-xl p-2 flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold w-20 shrink-0 px-1">{grp.label}:</span>
                  {grp.grades.map((g) => (
                    <button key={g} type="button" onClick={() => setGrade(g)} className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer ${grade === g ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'}`}>Lớp {g}</button>
                  ))}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} placeholder="Trường học (tùy chọn)" className="et-input w-full p-2 text-xs" />
              <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Tên lớp (tùy chọn)" className="et-input w-full p-2 text-xs" />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full"><UserPlus size={15} /> Tạo tài khoản</Button>
          </form>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <Field label="Tên đăng nhập" required><input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} className="et-input w-full p-2.5 text-xs font-mono" /></Field>
            <Field label="Mật khẩu" required>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="et-input w-full p-2.5 pr-8 text-xs" />
                <button type="button" onClick={() => setShowPass((p) => !p)} className="absolute right-2.5 top-2.5 text-[var(--text-muted)]">{showPass ? <EyeOff size={15} /> : <Eye size={15} />}</button>
              </div>
            </Field>
            <Button type="submit" variant="primary" size="md" className="w-full"><LogIn size={15} /> Đăng nhập</Button>
          </form>
        )}

        {tab === 'accounts' && (
          <div className="space-y-2">
            {accounts.map((acc) => (
              <div key={acc.id} onClick={() => { setUsername(acc.username); setTab('login'); setAlert(null); }} className="et-well rounded-xl p-3 flex items-center justify-between cursor-pointer hover:border-[var(--accent-border)]">
                <div className="flex items-center gap-3">
                  <PixelMascot mascotId={acc.avatarId} size={32} animated={false} />
                  <div>
                    <div className="text-xs font-semibold">{acc.fullName} <span className="font-mono text-[10px] text-[var(--accent)]">@{acc.username}</span></div>
                    <div className="text-[11px] text-[var(--text-muted)]">Lớp {acc.grade} · {acc.progress.xp} XP</div>
                  </div>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); if (window.confirm(`Gỡ "${acc.fullName}"?`)) { AccountManager.deleteAccount(acc.id); setAccounts(AccountManager.getAccounts()); } }} className="p-1.5 text-[var(--text-muted)] hover:text-rose-500"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
};
