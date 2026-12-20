import React, { useEffect } from 'react';
import clsx from 'clsx';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle, Loader2 } from 'lucide-react';
import { sound } from '../../packages/game-core/audio';
import { MathText } from './MathText';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'danger' | 'ghost' | 'blue';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const BTN_VARIANTS = {
  primary: 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-sm border border-[var(--accent-border)]',
  accent: 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm border border-amber-400/50',
  danger: 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm border border-rose-500/40',
  blue: 'bg-sky-600 hover:bg-sky-500 text-white shadow-sm border border-sky-500/40',
  ghost: 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
};

const BTN_SIZES = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-xs sm:text-sm', lg: 'px-5 py-2.5 text-sm sm:text-base' };

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  onClick,
  ...props
}) => (
  <button
    disabled={disabled || loading}
    onClick={(e) => { sound.playClick(); onClick?.(e); }}
    className={clsx(
      'inline-flex items-center justify-center gap-2 rounded-lg font-semibold tracking-tight transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60',
      BTN_VARIANTS[variant], BTN_SIZES[size], className
    )}
    {...props}
  >
    {loading && <Loader2 size={14} className="animate-spin shrink-0" />}
    {children}
  </button>
);

const AVATAR_PALETTES = [
  'bg-emerald-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-amber-600 text-white',
  'bg-teal-600 text-white',
  'bg-slate-700 text-white',
];

function getInitials(name?: string | null): string {
  const clean = (name || '').trim();
  if (!clean) return 'ES';
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(seed?: string | null): string {
  const s = seed || 'es';
  let sum = 0;
  for (let i = 0; i < s.length; i += 1) sum += s.charCodeAt(i);
  return AVATAR_PALETTES[sum % AVATAR_PALETTES.length];
}

export const UserAvatar: React.FC<{ name?: string | null; size?: number; className?: string }> = ({
  name,
  size = 28,
  className,
}) => {
  const fontSize = Math.max(10, Math.round(size * 0.38));
  return (
    <div
      style={{ width: size, height: size, fontSize }}
      className={clsx(
        'rounded-full font-semibold flex items-center justify-center shrink-0 select-none tracking-tight',
        getAvatarTone(name),
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
};

export const PageLoader: React.FC<{ label?: string }> = ({ label = 'Đang tải...' }) => (
  <div className="w-full min-h-[280px] flex flex-col items-center justify-center gap-3 py-12">
    <Loader2 size={28} className="animate-spin text-[var(--accent)]" />
    <span className="text-xs font-medium text-[var(--text-muted)]">{label}</span>
  </div>
);

export const PixelButton = Button;

export const Card: React.FC<{ children: React.ReactNode; variant?: 'default' | 'gold' | 'green'; className?: string; onClick?: () => void }> = ({
  children, variant = 'default', className, onClick,
}) => (
  <div
    onClick={onClick}
    className={clsx(
      'et-surface rounded-xl p-4 transition-all duration-200',
      variant === 'green' && 'border-emerald-500/45 bg-emerald-500/[0.04]',
      variant === 'gold' && 'border-amber-500/45 bg-amber-500/[0.04]',
      onClick && 'cursor-pointer et-card-hover',
      className
    )}
  >
    {children}
  </div>
);

export const PixelCard = Card;

export const ModalShell: React.FC<{
  title: React.ReactNode; subtitle?: string; icon?: React.ReactNode;
  onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; maxWidthClass?: string;
}> = ({ title, subtitle, icon, onClose, children, footer, maxWidthClass = 'max-w-4xl' }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 overflow-y-auto backdrop-blur-md" style={{ backgroundColor: 'var(--bg-scrim)' }}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={clsx('w-full max-h-[92vh] flex flex-col rounded-2xl overflow-hidden anim-modal-in border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]', maxWidthClass)}
        style={{ boxShadow: 'var(--shadow-modal)' }}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {icon && <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 shrink-0">{icon}</div>}
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{title}</div>
              {subtitle && <div className="text-xs text-[var(--text-muted)] truncate">{subtitle}</div>}
            </div>
          </div>
          <button
            onClick={() => { sound.playClick(); onClose(); }}
            aria-label="Close"
            className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
        {children}
        {footer && (
          <div className="px-4 sm:px-6 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-3 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const AlertBanner: React.FC<{ type: 'error' | 'success' | 'warning' | 'info'; message: string; className?: string }> = ({ type, message, className }) => {
  const styles = {
    error: 'bg-rose-500/10 border-rose-500/35 text-rose-600 dark:text-rose-300',
    success: 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
    warning: 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-300',
    info: 'bg-sky-500/10 border-sky-500/35 text-sky-700 dark:text-sky-300',
  }[type];
  const Icon = { error: AlertCircle, success: CheckCircle2, warning: AlertTriangle, info: Info }[type];
  return (
    <div className={clsx('rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2.5', styles, className)}>
      <Icon size={15} className="shrink-0 mt-0.5" />
      <span className="leading-relaxed"><MathText text={message} /></span>
    </div>
  );
};

export const Field: React.FC<{ label: string; required?: boolean; children: React.ReactNode }> = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    {children}
  </div>
);
