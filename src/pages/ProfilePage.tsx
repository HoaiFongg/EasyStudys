import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import { UserProfileModal } from '../components/UserProfileModal';
import { useRouter, Link } from '../router/RouterContext';
import { useI18n } from '../i18nContext';
import { LogIn } from 'lucide-react';

interface ProfilePageProps {
  currentAccount: UserAccount | null;
  onLogout: () => Promise<void>;
  onUpdateSuccess: (updated: UserAccount) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  currentAccount,
  onLogout,
  onUpdateSuccess,
}) => {
  const { navigate } = useRouter();
  const { language } = useI18n();
  const isEn = language === 'en';

  if (!currentAccount) {
    return (
      <div className="max-w-md mx-auto py-16 anim-fade-up">
        <div className="et-surface rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold">{isEn ? 'Sign in required' : 'Cần đăng nhập'}</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'Please sign in to view and manage your student profile.'
              : 'Vui lòng đăng nhập để xem và cập nhật hồ sơ cá nhân.'}
          </p>
          <Link
            to="/dang-nhap"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-sm font-semibold transition-colors"
          >
            <LogIn size={15} />
            <span>{isEn ? 'Log In' : 'Đăng nhập'}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <UserProfileModal
      asPage
      account={currentAccount}
      onClose={() => navigate('/')}
      onLogout={onLogout}
      onSwitchAccount={() => navigate('/dang-nhap')}
      onUpdateSuccess={onUpdateSuccess}
    />
  );
};
