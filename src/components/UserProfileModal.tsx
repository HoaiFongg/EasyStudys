import React, { useState } from 'react';
import { Grade, UserAccount } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS, getRankTitle } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button, Field, ModalShell } from './ui';
import { PixelMascot } from './PixelMascot';
import { PixelXpIcon, PixelFlameIcon, PixelStarIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import { User, Edit3, Key, LogOut, Users, Award } from 'lucide-react';

interface UserProfileModalProps {
  account: UserAccount;
  onClose: () => void;
  onLogout: () => void;
  onSwitchAccount: () => void;
  onUpdateSuccess: (updated: UserAccount) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ account, onClose, onLogout, onSwitchAccount, onUpdateSuccess }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const [editing, setEditing] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [fullName, setFullName] = useState(account.fullName);
  const [grade, setGrade] = useState<Grade>(account.grade);
  const [schoolName, setSchoolName] = useState(account.schoolName || '');
  const [className, setClassName] = useState(account.className || '');
  const [avatarId, setAvatarId] = useState(account.avatarId);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const completed = Object.values(account.progress.mastery).filter((m) => m.isCompleted).length;
  const threeStars = Object.values(account.progress.mastery).filter((m) => m.stars === 3).length;

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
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

  const changePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPass) { sound.playMistake(); setAlert({ type: 'error', msg: isEn ? 'Passwords do not match.' : 'Mật khẩu không khớp.' }); return; }
    const res = AccountManager.updateProfile(account.id, { newPassword });
    if (res.success && res.account) {
      sound.playVictory();
      setAlert({ type: 'success', msg: isEn ? 'Password changed.' : 'Đã đổi mật khẩu.' });
      setShowPass(false); setNewPassword(''); setConfirmPass('');
      onUpdateSuccess(res.account);
    } else {
      sound.playMistake();
      setAlert({ type: 'error', msg: res.error || (isEn ? 'Could not change password.' : 'Không thể đổi mật khẩu.') });
    }
  };

  return (
    <ModalShell title={`${isEn ? 'Profile' : 'Hồ sơ'} · ${account.fullName}`} subtitle={`@${account.username}`} icon={<User size={18} />} onClose={onClose} maxWidthClass="max-w-xl">
      <div className="p-5 overflow-y-auto flex-1 space-y-4">
        {alert && <AlertBanner type={alert.type} message={alert.msg} />}
        {!editing ? (
          <>
            <div className="et-well rounded-xl p-4 flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                <PixelMascot mascotId={account.avatarId} size={48} animated={true} />
              </div>
              <div>
                <div className="font-bold text-base">{account.fullName}</div>
                <div className="text-xs text-[var(--accent)] font-medium">{t('grade_prefix')} {account.grade} {account.className ? `· ${account.className}` : ''}</div>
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
                  <input type="password" required placeholder={isEn ? 'New password (>= 4 chars)' : 'Mật khẩu mới (>=4 ký tự)'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="et-input p-2 text-xs" />
                  <input type="password" required placeholder={isEn ? 'Confirm password' : 'Nhập lại mật khẩu'} value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} className="et-input p-2 text-xs" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowPass(false)}>{isEn ? 'Cancel' : 'Hủy'}</Button>
                  <Button type="submit" variant="primary" size="sm">{isEn ? 'Save' : 'Lưu'}</Button>
                </div>
              </form>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => setEditing(true)}><Edit3 size={13} /> {isEn ? 'Edit' : 'Chỉnh sửa'}</Button>
              {!showPass && <Button variant="ghost" size="sm" onClick={() => setShowPass(true)}><Key size={13} /> {isEn ? 'Password' : 'Đổi mật khẩu'}</Button>}
              <Button variant="ghost" size="sm" onClick={onSwitchAccount}><Users size={13} /> {isEn ? 'Switch User' : 'Đổi tài khoản'}</Button>
              <Button variant="danger" size="sm" onClick={onLogout} className="ml-auto"><LogOut size={13} /> {isEn ? 'Log Out' : 'Đăng xuất'}</Button>
            </div>
          </>
        ) : (
          <form onSubmit={saveProfile} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button key={av.id} type="button" onClick={() => setAvatarId(av.id)} className={`p-2 rounded-lg border flex items-center gap-2 cursor-pointer ${avatarId === av.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'et-well'}`}>
                  <PixelMascot mascotId={av.id} size={24} animated={false} />
                  <span className="text-[11px] truncate">{av.name}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={isEn ? 'Full Name' : 'Họ tên'} required><input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="et-input w-full p-2 text-xs" /></Field>
              <Field label={isEn ? 'Grade' : 'Khối lớp'}><select value={grade} onChange={(e) => setGrade(Number(e.target.value) as Grade)} className="et-input w-full p-2 text-xs">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">{t('grade_prefix')} {g}</option>)}</select></Field>
              <Field label={isEn ? 'School' : 'Trường'}><input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="et-input w-full p-2 text-xs" /></Field>
              <Field label={isEn ? 'Class' : 'Lớp'}><input type="text" value={className} onChange={(e) => setClassName(e.target.value)} className="et-input w-full p-2 text-xs" /></Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>{isEn ? 'Cancel' : 'Hủy'}</Button>
              <Button type="submit" variant="primary" size="sm">{isEn ? 'Save Changes' : 'Lưu thay đổi'}</Button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
};
