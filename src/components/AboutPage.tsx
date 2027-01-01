import React from 'react';
import { useI18n } from '../i18nContext';
import { Button } from './ui';
import { PixelMapIcon } from './PixelIcons';
import { ArrowRight, Calculator, Globe, Laptop } from 'lucide-react';
import { SUBJECT_CATALOG } from '../../packages/domain/subjects';

export const AboutPage: React.FC<{ onBackToCurriculum: () => void }> = ({ onBackToCurriculum }) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const mathTotal = SUBJECT_CATALOG.find((s) => s.id === 'math')?.totalLessons ?? 0;
  const infoTotal = SUBJECT_CATALOG.find((s) => s.id === 'informatics')?.totalLessons ?? 0;
  const intlTotal = SUBJECT_CATALOG.find((s) => s.id === 'intl-informatics')?.totalLessons ?? 0;
  const totalLessons = mathTotal + infoTotal + intlTotal;

  const subjects = [
    {
      icon: Calculator,
      name: isEn ? 'Mathematics' : 'Toán học',
      meta: isEn ? `Grades 1–12 · ${mathTotal} lessons` : `Lớp 1–12 · ${mathTotal} bài`,
      groups: isEn
        ? [
            { label: 'Grades 1–5', text: 'Numbers, arithmetic, fractions, decimals, and basic geometry.' },
            { label: 'Grades 6–9', text: 'Integers, algebra, equations, Thales, Pythagoras, and circles.' },
            { label: 'Grades 10–12', text: 'Vectors, functions, calculus, 3D geometry (Oxyz), probability, and 3D Geometry Lab.' },
          ]
        : [
            { label: 'Lớp 1–5', text: 'Số tự nhiên, phép tính, phân số, số thập phân và hình học cơ bản.' },
            { label: 'Lớp 6–9', text: 'Số nguyên, đại số, phương trình, hệ phương trình, Thalès, Pythagore và đường tròn.' },
            { label: 'Lớp 10–12', text: 'Vectơ, hàm số, giải tích, tọa độ Oxyz, xác suất và phòng thí nghiệm Hình học 3D.' },
          ],
    },
    {
      icon: Laptop,
      name: isEn ? 'Informatics' : 'Tin học',
      meta: isEn ? `Grades 3–12 · ${infoTotal} lessons` : `Lớp 3–12 · ${infoTotal} bài`,
      groups: isEn
        ? [
            { label: 'Grades 3–5', text: 'Computer basics, typing, online safety, word processing, and block logic.' },
            { label: 'Grades 6–9', text: 'Binary data, Internet & networks, spreadsheets, and core algorithms.' },
            { label: 'Grades 10–12', text: 'Python programming, logic gates, relational databases (SQL), and AI basics.' },
          ]
        : [
            { label: 'Lớp 3–5', text: 'Làm quen máy tính, gõ phím, an toàn mạng, soạn thảo văn bản và tư duy thuật toán.' },
            { label: 'Lớp 6–9', text: 'Dữ liệu nhị phân, mạng Internet, bảng tính điện tử và các thuật toán cơ bản.' },
            { label: 'Lớp 10–12', text: 'Lập trình Python, cổng logic số, cơ sở dữ liệu SQL và ứng dụng trí tuệ nhân tạo.' },
          ],
    },
    {
      icon: Globe,
      name: isEn ? 'International Informatics (IC3)' : 'Tin học Quốc tế IC3',
      meta: isEn ? `IC3 Spark & GS6 · ${intlTotal} lessons` : `IC3 Spark & GS6 · ${intlTotal} bài`,
      groups: isEn
        ? [
            { label: 'IC3 Spark (Lv 1–3)', text: 'Computing fundamentals, key applications, and living online for elementary students.' },
            { label: 'IC3 GS6 (Lv 1–3)', text: 'Digital citizenship, information management, collaboration, and troubleshooting.' },
          ]
        : [
            { label: 'IC3 Spark (Lv 1–3)', text: 'Kiến thức máy tính, ứng dụng văn phòng và kỹ năng trực tuyến cho Tiểu học.' },
            { label: 'IC3 GS6 (Lv 1–3)', text: 'Công dân số, quản lý thông tin, cộng tác trực tuyến và xử lý sự cố cho THCS/THPT.' },
          ],
    },
  ];

  const lessonSteps = isEn
    ? ['1. Warm-Up', '2. Theory & Examples', '3. Interactive Exercise', '4. Practice Quiz', '5. Leitner Review']
    : ['1. Khởi động', '2. Lí thuyết & Ví dụ', '3. Bài tập tương tác', '4. Luyện tập', '5. Ôn tập Leitner'];

  return (
    <div className="w-full flex flex-col gap-6 pb-10 anim-fade-up">
      <section className="et-surface rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEn ? 'About EasyStudys' : 'Giới thiệu EasyStudys'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {isEn
              ? `EasyStudys is an online learning platform covering Mathematics (Grades 1–12), Informatics (Grades 3–12), and International Informatics (IC3 Spark & GS6) with ${totalLessons} interactive lessons.`
              : `EasyStudys là nền tảng học trực tuyến gồm ${totalLessons} bài học tương tác cho 3 môn: Toán học (Lớp 1–12), Tin học (Lớp 3–12) và Tin học Quốc tế IC3 (Spark & GS6).`}
          </p>
        </div>
        <Button variant="primary" size="md" onClick={onBackToCurriculum} className="shrink-0">
          <PixelMapIcon size={14} />
          <span>{isEn ? 'Go to Lessons' : 'Vào học ngay'}</span>
          <ArrowRight size={14} />
        </Button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {subjects.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.name} className="et-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl et-well flex items-center justify-center shrink-0 text-[var(--accent)]">
                  <Icon size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">{s.name}</h2>
                  <div className="text-xs font-mono text-[var(--text-muted)]">{s.meta}</div>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                {s.groups.map((g) => (
                  <div key={g.label} className="text-xs space-y-0.5">
                    <div className="font-semibold text-[var(--text-primary)]">{g.label}</div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">{g.text}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="et-well rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isEn ? 'Lesson Structure' : 'Cấu trúc mỗi bài học'}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {lessonSteps.map((step) => (
              <span
                key={step}
                className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
              >
                {step}
              </span>
            ))}
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)] shrink-0">
          © {new Date().getFullYear()} EasyStudys · <span className="font-semibold text-[var(--text-secondary)]">hoaifong</span> ·{' '}
          <a href="mailto:hoaifongg@gmail.com" className="underline hover:text-[var(--text-primary)]">
            hoaifongg@gmail.com
          </a>
        </p>
      </section>
    </div>
  );
};

export default AboutPage;
