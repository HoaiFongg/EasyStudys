import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import ClassroomView from '../components/ClassroomView';
import { getLessonPath } from '../router/courses';
import { useRouter } from '../router/RouterContext';

interface ClassroomPageProps {
  currentAccount: UserAccount | null;
  pendingInviteCode: string | null;
  onClearPendingInvite: () => void;
}

export const ClassroomPage: React.FC<ClassroomPageProps> = ({
  currentAccount,
  pendingInviteCode,
  onClearPendingInvite,
}) => {
  const { navigate } = useRouter();

  return (
    <ClassroomView
      currentAccount={currentAccount}
      pendingInviteCode={pendingInviteCode}
      onClearPendingInvite={onClearPendingInvite}
      onOpenAuth={() => navigate('/dang-nhap')}
      onStartCurriculumNode={(node) => navigate(getLessonPath(node.id))}
    />
  );
};

export default ClassroomPage;
