import React, { useEffect } from 'react';
import { CurriculumNode, SubjectId } from '../../packages/domain/types';
import { inferCourseSlugFromLessonId, inferSubjectFromLessonId } from '../router/courses';
import { useRouter } from '../router/RouterContext';
import { useI18n } from '../i18nContext';
import { LessonModal } from '../components/LessonModal';
import { PageLoader } from '../components/ui';
import { NotFoundPage } from './NotFoundPage';
import { MainLayout } from '../layouts/MainLayout';
import { UserAccount } from '../../packages/domain/types';

interface LessonPageProps {
  lessonId: string;
  allLoadedNodes: CurriculumNode[];
  loadingSubject: boolean;
  dueCount: number;
  currentAccount: UserAccount | null;
  onEnsureSubjectLoaded: (subject: SubjectId) => void;
  onFinishLesson: (node: CurriculumNode, score: number) => void;
}

export const LessonPage: React.FC<LessonPageProps> = ({
  lessonId,
  allLoadedNodes,
  loadingSubject,
  dueCount,
  currentAccount,
  onEnsureSubjectLoaded,
  onFinishLesson,
}) => {
  const { navigate } = useRouter();
  const { language } = useI18n();
  const isEn = language === 'en';

  const normalizedUpper = lessonId.trim().toUpperCase();
  const inferredSubject = inferSubjectFromLessonId(normalizedUpper);
  const inferredCourseSlug = inferCourseSlugFromLessonId(normalizedUpper);
  const backPath = inferredCourseSlug ? `/khoa-hoc/${inferredCourseSlug}` : '/khoa-hoc';

  useEffect(() => {
    onEnsureSubjectLoaded(inferredSubject);
  }, [inferredSubject, onEnsureSubjectLoaded]);

  const node = allLoadedNodes.find((n) => n.id.toUpperCase() === normalizedUpper) || null;

  if (!node) {
    if (loadingSubject) {
      return (
        <MainLayout activeNav="courses" dueCount={dueCount} currentAccount={currentAccount}>
          <PageLoader label={isEn ? 'Loading lesson...' : 'Đang tải bài học...'} />
        </MainLayout>
      );
    }
    return (
      <MainLayout activeNav={null} dueCount={dueCount} currentAccount={currentAccount}>
        <NotFoundPage
          path={`/bai-hoc/${lessonId}`}
          title={isEn ? 'Lesson not found' : 'Không tìm thấy bài học'}
          description={
            isEn
              ? 'This lesson ID does not exist or may have been moved.'
              : 'Mã bài học này không tồn tại trong chương trình hiện tại.'
          }
        />
      </MainLayout>
    );
  }

  // Dedicated lesson layout: compact top bar with "Về danh sách bài", no footer.
  return (
    <LessonModal
      asPage
      node={node}
      onClose={() => navigate(backPath)}
      onFinishLesson={(score) => {
        onFinishLesson(node, score);
        navigate(backPath);
      }}
    />
  );
};
