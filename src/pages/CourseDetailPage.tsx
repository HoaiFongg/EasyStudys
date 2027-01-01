import React, { useEffect } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { TextbookFilterId } from '../../packages/domain/curriculumFilter';
import { getCourseBySlug, getCoursePath, getLessonPath } from '../router/courses';
import { useRouter } from '../router/RouterContext';
import { WorldMap } from '../components/WorldMap';
import { NotFoundPage } from './NotFoundPage';

interface CourseDetailPageProps {
  courseSlug: string;
  selectedSubject: SubjectId;
  selectedBook: TextbookFilterId;
  isAdmin: boolean;
  currentWorld: CurriculumWorld;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  loadingSubject: boolean;
  mastery: Record<string, NodeMasteryRecord>;
  dueCount: number;
  onSyncSubjectAndGrade: (subject: SubjectId, grade: Grade) => void;
  onSelectBook: (book: TextbookFilterId) => void;
}

export const CourseDetailPage: React.FC<CourseDetailPageProps> = ({
  courseSlug,
  selectedSubject,
  selectedBook,
  isAdmin,
  currentWorld,
  selectedGrade,
  nodes,
  loadingSubject,
  mastery,
  dueCount,
  onSyncSubjectAndGrade,
  onSelectBook,
}) => {
  const { navigate } = useRouter();
  const course = getCourseBySlug(courseSlug);

  useEffect(() => {
    if (!course) return;
    if (selectedSubject !== course.subject || selectedGrade !== course.grade) {
      onSyncSubjectAndGrade(course.subject, course.grade);
    }
  }, [course, selectedSubject, selectedGrade, onSyncSubjectAndGrade]);

  if (!course) {
    return <NotFoundPage path={`/khoa-hoc/${courseSlug}`} />;
  }

  return (
    <WorldMap
      selectedSubject={course.subject}
      selectedBook={selectedBook}
      isAdmin={isAdmin}
      onSelectSubject={(subj) => navigate(getCoursePath(subj, course.grade))}
      currentWorld={currentWorld}
      selectedGrade={course.grade}
      nodes={nodes}
      loadingSubject={loadingSubject}
      mastery={mastery}
      onSelectNode={(node) => navigate(getLessonPath(node.id))}
      onGradeChange={(nextGrade) => navigate(getCoursePath(course.subject, nextGrade))}
      onSelectBook={onSelectBook}
      onOpenTextbookSettings={() => navigate('/cai-dat')}
      onOpenReview={() => navigate('/tien-do')}
      dueCount={dueCount}
      onOpenGeometry3D={() => navigate('/xuong-3d')}
    />
  );
};
