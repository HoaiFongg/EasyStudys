import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import { AuthModal } from '../components/AuthModal';
import { useRouter } from '../router/RouterContext';

interface AuthPageProps {
  mode: 'login' | 'register';
  pendingInviteCode: string | null;
  onAuthSuccess: (account: UserAccount) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  pendingInviteCode,
  onAuthSuccess,
}) => {
  const { navigate } = useRouter();

  return (
    <AuthModal
      asPage
      initialTab={mode}
      onClose={() => navigate('/')}
      onAuthSuccess={(acc) => {
        onAuthSuccess(acc);
        navigate(pendingInviteCode ? '/lop-hoc' : '/');
      }}
    />
  );
};
