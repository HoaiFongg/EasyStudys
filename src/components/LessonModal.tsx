import React, { useState } from 'react';
import { CurriculumNode } from '../../packages/domain/types';
import { PixelButton } from './PixelButton';
import { sound } from '../../packages/game-core/audio';
import { useTheme } from '../ThemeContext';
import {
  X,
  CheckCircle2,
  BookOpen,
  Laptop,
  Trophy,
  ArrowRight,
  ArrowLeft,
  Target,
  Sparkles,
  Lightbulb,
  Bookmark,
  CheckSquare,
  Square,
  HelpCircle,
  LucideIcon
} from 'lucide-react';

// Import các game components
import { SortDragGame } from '../games/SortDragGame';
import { BlockMazeGame } from '../games/BlockMazeGame';
import { LogicPuzzleGame } from '../games/LogicPuzzleGame';
import { TypeRunGame } from '../games/TypeRunGame';
import { MatchMemoryGame } from '../games/MatchMemoryGame';
import { BranchStoryGame } from '../games/BranchStoryGame';
import { BugHuntGame } from '../games/BugHuntGame';
import { BossQuizGame } from '../games/BossQuizGame';

interface LessonModalProps {
  node: CurriculumNode;
  onClose: () => void;
  onFinishLesson: (score: number) => void;
}

type Step = 'hook' | 'theory' | 'game' | 'practice' | 'recap';

interface StepInfo {
  id: Step;
  index: number;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  description: string;
}

const getTemplateLabel = (template: string): string => {
  switch (template) {
    case 'sort-drag':
      return 'Kéo thả phân loại';
    case 'block-maze':
      return 'Thuật toán mê cung';
    case 'logic-puzzle':
      return 'Câu đố tư duy số';
    case 'type-run':
      return 'Luyện gõ bàn phím';
    case 'match-memory':
      return 'Ghép đôi kiến thức';
    case 'branch-story':
      return 'Xử lý tình huống';
    case 'bug-hunt':
      return 'Tìm & sửa lỗi';
    case 'boss-quiz':
      return 'Trắc nghiệm củng cố';
    default:
      return 'Bài tập tương tác';
  }
};

const STEPS: StepInfo[] = [
  {
    id: 'hook',
    index: 1,
    label: 'Khởi động & Mục tiêu',
    shortLabel: '1. Khởi động',
    icon: Target,
    description: 'Xác định mục tiêu & quan sát tình huống thực tế',
  },
  {
    id: 'theory',
    index: 2,
    label: 'Khám phá Kiến thức',
    shortLabel: '2. Lí thuyết',
    icon: BookOpen,
    description: 'Nắm vững khái niệm cốt lõi, ví dụ & mẹo ghi nhớ',
  },
  {
    id: 'game',
    index: 3,
    label: 'Bài tập Tương tác',
    shortLabel: '3. Bài tập',
    icon: CheckCircle2,
    description: 'Vận dụng kiến thức vào bài tập số hóa trực quan',
  },
  {
    id: 'practice',
    index: 4,
    label: 'Thực hành & Kiểm tra',
    shortLabel: '4. Thực hành',
    icon: Laptop,
    description: 'Thao tác máy tính & câu hỏi chẩn đoán có giải thích',
  },
  {
    id: 'recap',
    index: 5,
    label: 'Ghi nhớ & Tích lũy',
    shortLabel: '5. Ghi nhớ',
    icon: Trophy,
    description: 'Tổng kết kiến thức, ghi nhận thành tích & ôn tập',
  },
];

export const LessonModal: React.FC<LessonModalProps> = ({ node, onClose, onFinishLesson }) => {
  const { effectiveTheme } = useTheme();
  const isLight = effectiveTheme === 'light';

  const [step, setStep] = useState<Step>('hook');
  const [gameScore, setGameScore] = useState<number>(0);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [hookAnswered, setHookAnswered] = useState<boolean>(false);

  const lesson = node.lesson_data;
  const theory = lesson.theory;
  const practice = lesson.practice;

  // Xử lý chuyển chặng học tập
  const currentStepIndex = STEPS.findIndex((s) => s.id === step);

  const goToNextStep = () => {
    sound.playClick();
    if (currentStepIndex < STEPS.length - 1) {
      setStep(STEPS[currentStepIndex + 1].id);
    }
  };

  const goToPrevStep = () => {
    sound.playClick();
    if (currentStepIndex > 0) {
      setStep(STEPS[currentStepIndex - 1].id);
    }
  };

  const handleGameComplete = (score: number) => {
    setGameScore(score);
  };

  const handleToggleLabStep = (stepIdx: number) => {
    sound.playClick();
    setCompletedSteps((prev) => ({
      ...prev,
      [stepIdx]: !prev[stepIdx],
    }));
  };

  const handleSelectQuizOption = (qIdx: number, optIdx: number) => {
    if (quizSubmitted) return;
    sound.playClick();
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleCheckQuiz = () => {
    let correct = 0;
    lesson.quiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answer) correct++;
    });
    const s = lesson.quiz.length > 0 ? correct / lesson.quiz.length : 1;
    setQuizScore(s);
    setQuizSubmitted(true);

    if (s >= 0.8) {
      sound.playCorrect();
    } else {
      sound.playMistake();
    }
  };

  const handleFinishAll = () => {
    sound.playVictory();
    // Tổng hợp điểm: Game 50% + Trắc nghiệm & Thực hành 50%
    const finalScore = (gameScore + (quizSubmitted ? quizScore : 1)) / 2;
    onFinishLesson(Math.max(0.8, finalScore));
  };

  // Tính tỷ lệ hoàn thành checklist thực hành
  const labStepsCount = practice?.mission?.steps?.length || 0;
  const labDoneCount = Object.values(completedSteps).filter(Boolean).length;
  const labPercent = labStepsCount > 0 ? Math.round((labDoneCount / labStepsCount) * 100) : 100;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div
        className={`w-full max-w-5xl xl:max-w-6xl max-h-[94vh] flex flex-col border rounded shadow-2xl overflow-hidden anim-pixel-pop-in transition-colors ${
          isLight
            ? 'bg-[#ffffff] border-[#cbd5e1] text-[#0f172a]'
            : 'bg-[#181425] border-[#3a4466] text-[#e2e8f0]'
        }`}
      >
        {/* ========================================================
            1. MODAL TOP HEADER: TIÊU ĐỀ BÀI HỌC & ĐIỀU HƯỚNG
            ======================================================== */}
        <div
          className={`flex items-center justify-between px-4 sm:px-6 py-3 border-b transition-colors shrink-0 ${
            isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <div className="flex flex-col truncate">
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded border ${
                  isLight ? 'bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]' : 'bg-[#141415] text-[#94a3b8] border-[#3a4466]'
                }`}>
                  Lớp {node.grade} · {node.id}
                </span>
                <span className={`text-xs font-semibold truncate ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                  {node.title}
                </span>
              </div>
              <span className={`text-[11px] mt-0.5 truncate ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                {node.standard_domain} · Thời lượng dự kiến: ~{node.estimated_minutes} phút
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className={`p-1.5 rounded border transition-colors cursor-pointer ${
              isLight
                ? 'bg-white hover:bg-[#f1f5f9] border-[#e2e8f0] text-[#64748b] hover:text-[#0f172a]'
                : 'bg-[#181425] hover:bg-[#262b44] border-[#3a4466] text-[#8b9bb4] hover:text-white'
            }`}
            title="Đóng bài học"
          >
            <X size={18} />
          </button>
        </div>

        {/* ========================================================
            2. THANH LỘ TRÌNH 5 CHẶNG HỌC TẬP (INTERACTIVE STEPPER)
            ======================================================== */}
        <div
          className={`px-3 sm:px-6 py-2 border-b flex items-center justify-between gap-1 overflow-x-auto select-none shrink-0 ${
            isLight ? 'bg-[#f1f5f9] border-[#e2e8f0]' : 'bg-[#141415] border-[#3a4466]'
          }`}
        >
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isPassed = currentStepIndex > idx;

            return (
              <button
                key={s.id}
                onClick={() => {
                  sound.playClick();
                  setStep(s.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? isLight
                      ? 'bg-white text-emerald-700 shadow-sm border border-emerald-300 font-semibold'
                      : 'bg-[#262b44] text-[#fee761] border border-[#fee761]/60 font-semibold shadow-pixel-sm'
                    : isPassed
                    ? isLight
                      ? 'text-emerald-600 hover:bg-white/60'
                      : 'text-[#38b764] hover:bg-[#1e2238]'
                    : isLight
                    ? 'text-[#64748b] hover:bg-white/40'
                    : 'text-[#8b9bb4] hover:bg-[#1e2238]'
                }`}
                title={s.description}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                    isActive
                      ? isLight
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#fee761] text-[#181425]'
                      : isPassed
                      ? isLight
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-[#38b764]/20 text-[#38b764]'
                      : isLight
                      ? 'bg-[#e2e8f0] text-[#64748b]'
                      : 'bg-[#262b44] text-[#8b9bb4]'
                  }`}
                >
                  {isPassed ? '✓' : s.index}
                </span>
                <Icon size={14} className="shrink-0" />
                <span className="hidden md:inline">{s.label}</span>
                <span className="md:hidden">{s.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* ========================================================
            3. KHÔNG GIAN NỘI DUNG TỪNG CHẶNG (CONTENT VIEW)
            ======================================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* ----------------------------------------------------
              CHẶNG 1: KHỞI ĐỘNG & MỤC TIÊU BÀI HỌC (HOOK)
              ---------------------------------------------------- */}
          {step === 'hook' && (
            <div className="max-w-3xl mx-auto flex flex-col gap-6 py-2">
              {/* Thẻ 1: Mục tiêu bài học (Học xong em làm được gì?) */}
              <div
                className={`p-5 rounded border transition-colors ${
                  isLight
                    ? 'bg-white border-[#e2e8f0] shadow-sm'
                    : 'bg-[#1e2238] border-[#3a4466]'
                }`}
              >
                <div className="flex items-center gap-2 mb-3">
                  <div className={`p-1.5 rounded ${isLight ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-950/50 text-emerald-400'}`}>
                    <Target size={18} />
                  </div>
                  <div>
                    <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                      Mục tiêu cần đạt trong bài học này
                    </h3>
                    <p className={`text-[11px] ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                      Học sinh đối chiếu kiến thức để tự tin nắm chắc bài
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
                  {node.learning_goals && node.learning_goals.length > 0 ? (
                    node.learning_goals.map((goal, gIdx) => (
                      <div
                        key={gIdx}
                        className={`flex items-start gap-2.5 p-3 rounded border text-xs leading-relaxed ${
                          isLight
                            ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#334155]'
                            : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#cbd5e1]'
                        }`}
                      >
                        <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                        <span>{goal}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-[#94a3b8] col-span-2">
                      Nắm vững các khái niệm và kỹ năng cốt lõi của chủ đề {node.standard_domain}.
                    </div>
                  )}
                </div>
              </div>

              {/* Thẻ 2: Tình huống thực tế gợi mở (Hook) */}
              <div
                className={`p-5 rounded border transition-colors relative overflow-hidden ${
                  isLight
                    ? 'bg-white border-amber-200/80 shadow-sm'
                    : 'bg-[#1e2238] border-amber-500/30'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded ${isLight ? 'bg-amber-50 text-amber-600' : 'bg-amber-950/40 text-amber-400'}`}>
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                      Tình huống khởi động tư duy
                    </h3>
                    <p className={`text-[11px] ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                      Hãy cùng suy nghĩ trước khi bước vào tìm hiểu kiến thức mới
                    </p>
                  </div>
                </div>

                <div
                  className={`p-4 rounded border my-3 text-sm leading-relaxed ${
                    isLight
                      ? 'bg-amber-50/60 border-amber-200 text-[#78350f]'
                      : 'bg-[#141415] border-amber-500/20 text-amber-200/90'
                  }`}
                >
                  <p className="font-medium">{lesson.hook}</p>
                </div>

                {/* Tương tác nhanh: Em đã sẵn sàng chưa? */}
                <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                  <div className={`text-xs ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                    {hookAnswered
                      ? 'Tuyệt vời! Hãy bắt đầu khám phá từng phần kiến thức ngay bên dưới.'
                      : 'Hãy hình dung câu trả lời của em trong đầu, sau đó bước tiếp vào lí thuyết!'}
                  </div>
                  {!hookAnswered && (
                    <button
                      onClick={() => {
                        sound.playClick();
                        setHookAnswered(true);
                      }}
                      className={`text-xs px-3 py-1.5 rounded border font-medium transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900'
                          : 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      Em đã sẵn sàng suy nghĩ
                    </button>
                  )}
                </div>
              </div>

              {/* Thẻ 3: Đối chiếu với 3 bộ Sách Giáo Khoa */}
              {node.textbook_mapping && (
                <div
                  className={`p-4 rounded border transition-colors ${
                    isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#141415] border-[#3a4466]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Bookmark size={14} className={isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'} />
                    <span className={`text-xs font-semibold ${isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}`}>
                      Bài học tương ứng trong 3 bộ sách giáo khoa:
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className={`p-2.5 rounded border text-xs ${
                      isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
                    }`}>
                      <span className="font-mono font-medium text-emerald-600">[KNTT]</span>{' '}
                      <span className={isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}>
                        {node.textbook_mapping.kntt || 'Bài tương thích'}
                      </span>
                    </div>

                    <div className={`p-2.5 rounded border text-xs ${
                      isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
                    }`}>
                      <span className="font-mono font-medium text-amber-600">[Cánh Diều]</span>{' '}
                      <span className={isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}>
                        {node.textbook_mapping.canhdieu || 'Bài tương thích'}
                      </span>
                    </div>

                    <div className={`p-2.5 rounded border text-xs ${
                      isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
                    }`}>
                      <span className="font-mono font-medium text-sky-600">[CTST]</span>{' '}
                      <span className={isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}>
                        {node.textbook_mapping.ctst || 'Bài tương thích'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ----------------------------------------------------
              CHẶNG 2: KHÁM PHÁ KIẾN THỨC CỐT LÕI (THEORY)
              ---------------------------------------------------- */}
          {step === 'theory' && (
            <div className="max-w-4xl mx-auto flex flex-col gap-6 py-2">
              {/* 1. Tổng quan lí thuyết */}
              <div
                className={`p-5 rounded border transition-colors ${
                  isLight
                    ? 'bg-white border-[#e2e8f0] shadow-sm'
                    : 'bg-[#1e2238] border-[#3a4466]'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen size={18} className="text-emerald-500" />
                  <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                    Tổng quan kiến thức cốt lõi
                  </h3>
                </div>
                <p className={`text-sm leading-relaxed ${isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}`}>
                  {theory?.overview || lesson.concept.summary}
                </p>
              </div>

              {/* 2. Từng phân đoạn bài học (Sections) */}
              {theory?.sections && theory.sections.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {theory.sections.map((sec, idx) => (
                    <div
                      key={idx}
                      className={`p-5 rounded border transition-colors ${
                        isLight
                          ? 'bg-white border-[#e2e8f0] shadow-sm'
                          : 'bg-[#1e2238] border-[#3a4466]'
                      }`}
                    >
                      {/* Tiêu đề mục */}
                      <h4 className={`text-sm font-semibold mb-2.5 flex items-center gap-2 ${
                        isLight ? 'text-emerald-700' : 'text-emerald-400'
                      }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {sec.title}
                      </h4>

                      {/* Nội dung mục */}
                      <div className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                        isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'
                      }`}>
                        {sec.content}
                      </div>

                      {/* Ví dụ thực tế đời sống */}
                      {sec.example && (
                        <div
                          className={`mt-3.5 p-3.5 rounded border text-xs sm:text-sm leading-relaxed ${
                            isLight
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                              : 'bg-emerald-950/30 border-emerald-500/20 text-emerald-200/90'
                          }`}
                        >
                          <div className="font-semibold flex items-center gap-1.5 mb-1 text-emerald-700 dark:text-emerald-400">
                            <span>🌱</span> Ví dụ thực tế đời sống:
                          </div>
                          <div>{sec.example}</div>
                        </div>
                      )}

                      {/* Lưu ý & Mẹo tránh sai sót */}
                      {sec.tip && (
                        <div
                          className={`mt-2.5 p-3 rounded border text-xs sm:text-sm leading-relaxed ${
                            isLight
                              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                              : 'bg-amber-950/30 border-amber-500/20 text-amber-200/90'
                          }`}
                        >
                          <div className="font-semibold flex items-center gap-1.5 mb-0.5 text-amber-700 dark:text-amber-400">
                            <Lightbulb size={14} /> Lưu ý quan trọng:
                          </div>
                          <div>{sec.tip}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                /* Fallback với Concept key points */
                <div
                  className={`p-5 rounded border ${
                    isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
                  }`}
                >
                  <h4 className={`text-sm font-semibold mb-3 ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                    {lesson.concept.summary}
                  </h4>
                  <div className="flex flex-col gap-2">
                    {lesson.concept.key_points.map((point, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2.5 p-3 rounded border text-xs leading-relaxed ${
                          isLight
                            ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#334155]'
                            : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#cbd5e1]'
                        }`}
                      >
                        <CheckCircle2 size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Hộp kiến thức ghi nhớ (Key Takeaway) */}
              {theory?.memorize && (
                <div
                  className={`p-4 rounded border text-center transition-colors ${
                    isLight
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-[#2a273f] border-[#fee761]/60 text-white shadow-pixel-sm'
                  }`}
                >
                  <div className="text-[11px] font-mono font-semibold uppercase tracking-wider mb-1 text-amber-700 dark:text-[#fee761]">
                    ⭐ KIẾN THỨC TRỌNG TÂM — EM CẦN GHI NHỚ:
                  </div>
                  <div className="text-sm font-bold">{theory.memorize}</div>
                </div>
              )}
            </div>
          )}

          {/* ----------------------------------------------------
              CHẶNG 3: ĐẤU TRƯỜNG TRÒ CHƠI HỌC TẬP (GAME)
              ---------------------------------------------------- */}
          {step === 'game' && (
            <div className="max-w-4xl mx-auto flex flex-col gap-5 py-2">
              {/* Banner hướng dẫn nhanh bài tập tương tác */}
              <div
                className={`p-4 rounded border flex items-center justify-between gap-4 transition-colors ${
                  isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded ${isLight ? 'bg-emerald-50 text-emerald-700' : 'bg-emerald-950/60 text-emerald-300'}`}>
                    <CheckCircle2 size={20} />
                  </div>
                  <div>
                    <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                      Bài tập tương tác: {getTemplateLabel(node.template)}
                    </h3>
                    <p className={`text-xs ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                      Vận dụng hiểu biết vừa học để hoàn thành bài tập trực quan và kiểm tra mức độ hiểu bài
                    </p>
                  </div>
                </div>

                <div className={`px-3 py-1.5 rounded border text-xs font-mono font-semibold shrink-0 ${
                  isLight
                    ? 'bg-white border-[#e2e8f0] text-emerald-700'
                    : 'bg-[#141415] border-[#3a4466] text-emerald-400'
                }`}>
                  Đạt: {Math.round(gameScore * 100)}%
                </div>
              </div>

              {/* Khuôn Game trực tiếp */}
              <div
                className={`p-4 rounded border overflow-hidden ${
                  isLight ? 'bg-white border-[#e2e8f0] shadow-sm' : 'bg-[#141415] border-[#3a4466]'
                }`}
              >
                {node.template === 'sort-drag' && (
                  <SortDragGame config={lesson.game_config} onComplete={handleGameComplete} />
                )}
                {node.template === 'block-maze' && (
                  <BlockMazeGame config={lesson.game_config} onComplete={handleGameComplete} />
                )}
                {node.template === 'logic-puzzle' && (
                  <LogicPuzzleGame config={lesson.game_config} onComplete={handleGameComplete} />
                )}
                {node.template === 'type-run' && (
                  <TypeRunGame onComplete={handleGameComplete} />
                )}
                {node.template === 'match-memory' && (
                  <MatchMemoryGame onComplete={handleGameComplete} />
                )}
                {node.template === 'branch-story' && (
                  <BranchStoryGame config={lesson.game_config} onComplete={handleGameComplete} />
                )}
                {node.template === 'bug-hunt' && (
                  <BugHuntGame onComplete={handleGameComplete} />
                )}
                {node.template === 'boss-quiz' && (
                  <BossQuizGame config={lesson.game_config} quizList={lesson.quiz} onComplete={handleGameComplete} />
                )}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------
              CHẶNG 4: THỰC HÀNH MÁY TÍNH & TRẮC NGHIỆM CHẨN ĐOÁN (PRACTICE)
              ---------------------------------------------------- */}
          {step === 'practice' && (
            <div className="max-w-4xl mx-auto flex flex-col gap-6 py-2">
              {/* PHÂN KHU 1: THỰC HÀNH PHÒNG MÁY (LAB MISSION) */}
              {practice?.mission && (
                <div
                  className={`p-5 rounded border transition-colors ${
                    isLight ? 'bg-white border-[#e2e8f0] shadow-sm' : 'bg-[#1e2238] border-[#3a4466]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded ${isLight ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-950/40 text-emerald-400'}`}>
                        <Laptop size={18} />
                      </div>
                      <div>
                        <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                          {practice.mission.title}
                        </h3>
                        <p className={`text-[11px] ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                          Hoạt động thực hành rèn luyện thao tác trên máy tính
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${
                        labPercent === 100
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                          : isLight
                          ? 'bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]'
                          : 'bg-[#141415] text-[#94a3b8] border-[#3a4466]'
                      }`}>
                        Đạt: {labPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Mục tiêu nhiệm vụ */}
                  <div
                    className={`p-3 rounded border text-xs sm:text-sm mb-3.5 ${
                      isLight ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' : 'bg-[#141415] border-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    <span className="font-semibold">🎯 Mục tiêu cần đạt:</span> {practice.mission.goal}
                  </div>

                  {/* Các bước thao tác máy tính (Interactive Checklist) */}
                  <div className="mb-2">
                    <span className={`text-xs font-semibold ${isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}`}>
                      Các bước thao tác (nhấp để đánh dấu hoàn thành từng bước):
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {practice.mission.steps.map((st, sIdx) => {
                      const isDone = completedSteps[sIdx];
                      return (
                        <button
                          key={sIdx}
                          onClick={() => handleToggleLabStep(sIdx)}
                          className={`flex items-start gap-3 p-3 rounded border text-left text-xs sm:text-sm transition-all cursor-pointer ${
                            isDone
                              ? isLight
                                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900 shadow-sm'
                                : 'bg-[#193c3e] border-[#38b764] text-[#a7f070]'
                              : isLight
                              ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#334155] hover:bg-white'
                              : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#cbd5e1] hover:border-[#3a4466]'
                          }`}
                        >
                          <span className="mt-0.5 shrink-0">
                            {isDone ? (
                              <CheckSquare size={16} className="text-emerald-500" />
                            ) : (
                              <Square size={16} className={isLight ? 'text-[#94a3b8]' : 'text-[#64748b]'} />
                            )}
                          </span>
                          <span className={`leading-relaxed ${isDone ? 'line-through opacity-80' : ''}`}>{st}</span>
                        </button>
                      );
                    })}
                  </div>

                  {practice.mission.tip && (
                    <div
                      className={`mt-3 p-3 rounded border text-xs leading-relaxed ${
                        isLight ? 'bg-amber-50/70 border-amber-200 text-amber-950' : 'bg-[#141415] border-amber-500/20 text-amber-200/90'
                      }`}
                    >
                      <span className="font-semibold">💡 Mẹo thực hành:</span> {practice.mission.tip}
                    </div>
                  )}

                  {practice.mission.challenge && (
                    <div
                      className={`mt-2 p-3 rounded border text-xs leading-relaxed ${
                        isLight ? 'bg-purple-50/70 border-purple-200 text-purple-950' : 'bg-[#2b203a] border-purple-500/30 text-purple-200'
                      }`}
                    >
                      <span className="font-semibold">🚀 Thử thách mở rộng:</span> {practice.mission.challenge}
                    </div>
                  )}
                </div>
              )}

              {/* PHÂN KHU 2: TRẮC NGHIỆM CHẨN ĐOÁN CỦNG CỐ */}
              <div
                className={`p-5 rounded border transition-colors ${
                  isLight ? 'bg-white border-[#e2e8f0] shadow-sm' : 'bg-[#1e2238] border-[#3a4466]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded ${isLight ? 'bg-sky-50 text-sky-600' : 'bg-sky-950/40 text-sky-400'}`}>
                      <HelpCircle size={18} />
                    </div>
                    <div>
                      <h3 className={`text-sm font-semibold ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                        Trắc nghiệm chẩn đoán & củng cố
                      </h3>
                      <p className={`text-[11px] ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                        Kiểm tra mức độ thấu hiểu và xem giải thích chi tiết cặn kẽ
                      </p>
                    </div>
                  </div>

                  {quizSubmitted && (
                    <span className="px-2.5 py-1 text-xs font-mono font-semibold rounded border bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300">
                      Kết quả: {Math.round(quizScore * 100)}%
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-4">
                  {lesson.quiz.map((q, qIdx) => {
                    const userAns = quizAnswers[qIdx];
                    return (
                      <div
                        key={qIdx}
                        className={`p-4 rounded border transition-colors ${
                          isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
                        }`}
                      >
                        {/* Đề câu hỏi */}
                        <div className="flex items-start gap-2.5 mb-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border shrink-0 mt-0.5 ${
                              isLight
                                ? 'bg-white border-[#e2e8f0] text-emerald-700'
                                : 'bg-[#1e2238] border-[#3a4466] text-[#fee761]'
                            }`}
                          >
                            Câu {qIdx + 1}
                          </span>
                          <span className={`text-xs sm:text-sm font-semibold leading-relaxed ${
                            isLight ? 'text-[#0f172a]' : 'text-white'
                          }`}>
                            {q.question}
                          </span>
                        </div>

                        {/* Các phương án lựa chọn */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = userAns === optIdx;
                            const isCorrect = optIdx === q.answer;

                            let btnStyle = isLight
                              ? 'bg-white border-[#e2e8f0] text-[#334155] hover:border-emerald-300'
                              : 'bg-[#181425] border-[#3a4466] text-[#cbd5e1] hover:border-[#8b9bb4]';

                            if (quizSubmitted) {
                              if (isCorrect) {
                                btnStyle = isLight
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                                  : 'bg-[#193c3e] border-[#38b764] text-[#a7f070] font-semibold';
                              } else if (isSelected) {
                                btnStyle = isLight
                                  ? 'bg-rose-50 border-rose-400 text-rose-900'
                                  : 'bg-[#3e2731] border-[#e43b44] text-[#f6757a]';
                              } else {
                                btnStyle = isLight
                                  ? 'bg-[#f1f5f9] border-[#e2e8f0] text-[#94a3b8] opacity-60'
                                  : 'bg-[#141415] border-[#3a4466] text-[#64748b] opacity-60';
                              }
                            } else if (isSelected) {
                              btnStyle = isLight
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold shadow-sm'
                                : 'bg-[#262b44] border-[#fee761] text-white shadow-pixel-sm';
                            }

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleSelectQuizOption(qIdx, optIdx)}
                                disabled={quizSubmitted}
                                className={`p-3 rounded border text-left text-xs leading-relaxed transition-all cursor-pointer ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {/* Giải thích chi tiết sau khi nộp bài */}
                        {quizSubmitted && (
                          <div
                            className={`mt-3 p-3 rounded border text-xs leading-relaxed ${
                              isLight
                                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                                : 'bg-[#1e2238] border-emerald-500/20 text-[#cbd5e1]'
                            }`}
                          >
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              💡 Giải thích chi tiết:
                            </span>{' '}
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Nút kiểm tra đáp án trắc nghiệm */}
                {!quizSubmitted && (
                  <div className="pt-4 flex justify-end">
                    <PixelButton
                      variant="primary"
                      size="sm"
                      onClick={handleCheckQuiz}
                      disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                    >
                      Kiểm tra đáp án
                    </PixelButton>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------
              CHẶNG 5: TỔNG KẾT & TÍCH LŨY THÀNH TÍCH (RECAP)
              ---------------------------------------------------- */}
          {step === 'recap' && (
            <div className="max-w-2xl mx-auto flex flex-col items-center gap-6 py-4 text-center">
              <div className="text-5xl animate-bounce">🏆</div>
              <div>
                <h3 className={`text-lg sm:text-xl font-bold uppercase tracking-tight ${
                  isLight ? 'text-[#0f172a]' : 'text-[#fee761]'
                }`}>
                  Chúc mừng em đã hoàn thành bài học!
                </h3>
                <p className={`text-xs mt-1 ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                  Kiến thức đã được thu nhận và củng cố toàn diện
                </p>
              </div>

              {/* Tóm tắt bài học */}
              <div
                className={`p-5 rounded border text-xs sm:text-sm leading-relaxed text-left w-full transition-colors ${
                  isLight ? 'bg-white border-[#e2e8f0] text-[#334155] shadow-sm' : 'bg-[#1e2238] border-[#3a4466] text-[#cbd5e1]'
                }`}
              >
                <div className="font-semibold text-emerald-600 dark:text-emerald-400 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> Thông điệp cốt lõi bài học:
                </div>
                {lesson.recap}
              </div>

              {/* Bảng tổng hợp điểm số */}
              <div className="grid grid-cols-2 gap-3 w-full">
                <div
                  className={`p-4 rounded border text-center ${
                    isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#141415] border-[#3a4466]'
                  }`}
                >
                  <div className={`text-[10px] font-mono uppercase ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                    KẾT QUẢ BÀI TẬP TƯƠNG TÁC
                  </div>
                  <div className="font-mono text-xl font-bold text-emerald-500 mt-1">
                    {Math.round(gameScore * 100)}%
                  </div>
                </div>

                <div
                  className={`p-4 rounded border text-center ${
                    isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#141415] border-[#3a4466]'
                  }`}
                >
                  <div className={`text-[10px] font-mono uppercase ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
                    ĐIỂM THỰC HÀNH & TRẮC NGHIỆM
                  </div>
                  <div className="font-mono text-xl font-bold text-sky-500 mt-1">
                    {Math.round((quizSubmitted ? quizScore : 1) * 100)}%
                  </div>
                </div>
              </div>

              {/* Hộp thông tin Leitner Box */}
              <div
                className={`p-4 rounded border text-left text-xs leading-relaxed w-full ${
                  isLight ? 'bg-amber-50/80 border-amber-200 text-amber-950' : 'bg-[#141415] border-amber-500/30 text-amber-200/90'
                }`}
              >
                <span className="font-semibold text-amber-700 dark:text-[#fee761]">
                  ⭐ Hệ thống Hộp ôn tập Leitner:
                </span>{' '}
                Bài học này được xếp vào Hộp ôn tập thông minh để củng cố trí nhớ dài hạn. Em sẽ nhận lời nhắc ôn lại sau 1 ngày, 3 ngày và 7 ngày!
              </div>

              {/* Nút Hoàn tất */}
              <PixelButton variant="primary" size="lg" onClick={handleFinishAll}>
                Nhận thưởng & Cập nhật tiến độ
              </PixelButton>
            </div>
          )}
        </div>

        {/* ========================================================
            4. THANH ĐIỀU HƯỚNG CHÂN TRANG (UNIVERSAL FOOTER)
            ======================================================== */}
        <div
          className={`px-4 sm:px-6 py-3 border-t flex items-center justify-between shrink-0 transition-colors ${
            isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#1e2238] border-[#3a4466]'
          }`}
        >
          {/* Nút Quay lại */}
          <div>
            {currentStepIndex > 0 ? (
              <button
                onClick={goToPrevStep}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-white hover:bg-[#f1f5f9] border-[#e2e8f0] text-[#334155]'
                    : 'bg-[#141415] hover:bg-[#262b44] border-[#3a4466] text-[#cbd5e1]'
                }`}
              >
                <ArrowLeft size={14} />
                <span>Quay lại {STEPS[currentStepIndex - 1].shortLabel}</span>
              </button>
            ) : (
              <span className={`text-[11px] ${isLight ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                Chặng 1 / 5: Khởi đầu bài học
              </span>
            )}
          </div>

          {/* Vị trí chặng hiện tại */}
          <div className={`hidden sm:flex items-center gap-2 text-xs ${isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>
            <span>Chặng {currentStepIndex + 1} / 5:</span>
            <span className="font-semibold">{STEPS[currentStepIndex].label}</span>
          </div>

          {/* Nút Tiếp tục */}
          <div>
            {currentStepIndex < STEPS.length - 1 ? (
              <PixelButton variant="primary" size="sm" onClick={goToNextStep}>
                <span>Sang {STEPS[currentStepIndex + 1].shortLabel}</span>
                <ArrowRight size={13} />
              </PixelButton>
            ) : (
              <PixelButton variant="accent" size="sm" onClick={handleFinishAll}>
                <span>Hoàn thành bài học</span>
                <Trophy size={13} />
              </PixelButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
