import React from 'react';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { PixelLogo } from './PixelLogo';
import { PixelButton } from './PixelButton';
import { PixelMascot } from './PixelMascot';
import {
  PixelElementaryIcon,
  PixelMiddleSchoolIcon,
  PixelHighSchoolIcon,
  PixelMapIcon
} from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import {
  BookOpen,
  Gamepad2,
  RotateCcw,
  Smile,
  Globe2,
  ShieldCheck,
  Users,
  ArrowRight,
  School,
  CheckCircle2,
  Award
} from 'lucide-react';

interface AboutPageProps {
  onBackToCurriculum: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onBackToCurriculum }) => {
  const { t } = useI18n();
  const { effectiveTheme } = useTheme();
  const isLight = effectiveTheme === 'light';

  const pillars = [
    {
      icon: BookOpen,
      title: t('about_pillar_1_title'),
      desc: t('about_pillar_1_desc'),
      stat: '137 ' + t('lessons_suffix'),
    },
    {
      icon: Gamepad2,
      title: t('about_pillar_2_title'),
      desc: t('about_pillar_2_desc'),
      stat: '8 Game Types',
    },
    {
      icon: RotateCcw,
      title: t('about_pillar_3_title'),
      desc: t('about_pillar_3_desc'),
      stat: '5 Hộp Leitner',
    },
    {
      icon: Smile,
      title: t('about_pillar_4_title'),
      desc: t('about_pillar_4_desc'),
      stat: '4 Pixel Mascots',
    },
    {
      icon: Globe2,
      title: t('about_pillar_5_title'),
      desc: t('about_pillar_5_desc'),
      stat: 'VI · EN & Themes',
    },
    {
      icon: ShieldCheck,
      title: t('about_pillar_6_title'),
      desc: t('about_pillar_6_desc'),
      stat: '100% Offline',
    },
  ];

  const worlds = [
    {
      badge: 'Lớp 3 – 5',
      name: t('about_world_elem_title'),
      sub: t('about_world_elem_sub'),
      desc: t('about_world_elem_desc'),
      icon: <PixelElementaryIcon size={26} />,
    },
    {
      badge: 'Lớp 6 – 9',
      name: t('about_world_mid_title'),
      sub: t('about_world_mid_sub'),
      desc: t('about_world_mid_desc'),
      icon: <PixelMiddleSchoolIcon size={26} />,
    },
    {
      badge: 'Lớp 10 – 12',
      name: t('about_world_high_title'),
      sub: t('about_world_high_sub'),
      desc: t('about_world_high_desc'),
      icon: <PixelHighSchoolIcon size={26} />,
    },
  ];

  const stakeholders = [
    {
      title: t('about_target_student_title'),
      desc: t('about_target_student_desc'),
      mascot: 'tinbot' as const,
      role: 'Người học chủ động',
    },
    {
      title: t('about_target_teacher_title'),
      desc: t('about_target_teacher_desc'),
      mascot: 'owl' as const,
      role: 'Thầy Cô trợ giảng',
    },
    {
      title: t('about_target_parent_title'),
      desc: t('about_target_parent_desc'),
      mascot: 'fox' as const,
      role: 'Phụ huynh đồng hành',
    },
  ];

  return (
    <div className="w-full flex flex-col gap-8 pb-12">
      {/* 1. HERO SECTION */}
      <section className={`border rounded p-6 sm:p-8 lg:p-10 transition-colors relative overflow-hidden ${
        isLight
          ? 'bg-white border-[#e2e8f0] text-[#171717]'
          : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#ededed]'
      }`}>
        <div className="absolute inset-0 scanlines opacity-15 pointer-events-none" />
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-10">
          <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left gap-4">
            {/* Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium rounded border border-[#e2e8f0] dark:border-[rgba(255,255,255,0.08)] bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]">
              <Award size={14} className="text-[#d97706]" />
              <span>{t('about_hero_tag')}</span>
            </div>

            {/* Tiêu đề & Slogan */}
            <h1 className={`text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-tight ${
              isLight ? 'text-[#171717]' : 'text-[#ededed]'
            }`}>
              {t('about_hero_title')}
            </h1>

            <p className={`text-sm sm:text-base max-w-2xl leading-relaxed ${
              isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'
            }`}>
              {t('about_hero_subtitle')}
            </p>

            {/* Thông số nhanh */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
              <span className={`px-2.5 py-1 text-xs rounded border font-mono ${
                isLight ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
              }`}>
                137 bài học
              </span>
              <span className={`px-2.5 py-1 text-xs rounded border font-mono ${
                isLight ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
              }`}>
                Phủ 3 bộ SGK: KNTT · Cánh Diều · CTST
              </span>
              <span className={`px-2.5 py-1 text-xs rounded border font-mono ${
                isLight ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
              }`}>
                Hoạt động ngoại tuyến
              </span>
            </div>

            {/* Nút Call To Action */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <PixelButton
                variant="primary"
                size="md"
                onClick={() => {
                  sound.playClick();
                  onBackToCurriculum();
                }}
              >
                <span className="flex items-center gap-2">
                  <PixelMapIcon size={14} />
                  <span>{t('about_btn_explore')}</span>
                  <ArrowRight size={14} />
                </span>
              </PixelButton>

              <button
                onClick={() => {
                  sound.playClick();
                  onBackToCurriculum();
                }}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border rounded cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-white hover:bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                    : 'bg-[#141415] hover:bg-[#232325] border-[rgba(255,255,255,0.08)] text-[#ededed]'
                }`}
              >
                <span>{t('nav_back_to_curriculum')}</span>
              </button>
            </div>
          </div>

          {/* Logo & Mascot Showcase */}
          <div className="flex flex-col items-center gap-3 shrink-0">
            <div className={`p-6 border rounded flex flex-col items-center gap-4 ${
              isLight ? 'bg-[#f4f4f5] border-[#e2e8f0]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
            }`}>
              <PixelLogo size="lg" />
              <div className="flex items-center justify-center gap-3 pt-2">
                <PixelMascot mascotId="tinbot" size={36} animated={true} />
                <PixelMascot mascotId="cat" size={36} animated={true} />
                <PixelMascot mascotId="owl" size={36} animated={true} />
                <PixelMascot mascotId="fox" size={36} animated={true} />
              </div>
              <div className={`text-[11px] font-mono text-center px-2 py-0.5 rounded border ${
                isLight ? 'bg-white border-[#e2e8f0] text-[#737373]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#85858b]'
              }`}>
                EasyTin v1.0.0
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SÁU TRỤ CỘT ĐỘT PHÁ */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <h2 className={`text-lg sm:text-xl font-semibold flex items-center justify-center sm:justify-start gap-2 ${
            isLight ? 'text-[#171717]' : 'text-[#ededed]'
          }`}>
            <Award size={18} className="text-[#d97706]" />
            <span>{t('about_pillar_title')}</span>
          </h2>
          <p className={`text-xs ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
            {t('about_pillar_desc')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className={`border rounded p-4 flex flex-col justify-between gap-3 transition-all duration-200 hover-pixel-lift ${
                  isLight
                    ? 'bg-white border-[#e2e8f0] hover:bg-[#f4f4f5]'
                    : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`p-2 border rounded ${isLight ? 'bg-[#f4f4f5] border-[#e2e8f0]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'}`}>
                    <Icon size={18} className={isLight ? 'text-[#171717]' : 'text-[#ededed]'} />
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isLight ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
                  }`}>
                    {p.stat}
                  </span>
                </div>

                <div>
                  <h3 className={`font-semibold text-sm ${isLight ? 'text-[#171717]' : 'text-[#ededed]'}`}>
                    {p.title}
                  </h3>
                  <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
                    {p.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. BA THẾ GIỚI HỌC TẬP */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <h2 className={`text-lg sm:text-xl font-semibold flex items-center justify-center sm:justify-start gap-2 ${
            isLight ? 'text-[#171717]' : 'text-[#ededed]'
          }`}>
            <School size={18} className="text-[#d97706]" />
            <span>{t('about_worlds_title')}</span>
          </h2>
          <p className={`text-xs ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
            {t('about_worlds_desc')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {worlds.map((w, idx) => (
            <div
              key={idx}
              className={`border rounded flex flex-col justify-between transition-colors ${
                isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
              }`}
            >
              {/* Header card thế giới */}
              <div className={`p-4 border-b ${isLight ? 'border-[#e2e8f0] bg-[#f4f4f5]' : 'border-[rgba(255,255,255,0.08)] bg-[#141415]'}`}>
                <div className="flex items-center justify-between">
                  <span>{w.icon}</span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isLight ? 'bg-white border-[#e2e8f0] text-[#525252]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
                  }`}>
                    {w.badge}
                  </span>
                </div>
                <h3 className={`font-semibold text-sm mt-2 ${isLight ? 'text-[#171717]' : 'text-[#ededed]'}`}>{w.name}</h3>
                <div className={`text-xs mt-0.5 ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>{w.sub}</div>
              </div>

              {/* Nội dung card thế giới */}
              <div className="p-4 flex flex-col justify-between flex-1 gap-4">
                <p className={`text-xs leading-relaxed ${isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'}`}>
                  {w.desc}
                </p>

                <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${
                  isLight ? 'border-[#e2e8f0] text-[#737373]' : 'border-[rgba(255,255,255,0.08)] text-[#85858b]'
                }`}>
                  <span>Chương trình GDPT</span>
                  <span>100% Khả dụng</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ĐỐI TƯỢNG ĐỒNG HÀNH */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <h2 className={`text-lg sm:text-xl font-semibold flex items-center justify-center sm:justify-start gap-2 ${
            isLight ? 'text-[#171717]' : 'text-[#ededed]'
          }`}>
            <Users size={18} className="text-[#d97706]" />
            <span>{t('about_target_title')}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stakeholders.map((s, idx) => (
            <div
              key={idx}
              className={`border rounded p-4 flex flex-col items-center text-center gap-3 transition-colors ${
                isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
              }`}
            >
              <div className={`p-2 border rounded ${isLight ? 'bg-[#f4f4f5] border-[#e2e8f0]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'}`}>
                <PixelMascot mascotId={s.mascot} size={40} animated={false} />
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                isLight ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
              }`}>
                {s.role}
              </span>
              <h3 className={`font-semibold text-sm ${isLight ? 'text-[#171717]' : 'text-[#ededed]'}`}>
                {s.title}
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CAM KẾT SƯ PHẠM */}
      <section className={`border rounded p-6 text-center flex flex-col items-center gap-3 transition-colors ${
        isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
      }`}>
        <div className="flex items-center justify-center gap-2 text-sm font-semibold">
          <CheckCircle2 size={16} className="text-[#16a34a]" />
          <span className={isLight ? 'text-[#171717]' : 'text-[#ededed]'}>
            {t('about_footer_quote')}
          </span>
        </div>
        <p className={`text-xs max-w-xl leading-relaxed ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
          Bản quyền nội dung sư phạm thuộc Bộ Giáo dục và Đào tạo Việt Nam. EasyTin cam kết phi lợi nhuận cho mục đích học tập cá nhân và giảng dạy trong nhà trường.
        </p>

        <PixelButton
          variant="primary"
          size="md"
          onClick={() => {
            sound.playClick();
            onBackToCurriculum();
          }}
        >
          <span className="flex items-center gap-2">
            <PixelMapIcon size={14} />
            <span>{t('about_btn_explore')}</span>
            <ArrowRight size={14} />
          </span>
        </PixelButton>
      </section>
    </div>
  );
};

export default AboutPage;
