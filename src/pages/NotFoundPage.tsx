import React from 'react';
import { Link } from '../router/RouterContext';
import { useI18n } from '../i18nContext';
import { ArrowLeft, Compass, Home } from 'lucide-react';

interface NotFoundPageProps {
  path?: string;
  title?: string;
  description?: string;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ path, title, description }) => {
  const { language } = useI18n();
  const isEn = language === 'en';

  return (
    <div className="max-w-xl mx-auto w-full py-12 sm:py-20 anim-fade-up">
      <div className="et-surface rounded-2xl p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl et-well flex items-center justify-center text-[var(--accent)]">
          <Compass size={28} />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest uppercase text-[var(--text-muted)]">
            404
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {title || (isEn ? 'Page not found' : 'Không tìm thấy trang')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {description ||
              (isEn
                ? 'The page you are looking for does not exist or may have been moved.'
                : 'Đường dẫn bạn vừa mở không tồn tại hoặc đã được chuyển sang địa chỉ khác.')}
          </p>
          {path && (
            <div className="inline-block mt-1 px-3 py-1 rounded-lg et-well text-xs font-mono text-[var(--text-muted)] break-all">
              {path}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-sm font-semibold transition-colors"
          >
            <Home size={15} />
            <span>{isEn ? 'Back to Home' : 'Về trang chủ'}</span>
          </Link>
          <Link
            to="/khoa-hoc"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-sm font-semibold transition-colors"
          >
            <ArrowLeft size={15} />
            <span>{isEn ? 'Browse courses' : 'Xem khóa học'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
