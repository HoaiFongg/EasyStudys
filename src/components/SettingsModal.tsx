import React, { useState } from 'react';
import { CurriculumNode, Grade, UserAccount, UserProgressState } from '../../packages/domain/types';
import { countByTextbook, TextbookFilterId } from '../../packages/domain/curriculumFilter';
import { AccountManager, DEFAULT_ADMIN_CREDENTIALS } from '../../packages/domain/account';
import { LeitnerManager } from '../../packages/domain/mastery';
import { LocalStorageAdapter } from '../../packages/domain/storage';
import { PreferencesManager } from '../../packages/domain/preferences';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { AlertBanner, Button, ModalShell } from './ui';
import { PixelLogo } from './PixelLogo';
import { sound } from '../../packages/game-core/audio';
import { Settings, Globe, BookOpen, Volume2, VolumeX, Share2, GraduationCap, Sliders, Info, Copy, Check, Upload, Play, Key, Plus, Sun, Moon, Monitor, AlertTriangle, ShieldCheck, Trash2, RotateCcw, Unlock } from 'lucide-react';

export type SettingsTabId = 'language' | 'textbook' | 'sound' | 'backup' | 'teacher' | 'admin' | 'accessibility' | 'about';

interface SettingsModalProps {
  progress: UserProgressState;
  selectedBook: TextbookFilterId;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  isAdmin?: boolean;
  currentAccountId?: string;
  onSwitchAccountSuccess?: (account: UserAccount) => void;
  initialTab?: SettingsTabId;
  onSelectBook: (book: TextbookFilterId) => void;
  onImportSuccess: (newProgress: UserProgressState) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  progress,
  selectedBook,
  selectedGrade,
  nodes,
  isAdmin = false,
  currentAccountId,
  onSwitchAccountSuccess,
  initialTab = 'language',
  onSelectBook,
  onImportSuccess,
  onClose,
}) => {
  const { language, setLanguage, t } = useI18n();
  const isEn = language === 'en';
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState<SettingsTabId>(initialTab);
  const [accountsList, setAccountsList] = useState<UserAccount[]>(() => AccountManager.getAccounts());
  const [isMuted, setIsMuted] = useState(() => sound.getMuted());
  const [prefs, setPrefs] = useState(() => PreferencesManager.getPreferences());
  const [copied, setCopied] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [classCode, setClassCode] = useState('TIN402');

  const backupCode = LocalStorageAdapter.exportProgressCode(progress);
  const counts = countByTextbook(nodes, selectedGrade);
  const textbookOptions: Array<{
    id: TextbookFilterId;
    fullName: string;
    publisher: string;
    count: number;
    dot: string;
    isDefault?: boolean;
  }> = [
    { id: 'kntt', fullName: t('textbook_list_kntt'), publisher: t('textbook_list_kntt_desc'), count: counts.kntt, dot: 'bg-emerald-500', isDefault: true },
    { id: 'canhdieu', fullName: t('textbook_list_canhdieu'), publisher: t('textbook_list_canhdieu_desc'), count: counts.canhdieu, dot: 'bg-amber-500' },
    { id: 'ctst', fullName: t('textbook_list_ctst'), publisher: t('textbook_list_ctst_desc'), count: counts.ctst, dot: 'bg-sky-500' },
    { id: 'all', fullName: t('textbook_list_all'), publisher: t('textbook_list_all_desc'), count: counts.all, dot: 'bg-indigo-500' },
  ];

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setAlert({ type, msg });
    setTimeout(() => setAlert(null), 2500);
  };

  const navItems: Array<{ id: SettingsTabId; label: string; Icon: React.ElementType }> = [
    { id: 'language', label: t('settings_nav_language'), Icon: Globe },
    { id: 'textbook', label: t('settings_nav_textbook'), Icon: BookOpen },
    { id: 'sound', label: t('settings_nav_sound'), Icon: Volume2 },
    { id: 'backup', label: t('settings_nav_backup'), Icon: Share2 },
    { id: 'teacher', label: t('settings_nav_teacher'), Icon: GraduationCap },
    ...(isAdmin ? [{ id: 'admin' as const, label: isEn ? 'Admin Control' : 'Quản trị Admin', Icon: ShieldCheck }] : []),
    { id: 'accessibility', label: t('settings_nav_accessibility'), Icon: Sliders },
    { id: 'about', label: t('settings_nav_about'), Icon: Info },
  ];

  return (
    <ModalShell
      title={t('settings_heading')}
      subtitle={isEn ? 'Configure theme, accessibility, sound, and study data' : 'Cấu hình giao diện, trợ năng, âm thanh và quản lý dữ liệu'}
      icon={<Settings size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      footer={<><span className="text-xs text-[var(--text-muted)]">EasyLearn © 2026</span><Button variant="primary" size="sm" onClick={onClose}>{t('btn_save_settings')}</Button></>}
    >
      {alert && <div className="px-5 pt-3"><AlertBanner type={alert.type} message={alert.msg} /></div>}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 flex flex-row md:flex-col gap-1 overflow-x-auto shrink-0">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => { sound.playClick(); setTab(id); }}
              className={`px-3 py-2 rounded-lg text-left text-xs flex items-center gap-2 shrink-0 cursor-pointer ${tab === id ? 'bg-[var(--bg-surface)] text-emerald-500 font-semibold border border-[var(--border-subtle)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
            >
              <Icon size={14} /> <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {tab === 'language' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_language_label')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_language_desc')}</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  { id: 'vi' as const, code: 'VN', name: 'Tiếng Việt', desc: isEn ? 'Vietnam K-12 Standard' : 'Mặc định GDPT Việt Nam' },
                  { id: 'en' as const, code: 'EN', name: 'English', desc: 'International & Bilingual' },
                ]).map((l) => (
                  <button key={l.id} onClick={() => { sound.playClick(); setLanguage(l.id); notify(t('settings_saved_msg')); }} className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${language === l.id ? 'border-emerald-500 bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] et-well'}`}>
                    <span className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs">{l.code}</span>
                    <div><div className="text-sm font-semibold">{l.name}</div><div className="text-[11px] text-[var(--text-muted)]">{l.desc}</div></div>
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'textbook' && (
            <>
              <div>
                <h3 className="font-semibold text-sm">{t('settings_textbook_label')}</h3>
                <p className="text-xs text-[var(--text-muted)]">{t('settings_textbook_desc')}</p>
              </div>
              <div className="space-y-2.5">
                {textbookOptions.map((opt) => {
                  const selected = selectedBook === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onSelectBook(opt.id);
                        notify(t('settings_saved_msg'));
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        selected
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] et-well hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${selected ? opt.dot : 'bg-[var(--border-strong)]'}`} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold truncate">{opt.fullName}</span>
                            {opt.isDefault && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                {t('settings_textbook_default_badge')}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">{opt.publisher}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {t('grade_prefix')} {selectedGrade}: {opt.count} {t('lessons_suffix')}
                        </span>
                        {selected && <Check size={16} className="text-[var(--accent)]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">{t('textbook_footer_hint')}</div>
            </>
          )}

          {tab === 'sound' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_sound_label')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_sound_desc')}</p></div>
              <div className="et-well rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{isEn ? 'Interactive audio state' : 'Trạng thái âm thanh tương tác'}</span>
                  <Button variant={isMuted ? 'danger' : 'primary'} size="sm" onClick={() => { const n = !isMuted; sound.setMuted(n); setIsMuted(n); if (!n) sound.playClick(); notify(n ? t('settings_sound_off') : t('settings_sound_on')); }}>
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />} {isMuted ? t('settings_sound_off') : t('settings_sound_on')}
                  </Button>
                </div>
                {!isMuted && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)]">{isEn ? 'Test:' : 'Thử:'}</span>
                    <Button variant="ghost" size="sm" onClick={() => sound.playVictory()}><Play size={12} /> Victory</Button>
                    <Button variant="ghost" size="sm" onClick={() => sound.playJump()}><Play size={12} /> Jump</Button>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'backup' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_backup_title')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_backup_desc')}</p></div>
              <div className="et-well rounded-xl p-4 flex gap-2">
                <input readOnly value={backupCode} className="et-input flex-1 p-2 text-xs font-mono select-all" />
                <Button variant="primary" size="sm" onClick={() => { navigator.clipboard.writeText(backupCode); setCopied(true); setTimeout(() => setCopied(false), 2000); notify(t('settings_backup_copied')); }}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t('settings_backup_copied') : t('settings_backup_copy_btn')}
                </Button>
              </div>
              <div className="et-well rounded-xl p-4 flex gap-2">
                <input type="text" value={importInput} onChange={(e) => setImportInput(e.target.value)} placeholder={t('settings_backup_import_placeholder')} className="et-input flex-1 p-2 text-xs font-mono" />
                <Button variant="blue" size="sm" onClick={() => {
                  const res = LocalStorageAdapter.importProgressCode(importInput, progress);
                  if (res) { sound.playVictory(); onImportSuccess(res); notify(t('settings_backup_success')); }
                  else { sound.playMistake(); notify(t('settings_backup_invalid'), 'error'); }
                }}><Upload size={14} /> {t('settings_backup_import_btn')}</Button>
              </div>
            </>
          )}

          {tab === 'teacher' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_teacher_title')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_teacher_code_desc')}</p></div>
              <div className="et-well rounded-xl p-4 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-medium"><Key size={14} className="text-amber-500" /> {t('settings_teacher_code_title')}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-emerald-500 bg-[var(--bg-surface)] px-3 py-1 rounded-lg border border-emerald-500/30">{classCode}</span>
                  <Button variant="ghost" size="sm" onClick={() => setClassCode(`TIN${Math.floor(100 + Math.random() * 900)}`)}><Plus size={13} /> {isEn ? 'New code' : 'Đổi mã'}</Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isEn
                  ? [
                      ['Input vs. Output Confusion', '32% of students classify touchscreens solely as output devices.'],
                      ['Branching Logic (If - Else)', '24% of students forget the inverse condition in the Else branch.'],
                    ]
                  : [
                      ['Nhầm lẫn thiết bị Vào / Ra', '32% học sinh chọn màn hình cảm ứng chỉ là thiết bị xuất.'],
                      ['Cấu trúc rẽ nhánh (If - Else)', '24% học sinh quên điều kiện ngược ở nhánh Else.'],
                    ]
                ).map(([ttl, dsc]) => (
                  <div key={ttl} className="et-well rounded-xl p-3 flex items-start gap-2 border border-amber-500/30">
                    <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5" />
                    <div><div className="text-xs font-semibold">{ttl}</div><div className="text-[11px] text-[var(--text-muted)]">{dsc}</div></div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'admin' && isAdmin && (
            <div className="space-y-4">
              <div className="et-well rounded-xl p-4 border border-amber-500/30 bg-amber-500/[0.05] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
                  <ShieldCheck size={16} />
                  <span>{isEn ? 'Administrator Full Access Controls' : 'Bảng điều khiển Toàn quyền Admin'}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {isEn
                    ? 'Admin accounts bypass all lesson/grade locks across Informatics, Math, and IC3, and can manage all local accounts & progress.'
                    : 'Tài khoản Admin tự động mở khóa toàn bộ bài học ở mọi môn/lớp, đồng thời quản lý toàn bộ tài khoản và tiến độ trên thiết bị.'}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const nextMastery = { ...progress.mastery };
                      const now = Date.now();
                      for (const n of nodes) {
                        const prev = nextMastery[n.id] || LeitnerManager.createInitialRecord(n.id);
                        nextMastery[n.id] = {
                          ...prev,
                          isCompleted: true,
                          stars: 3,
                          bestScore: 1,
                          box: 4,
                          lastReviewedAt: now,
                        };
                      }
                      onImportSuccess({ ...progress, mastery: nextMastery, xp: Math.max(progress.xp, nodes.length * 100) });
                      notify(isEn ? `Marked all ${nodes.length} lessons completed.` : `Đã mở & hoàn thành mẫu toàn bộ ${nodes.length} bài môn này.`);
                    }}
                  >
                    <Unlock size={13} /> {isEn ? 'Complete Current Subject' : 'Hoàn thành mẫu môn hiện tại'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onImportSuccess({ ...progress, mastery: {}, xp: 0 });
                      notify(isEn ? 'Reset current progress to 0.' : 'Đã đặt lại tiến độ về 0.');
                    }}
                  >
                    <RotateCcw size={13} /> {isEn ? 'Reset Progress' : 'Đặt lại tiến độ'}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {isEn ? `All Accounts on Device (${accountsList.length})` : `Quản lý tài khoản trên máy (${accountsList.length})`}
                </div>
                {accountsList.map((acc) => {
                  const isRoot = acc.username.toLowerCase() === DEFAULT_ADMIN_CREDENTIALS.username;
                  const accAdmin = AccountManager.isAdmin(acc);
                  return (
                    <div key={acc.id} className="et-well rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                          <span>{acc.fullName}</span>
                          <span className="font-mono text-[10px] text-[var(--accent)]">@{acc.username}</span>
                          {accAdmin && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">ADMIN</span>
                          )}
                          {acc.id === currentAccountId && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500">{isEn ? 'Active' : 'Đang dùng'}</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {t('grade_prefix')} {acc.grade} · {acc.progress.xp} XP · {Object.values(acc.progress.mastery).filter((m) => m.isCompleted).length} {t('lessons_suffix')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {!isRoot && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const nextRole = accAdmin ? 'student' : 'admin';
                              AccountManager.setAccountRole(acc.id, nextRole);
                              setAccountsList(AccountManager.getAccounts());
                              notify(isEn ? `Updated role for @${acc.username}` : `Đã đổi quyền @${acc.username} thành ${nextRole.toUpperCase()}`);
                            }}
                          >
                            {accAdmin ? (isEn ? 'Set Student' : 'Hạ Student') : (isEn ? 'Make Admin' : 'Cấp Admin')}
                          </Button>
                        )}
                        {acc.id !== currentAccountId && onSwitchAccountSuccess && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              AccountManager.setActiveAccountId(acc.id);
                              onSwitchAccountSuccess(acc);
                              notify(isEn ? `Switched to @${acc.username}` : `Đã chuyển sang @${acc.username}`);
                            }}
                          >
                            {isEn ? 'Impersonate' : 'Đăng nhập vào'}
                          </Button>
                        )}
                        {!isRoot && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`${isEn ? 'Delete' : 'Xóa'} "@${acc.username}"?`)) {
                                AccountManager.deleteAccount(acc.id);
                                setAccountsList(AccountManager.getAccounts());
                              }
                            }}
                            className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                            title={isEn ? 'Delete account' : 'Xóa tài khoản'}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'accessibility' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_theme_label')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_theme_desc')}</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {([
                  { id: 'dark' as const, label: isEn ? 'Dark (Obsidian)' : 'Tối (Obsidian)', Icon: Moon },
                  { id: 'light' as const, label: isEn ? 'Light (Daylight)' : 'Sáng (Daylight)', Icon: Sun },
                  { id: 'system' as const, label: isEn ? 'System Auto' : 'Tự động', Icon: Monitor },
                ]).map(({ id, label, Icon }) => (
                  <button key={id} onClick={() => { sound.playClick(); setTheme(id); notify(label); }} className={`p-3 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${theme === id ? 'border-emerald-500 bg-[var(--accent-soft)] font-semibold' : 'border-[var(--border-subtle)] et-well'}`}>
                    <Icon size={15} className={theme === id ? 'text-emerald-500' : 'text-[var(--text-muted)]'} /> <span className="text-xs">{label}</span>
                  </button>
                ))}
              </div>
              <div className="et-well rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div><div className="text-xs font-semibold">{t('settings_motion_label')}</div><div className="text-[11px] text-[var(--text-muted)]">{t('settings_motion_desc')}</div></div>
                  <Button variant={prefs.reducedMotion ? 'ghost' : 'primary'} size="sm" onClick={() => { const n = PreferencesManager.setReducedMotion(!prefs.reducedMotion); setPrefs(n); notify(n.reducedMotion ? t('settings_motion_off') : t('settings_motion_on')); }}>
                    {prefs.reducedMotion ? t('settings_motion_off') : t('settings_motion_on')}
                  </Button>
                </div>
                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">{t('settings_font_label')}</div>
                  <div className="flex gap-1.5">
                    {([false, true] as const).map((lf) => (
                      <Button key={String(lf)} variant={prefs.largeFont === lf ? 'primary' : 'ghost'} size="sm" onClick={() => { const n = PreferencesManager.setLargeFont(lf); setPrefs(n); notify(lf ? t('font_large') : t('font_standard')); }}>
                        {lf ? t('font_large') : t('font_standard')}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'about' && (
            <div className="space-y-4">
              <div className="et-well rounded-xl p-5 flex justify-center"><PixelLogo size="lg" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs et-well rounded-xl p-4">
                <div><span className="text-[var(--text-muted)]">{isEn ? 'Platform:' : 'Nền tảng:'}</span> <strong>EasyStudys Multi-Subject</strong></div>
                <div><span className="text-[var(--text-muted)]">{isEn ? 'Curricula:' : 'Chương trình:'}</span> <strong>{isEn ? 'Math G1–12 (144) · Info G3–12 (137)' : 'Toán 1–12 (144) · Tin 3–12 (137)'}</strong></div>
                <div><span className="text-[var(--text-muted)]">{isEn ? 'Textbooks:' : 'Sách giáo khoa:'}</span> <strong>KNTT · Cánh Diều · CTST</strong></div>
                <div><span className="text-[var(--text-muted)]">{isEn ? 'Formulas & Visuals:' : 'Công thức & Đồ họa:'}</span> <strong>KaTeX & Interactive SVG</strong></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
