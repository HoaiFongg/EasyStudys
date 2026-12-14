import React from 'react';
import { useI18n } from '../i18nContext';
import { Button } from './ui';
import { PixelLogo } from './PixelLogo';
import { PixelMascot } from './PixelMascot';
import { PixelElementaryIcon, PixelMiddleSchoolIcon, PixelHighSchoolIcon, PixelMapIcon } from './PixelIcons';
import { BookOpen, Laptop, RotateCcw, Smile, Globe2, ShieldCheck, Users, ArrowRight, School, CheckCircle2, Award } from 'lucide-react';

export const AboutPage: React.FC<{ onBackToCurriculum: () => void }> = ({ onBackToCurriculum }) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';

  const pillars = [
    { icon: BookOpen, title: t('about_pillar_1_title'), desc: t('about_pillar_1_desc'), stat: `281 ${t('lessons_suffix')}` },
    { icon: Laptop, title: t('about_pillar_2_title'), desc: t('about_pillar_2_desc'), stat: isEn ? '10 Exercise Types' : '10 Dạng bài tập' },
    { icon: RotateCcw, title: t('about_pillar_3_title'), desc: t('about_pillar_3_desc'), stat: isEn ? '4 Leitner Boxes' : '4 Hộp Leitner' },
    { icon: Smile, title: t('about_pillar_4_title'), desc: t('about_pillar_4_desc'), stat: isEn ? '6 Companions' : '6 Linh vật' },
    { icon: Globe2, title: t('about_pillar_5_title'), desc: t('about_pillar_5_desc'), stat: 'VI · EN & Themes' },
    { icon: ShieldCheck, title: t('about_pillar_6_title'), desc: t('about_pillar_6_desc'), stat: '100% Offline' },
  ];

  const worlds = [
    { badge: isEn ? 'Grades 1–5' : 'Lớp 1 – 5', name: t('about_world_elem_title'), sub: t('about_world_elem_sub'), desc: t('about_world_elem_desc'), icon: <PixelElementaryIcon size={26} /> },
    { badge: isEn ? 'Grades 6–9' : 'Lớp 6 – 9', name: t('about_world_mid_title'), sub: t('about_world_mid_sub'), desc: t('about_world_mid_desc'), icon: <PixelMiddleSchoolIcon size={26} /> },
    { badge: isEn ? 'Grades 10–12' : 'Lớp 10 – 12', name: t('about_world_high_title'), sub: t('about_world_high_sub'), desc: t('about_world_high_desc'), icon: <PixelHighSchoolIcon size={26} /> },
  ];

  const stakeholders = [
    { title: t('about_target_student_title'), desc: t('about_target_student_desc'), mascot: 'tin_bot', role: isEn ? 'Active Learner' : 'Người học chủ động' },
    { title: t('about_target_teacher_title'), desc: t('about_target_teacher_desc'), mascot: 'owl_scholar', role: isEn ? 'Educator Guide' : 'Thầy Cô trợ giảng' },
    { title: t('about_target_parent_title'), desc: t('about_target_parent_desc'), mascot: 'fox_clever', role: isEn ? 'Family Partner' : 'Phụ huynh đồng hành' },
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col gap-8 pb-10 anim-fade-up">
      <section className="et-surface rounded-2xl p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute -top-28 -right-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left gap-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium rounded-full et-well text-[var(--text-secondary)]">
              <Award size={14} className="text-amber-500" />
              <span>{t('about_hero_tag')}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">{t('about_hero_title')}</h1>
            <p className="text-sm sm:text-base max-w-2xl leading-relaxed text-[var(--text-secondary)]">{t('about_hero_subtitle')}</p>
            <div className="flex flex-wrap justify-center lg:justify-start gap-2">
              {(isEn
                ? ['Math (Grades 1–12 · 144 lessons)', 'Informatics (Grades 3–12 · 137 lessons)', '3 Textbook Series: KNTT · Kite · CTST', 'Coming Next: Physics · Chem · English']
                : ['Toán (Lớp 1–12 · 144 bài)', 'Tin học (Lớp 3–12 · 137 bài)', '3 bộ SGK: KNTT · Cánh Diều · CTST', 'Sắp mở rộng: Lý · Hóa · Anh']
              ).map((tag) => (
                <span key={tag} className="px-2.5 py-1 text-xs rounded-lg et-well font-mono text-[var(--text-secondary)]">{tag}</span>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button variant="primary" size="md" onClick={onBackToCurriculum}>
                <PixelMapIcon size={14} /> <span>{t('about_btn_explore')}</span> <ArrowRight size={14} />
              </Button>
            </div>
          </div>

          <div className="et-well p-6 rounded-2xl flex flex-col items-center gap-4 shrink-0">
            <PixelLogo size="lg" />
            <div className="flex items-center gap-3 pt-1">
              {['tin_bot', 'cat_explorer', 'owl_scholar', 'fox_clever'].map((id) => (
                <PixelMascot key={id} mascotId={id} size={36} animated={true} />
              ))}
            </div>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
              EasyStudys Enterprise EdTech
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            <Award size={18} className="text-amber-500" /> <span>{t('about_pillar_title')}</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">{t('about_pillar_desc')}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="et-surface rounded-xl p-5 et-card-hover flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-lg et-well text-emerald-500"><Icon size={18} /></div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md et-well text-[var(--text-muted)]">{p.stat}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{p.title}</h3>
                  <p className="text-xs mt-1 leading-relaxed text-[var(--text-secondary)]">{p.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            <School size={18} className="text-emerald-500" /> <span>{t('about_worlds_title')}</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">{t('about_worlds_desc')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {worlds.map((w) => (
            <div key={w.name} className="et-surface rounded-xl overflow-hidden flex flex-col justify-between">
              <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                <div className="flex items-center justify-between">
                  {w.icon}
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)]">{w.badge}</span>
                </div>
                <h3 className="font-semibold text-sm mt-2.5">{w.name}</h3>
                <div className="text-xs text-[var(--text-muted)]">{w.sub}</div>
              </div>
              <p className="p-4 text-xs leading-relaxed text-[var(--text-secondary)]">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
          <Users size={18} className="text-sky-500" /> <span>{t('about_target_title')}</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stakeholders.map((s) => (
            <div key={s.title} className="et-surface rounded-xl p-5 flex flex-col items-center text-center gap-3">
              <div className="p-2.5 rounded-xl et-well"><PixelMascot mascotId={s.mascot} size={40} animated={false} /></div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md et-well text-[var(--text-muted)]">{s.role}</span>
              <h3 className="font-semibold text-sm">{s.title}</h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="et-surface rounded-2xl p-6 text-center flex flex-col items-center gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 size={16} className="text-emerald-500" />
          <span>{t('about_footer_quote')}</span>
        </div>
        <Button variant="primary" size="md" onClick={onBackToCurriculum}>
          <PixelMapIcon size={14} /> <span>{t('about_btn_explore')}</span> <ArrowRight size={14} />
        </Button>
        <p className="text-xs text-[var(--text-muted)] pt-1">
          © {new Date().getFullYear()} EasyStudys · Tạo bởi <span className="font-semibold text-[var(--text-secondary)]">hoaifong</span> ·{' '}
          <a href="mailto:hoaifongg@gmail.com" className="underline hover:text-[var(--text-primary)]">
            hoaifongg@gmail.com
          </a>
        </p>
      </section>
    </div>
  );
};

export default AboutPage;
