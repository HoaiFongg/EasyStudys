import React from 'react';
import { CurriculumNode, Grade, UserAccount, UserProgressState } from '../../packages/domain/types';
import { TextbookFilterId } from '../../packages/domain/curriculumFilter';
import { SettingsModal } from '../components/SettingsModal';
import { useRouter } from '../router/RouterContext';

interface SettingsPageProps {
  progress: UserProgressState;
  selectedBook: TextbookFilterId;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  isAdmin: boolean;
  currentAccountId?: string;
  onSwitchAccountSuccess: (account: UserAccount) => void;
  onSelectBook: (book: TextbookFilterId) => void;
  onImportSuccess: (nextProgress: UserProgressState) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  progress,
  selectedBook,
  selectedGrade,
  nodes,
  isAdmin,
  currentAccountId,
  onSwitchAccountSuccess,
  onSelectBook,
  onImportSuccess,
}) => {
  const { navigate } = useRouter();

  return (
    <SettingsModal
      asPage
      progress={progress}
      selectedBook={selectedBook}
      selectedGrade={selectedGrade}
      nodes={nodes}
      isAdmin={isAdmin}
      currentAccountId={currentAccountId}
      onSwitchAccountSuccess={onSwitchAccountSuccess}
      initialTab="language"
      onSelectBook={onSelectBook}
      onImportSuccess={onImportSuccess}
      onClose={() => navigate('/')}
    />
  );
};
