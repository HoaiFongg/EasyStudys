import React from 'react';
import { CurriculumNode, Grade, SubjectId, UserAccount, UserProgressState } from '../../packages/domain/types';
import { HomeHub } from '../components/HomeHub';
import { getCoursePath } from '../router/courses';
import { useRouter } from '../router/RouterContext';

interface HomePageProps {
  selectedSubject: SubjectId;
  progress: UserProgressState;
  currentAccount: UserAccount | null;
  savedAccountsCount: number;
  loadedNodesBySubject: Partial<Record<SubjectId, CurriculumNode[]>>;
  dueCountBySubject: Record<SubjectId, number>;
  onSelectSubject: (subjectId: SubjectId, targetGrade?: Grade) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  selectedSubject,
  progress,
  currentAccount,
  savedAccountsCount,
  loadedNodesBySubject,
  dueCountBySubject,
  onSelectSubject,
}) => {
  const { navigate } = useRouter();

  return (
    <HomeHub
      selectedSubject={selectedSubject}
      progress={progress}
      currentAccount={currentAccount}
      savedAccountsCount={savedAccountsCount}
      loadedNodesBySubject={loadedNodesBySubject}
      dueCountBySubject={dueCountBySubject}
      onSelectSubject={onSelectSubject}
      onSelectSubjectAndEnter={(subjectId, targetGrade) => {
        const grade = targetGrade ?? progress.selectedGrade;
        onSelectSubject(subjectId, targetGrade);
        navigate(getCoursePath(subjectId, grade));
      }}
      onOpenAuth={(tab) => navigate(tab === 'register' ? '/dang-ky' : '/dang-nhap')}
      onOpenProfile={() => navigate('/ho-so')}
      onOpenReview={() => navigate('/tien-do')}
      onOpenAbout={() => navigate('/gioi-thieu')}
      onOpenAdmin={() => navigate('/admin')}
    />
  );
};
