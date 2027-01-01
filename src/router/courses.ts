import { Grade, SubjectId } from '../../packages/domain/types';
import { inferSubjectFromNodeId } from '../../packages/domain/subjects';

export interface CourseDefinition {
  slug: string;
  subject: SubjectId;
  grade: Grade;
  titleVi: string;
  titleEn: string;
  shortVi: string;
  shortEn: string;
  groupVi: string;
  groupEn: string;
  descriptionVi: string;
  descriptionEn: string;
}

const IC3_COURSES: CourseDefinition[] = [
  {
    slug: 'ic3-spark-l1',
    subject: 'intl-informatics',
    grade: 3,
    titleVi: 'IC3 Spark · Level 1',
    titleEn: 'IC3 Spark · Level 1',
    shortVi: 'Spark Lv 1',
    shortEn: 'Spark Lv 1',
    groupVi: 'Cấp 1 · IC3 Spark',
    groupEn: 'Tier 1 · IC3 Spark',
    descriptionVi: 'Làm quen máy tính, thiết bị số và an toàn cơ bản (Lớp 3).',
    descriptionEn: 'Computers, digital devices, and basic online safety (Grade 3).',
  },
  {
    slug: 'ic3-spark-l2',
    subject: 'intl-informatics',
    grade: 4,
    titleVi: 'IC3 Spark · Level 2',
    titleEn: 'IC3 Spark · Level 2',
    shortVi: 'Spark Lv 2',
    shortEn: 'Spark Lv 2',
    groupVi: 'Cấp 1 · IC3 Spark',
    groupEn: 'Tier 1 · IC3 Spark',
    descriptionVi: 'Ứng dụng văn phòng, Internet và quản lý tệp tin (Lớp 4).',
    descriptionEn: 'Key applications, Internet basics, and file management (Grade 4).',
  },
  {
    slug: 'ic3-spark-l3',
    subject: 'intl-informatics',
    grade: 5,
    titleVi: 'IC3 Spark · Level 3',
    titleEn: 'IC3 Spark · Level 3',
    shortVi: 'Spark Lv 3',
    shortEn: 'Spark Lv 3',
    groupVi: 'Cấp 1 · IC3 Spark',
    groupEn: 'Tier 1 · IC3 Spark',
    descriptionVi: 'Kỹ năng số nâng cao và công dân số tiểu học (Lớp 5).',
    descriptionEn: 'Intermediate digital skills and elementary digital citizenship (Grade 5).',
  },
  {
    slug: 'ic3-gs6-l1',
    subject: 'intl-informatics',
    grade: 6,
    titleVi: 'IC3 GS6 · Level 1',
    titleEn: 'IC3 GS6 · Level 1',
    shortVi: 'GS6 Lv 1',
    shortEn: 'GS6 Lv 1',
    groupVi: 'Cấp 2 · IC3 GS6',
    groupEn: 'Tier 2 · IC3 GS6',
    descriptionVi: 'Công nghệ nền tảng, công dân số và quản lý thông tin (Lớp 6).',
    descriptionEn: 'Technology basics, digital citizenship, and information management (Grade 6).',
  },
  {
    slug: 'ic3-gs6-l2',
    subject: 'intl-informatics',
    grade: 7,
    titleVi: 'IC3 GS6 · Level 2',
    titleEn: 'IC3 GS6 · Level 2',
    shortVi: 'GS6 Lv 2',
    shortEn: 'GS6 Lv 2',
    groupVi: 'Cấp 2 · IC3 GS6',
    groupEn: 'Tier 2 · IC3 GS6',
    descriptionVi: 'Cộng tác trực tuyến, tạo nội dung số và an toàn thông tin (Lớp 7).',
    descriptionEn: 'Online collaboration, content creation, and cybersecurity (Grade 7).',
  },
  {
    slug: 'ic3-gs6-l3',
    subject: 'intl-informatics',
    grade: 8,
    titleVi: 'IC3 GS6 · Level 3',
    titleEn: 'IC3 GS6 · Level 3',
    shortVi: 'GS6 Lv 3',
    shortEn: 'GS6 Lv 3',
    groupVi: 'Cấp 2 · IC3 GS6',
    groupEn: 'Tier 2 · IC3 GS6',
    descriptionVi: 'Tự động hóa, bảo mật nâng cao và xử lý sự cố số (Lớp 8).',
    descriptionEn: 'Advanced digital workflows, security, and troubleshooting (Grade 8).',
  },
];

function buildGradeGroup(grade: number): { vi: string; en: string } {
  if (grade <= 5) return { vi: 'Tiểu học', en: 'Elementary' };
  if (grade <= 9) return { vi: 'THCS', en: 'Middle School' };
  return { vi: 'THPT', en: 'High School' };
}

const INFORMATICS_COURSES: CourseDefinition[] = ([3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as Grade[]).map((grade) => {
  const grp = buildGradeGroup(grade);
  return {
    slug: `tin-hoc-${grade}`,
    subject: 'informatics',
    grade,
    titleVi: `Tin học · Lớp ${grade}`,
    titleEn: `Informatics · Grade ${grade}`,
    shortVi: `Lớp ${grade}`,
    shortEn: `Grade ${grade}`,
    groupVi: grp.vi,
    groupEn: grp.en,
    descriptionVi: `Chương trình Tin học GDPT 2018 dành cho học sinh lớp ${grade}.`,
    descriptionEn: `GDPT 2018 Informatics curriculum for Grade ${grade}.`,
  };
});

const MATH_COURSES: CourseDefinition[] = ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as Grade[]).map((grade) => {
  const grp = buildGradeGroup(grade);
  return {
    slug: `toan-${grade}`,
    subject: 'math',
    grade,
    titleVi: `Toán học · Lớp ${grade}`,
    titleEn: `Mathematics · Grade ${grade}`,
    shortVi: `Lớp ${grade}`,
    shortEn: `Grade ${grade}`,
    groupVi: grp.vi,
    groupEn: grp.en,
    descriptionVi: `Chương trình Toán học GDPT 2018 dành cho học sinh lớp ${grade}.`,
    descriptionEn: `GDPT 2018 Mathematics curriculum for Grade ${grade}.`,
  };
});

export const ALL_COURSES: CourseDefinition[] = [
  ...IC3_COURSES,
  ...INFORMATICS_COURSES,
  ...MATH_COURSES,
];

const COURSE_BY_SLUG = new Map<string, CourseDefinition>(ALL_COURSES.map((c) => [c.slug, c]));

export function getCourseBySlug(slug: string): CourseDefinition | undefined {
  return COURSE_BY_SLUG.get(slug.trim().toLowerCase());
}

export function getCoursesBySubject(subject: SubjectId): CourseDefinition[] {
  return ALL_COURSES.filter((c) => c.subject === subject);
}

export function getCourseSlug(subject: SubjectId, grade: number): string {
  if (subject === 'intl-informatics') {
    if (grade >= 3 && grade <= 5) return `ic3-spark-l${grade - 2}`;
    if (grade >= 6 && grade <= 8) return `ic3-gs6-l${grade - 5}`;
    return 'ic3-gs6-l1';
  }
  if (subject === 'math') return `toan-${grade}`;
  return `tin-hoc-${grade}`;
}

export function getCoursePath(subject: SubjectId, grade: number): string {
  return `/khoa-hoc/${getCourseSlug(subject, grade)}`;
}

export function getLessonPath(lessonId: string): string {
  return `/bai-hoc/${lessonId.toLowerCase()}`;
}

export function inferCourseSlugFromLessonId(lessonId: string): string | null {
  const upper = lessonId.trim().toUpperCase();
  const ic3Spark = /^IC3-S([1-3])-\d+/.exec(upper);
  if (ic3Spark) return `ic3-spark-l${ic3Spark[1]}`;

  const ic3Gs6 = /^IC3-G([1-3])-\d+/.exec(upper);
  if (ic3Gs6) return `ic3-gs6-l${ic3Gs6[1]}`;

  const math = /^M(\d{1,2})-\d+/.exec(upper);
  if (math) return `toan-${Number.parseInt(math[1], 10)}`;

  const info = /^G(\d{1,2})-\d+/.exec(upper);
  if (info) return `tin-hoc-${Number.parseInt(info[1], 10)}`;

  return null;
}

export function inferSubjectFromLessonId(lessonId: string): SubjectId {
  return inferSubjectFromNodeId(lessonId.trim().toUpperCase());
}
