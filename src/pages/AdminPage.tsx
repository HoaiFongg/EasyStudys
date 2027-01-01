import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import { AdminDashboard } from '../components/AdminDashboard';
import { useRouter } from '../router/RouterContext';
import { NotFoundPage } from './NotFoundPage';
import { useI18n } from '../i18nContext';

interface AdminPageProps {
  currentAccount: UserAccount | null;
  isAdmin: boolean;
}

export const AdminPage: React.FC<AdminPageProps> = ({ currentAccount, isAdmin }) => {
  const { navigate } = useRouter();
  const { language } = useI18n();
  const isEn = language === 'en';

  if (!isAdmin || !currentAccount) {
    return (
      <NotFoundPage
        path="/admin"
        title={isEn ? 'Access restricted' : 'Không có quyền truy cập'}
        description={
          isEn
            ? 'This area is reserved for EasyStudys administrators.'
            : 'Trang quản trị chỉ dành cho tài khoản Quản trị viên (Admin).'
        }
      />
    );
  }

  return <AdminDashboard currentAccount={currentAccount} onBackHome={() => navigate('/')} />;
};

export default AdminPage;
