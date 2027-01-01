import React from 'react';
import { useI18n } from '../../i18nContext';

export const Footer: React.FC = () => {
  const { t } = useI18n();

  return (
    <footer className="relative z-10 bg-[#114B36] text-white/90 py-5 px-4 sm:px-6 lg:px-8 text-xs">
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="space-y-1">
          <div>{t('footer_copyright')}</div>
          <div className="text-emerald-100/80">
            Tạo bởi <strong className="text-white">hoaifong</strong> · Liên hệ:{' '}
            <a href="mailto:hoaifongg@gmail.com" className="underline hover:text-white">
              hoaifongg@gmail.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
