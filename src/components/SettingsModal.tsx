import React, { useState } from 'react';
import { UserProgressState } from '../../packages/domain/types';
import { LocalStorageAdapter } from '../../packages/domain/storage';
import { PreferencesManager } from '../../packages/domain/preferences';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { AlertBanner, Button, ModalShell } from './ui';
import { PixelLogo } from './PixelLogo';
import { sound } from '../../packages/game-core/audio';
import { Settings, Globe, Volume2, VolumeX, Share2, GraduationCap, Sliders, Info, Copy, Check, Upload, Play, Key, Plus, Sun, Moon, Monitor, AlertTriangle } from 'lucide-react';

interface SettingsModalProps {
  progress: UserProgressState;
  onImportSuccess: (newProgress: UserProgressState) => void;
  onClose: () => void;
}

type TabId = 'language' | 'sound' | 'backup' | 'teacher' | 'accessibility' | 'about';

export const SettingsModal: React.FC<SettingsModalProps> = ({ progress, onImportSuccess, onClose }) => {
  const { language, setLanguage, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState<TabId>('language');
  const [isMuted, setIsMuted] = useState(() => sound.getMuted());
  const [prefs, setPrefs] = useState(() => PreferencesManager.getPreferences());
  const [copied, setCopied] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [alert, setAlert] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [classCode, setClassCode] = useState('TIN402');

  const backupCode = LocalStorageAdapter.exportProgressCode(progress);
  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setAlert({ type, msg });
    setTimeout(() => setAlert(null), 2500);
  };

  const navItems: Array<{ id: TabId; label: string; Icon: React.ElementType }> = [
    { id: 'language', label: t('settings_nav_language'), Icon: Globe },
    { id: 'sound', label: t('settings_nav_sound'), Icon: Volume2 },
    { id: 'backup', label: t('settings_nav_backup'), Icon: Share2 },
    { id: 'teacher', label: t('settings_nav_teacher'), Icon: GraduationCap },
    { id: 'accessibility', label: t('settings_nav_accessibility'), Icon: Sliders },
    { id: 'about', label: t('settings_nav_about'), Icon: Info },
  ];

  return (
    <ModalShell
      title={t('settings_heading')}
      subtitle="Cấu hình giao diện, trợ năng, âm thanh và quản lý dữ liệu"
      icon={<Settings size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      footer={<><span className="text-xs text-[var(--text-muted)]">EasyTin © 2026</span><Button variant="primary" size="sm" onClick={onClose}>{t('btn_save_settings')}</Button></>}
    >
      {alert && <div className="px-5 pt-3"><AlertBanner type={alert.type} message={alert.msg} /></div>}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 flex flex-row md:flex-col gap-1 overflow-x-auto shrink-0">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => { sound.playClick(); setTab(id); }}
              className={`px-3 py-2 rounded-lg text-left text-xs flex items-center gap-2 shrink-0 cursor-pointer ${
                tab === id ? 'bg-[var(--bg-surface)] text-emerald-500 font-semibold border border-[var(--border-subtle)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                {([{ id: 'vi' as const, code: 'VN', name: 'Tiếng Việt', desc: 'Mặc định GDPT Việt Nam' }, { id: 'en' as const, code: 'EN', name: 'English', desc: 'International & Bilingual' }]).map((l) => (
                  <button key={l.id} onClick={() => { sound.playClick(); setLanguage(l.id); notify(t('settings_saved_msg')); }} className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${language === l.id ? 'border-emerald-500 bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] et-well'}`}>
                    <span className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs">{l.code}</span>
                    <div><div className="text-sm font-semibold">{l.name}</div><div className="text-[11px] text-[var(--text-muted)]">{l.desc}</div></div>
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'sound' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_sound_label')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_sound_desc')}</p></div>
              <div className="et-well rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Trạng thái âm thanh tương tác</span>
                  <Button variant={isMuted ? 'danger' : 'primary'} size="sm" onClick={() => { const n = !isMuted; sound.setMuted(n); setIsMuted(n); if (!n) sound.playClick(); notify(n ? t('settings_sound_off') : t('settings_sound_on')); }}>
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />} {isMuted ? t('settings_sound_off') : t('settings_sound_on')}
                  </Button>
                </div>
                {!isMuted && (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)]">Thử:</span>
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
                  <Button variant="ghost" size="sm" onClick={() => setClassCode(`TIN${Math.floor(100 + Math.random() * 900)}`)}><Plus size={13} /> Đổi mã</Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[['Nhầm lẫn thiết bị Vào / Ra', '32% học sinh chọn màn hình cảm ứng chỉ là thiết bị xuất.'], ['Cấu trúc rẽ nhánh (If - Else)', '24% học sinh quên điều kiện ngược ở nhánh Else.']].map(([ttl, dsc]) => (
                  <div key={ttl} className="et-well rounded-xl p-3 flex items-start gap-2 border border-amber-500/30">
                    <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5" />
                    <div><div className="text-xs font-semibold">{ttl}</div><div className="text-[11px] text-[var(--text-muted)]">{dsc}</div></div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'accessibility' && (
            <>
              <div><h3 className="font-semibold text-sm">{t('settings_theme_label')}</h3><p className="text-xs text-[var(--text-muted)]">{t('settings_theme_desc')}</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {([{ id: 'dark' as const, label: 'Tối (Obsidian)', Icon: Moon }, { id: 'light' as const, label: 'Sáng (Daylight)', Icon: Sun }, { id: 'system' as const, label: 'Tự động', Icon: Monitor }]).map(({ id, label, Icon }) => (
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
                <div><span className="text-[var(--text-muted)]">Nền tảng:</span> <strong>EasyTin Multi-Subject</strong></div>
                <div><span className="text-[var(--text-muted)]">Chương trình:</span> <strong>Toán 1–12 (144) · Tin 3–12 (137)</strong></div>
                <div><span className="text-[var(--text-muted)]">Sách giáo khoa:</span> <strong>KNTT · Cánh Diều · CTST</strong></div>
                <div><span className="text-[var(--text-muted)]">Công thức & Đồ họa:</span> <strong>KaTeX & Interactive SVG</strong></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
