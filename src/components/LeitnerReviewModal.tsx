import React, { useState } from 'react';
import { CurriculumNode, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { LeitnerManager } from '../../packages/domain/mastery';
import { Button, ModalShell } from './ui';
import { MathText } from './MathText';
import { BookOpen, ArrowRight } from 'lucide-react';

interface LeitnerReviewModalProps {
  nodes: CurriculumNode[];
  selectedSubject: SubjectId;
  mastery: Record<string, NodeMasteryRecord>;
  onClose: () => void;
  onStartReviewNode: (node: CurriculumNode) => void;
}

export const LeitnerReviewModal: React.FC<LeitnerReviewModalProps> = ({
  nodes,
  selectedSubject,
  mastery,
  onClose,
  onStartReviewNode,
}) => {
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const scopedNodes = scope === 'all' ? nodes : nodes.filter((n) => (n.subject || 'informatics') === selectedSubject);

  const now = Date.now();
  const boxCounts: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

  scopedNodes.forEach((n) => {
    const rec = mastery[n.id];
    if (rec?.isCompleted) boxCounts[rec.box]++;
  });

  const dueNodes = scopedNodes.filter((n) => mastery[n.id] && LeitnerManager.isDueForReview(mastery[n.id], now));

  const boxes = [
    { box: 1 as const, interval: '1 ngày', tone: 'text-rose-500' },
    { box: 2 as const, interval: '3 ngày', tone: 'text-amber-500' },
    { box: 3 as const, interval: '7 ngày', tone: 'text-sky-500' },
    { box: 4 as const, interval: '21 ngày (Thuần thục)', tone: 'text-emerald-500' },
  ];

  return (
    <ModalShell
      title="Hộp ôn tập thông minh (Leitner 4 hộp)"
      subtitle="Phương pháp lặp lại ngắt quãng giúp ghi nhớ kiến thức bền vững đa môn"
      icon={<BookOpen size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="p-5 overflow-y-auto flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex p-1 rounded-lg et-well gap-1">
            {([
              { id: 'current' as const, label: selectedSubject === 'math' ? 'Chỉ Toán học' : 'Chỉ Tin học' },
              { id: 'all' as const, label: 'Tất cả môn học' },
            ]).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                  scope === opt.id ? 'bg-[var(--bg-surface)] font-semibold shadow-sm text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono">{scopedNodes.length} bài trong phạm vi</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {boxes.map((b) => (
            <div key={b.box} className="et-well rounded-xl p-3.5 text-center">
              <div className="text-xs font-semibold">Hộp {b.box}</div>
              <div className={`font-mono text-2xl font-bold my-1 ${b.tone}`}>{boxCounts[b.box]}</div>
              <div className="text-[11px] text-[var(--text-muted)]">Chu kỳ: {b.interval}</div>
            </div>
          ))}
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
            Bài học cần ôn tập hôm nay ({dueNodes.length})
          </h3>
          <div className="flex flex-col gap-2.5">
            {dueNodes.map((node) => {
              const isMath = (node.subject || 'informatics') === 'math' || node.id.startsWith('M');
              return (
                <div key={node.id} className="et-well rounded-xl p-3.5 flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${isMath ? 'bg-indigo-500/15 text-indigo-400' : 'bg-emerald-500/15 text-emerald-500'}`}>
                        {isMath ? 'Toán' : 'Tin'}
                      </span>
                      <div className="font-semibold text-xs sm:text-sm truncate"><MathText text={node.title} /></div>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">Lớp {node.grade} · {node.standard_domain}</div>
                  </div>
                  <Button variant="primary" size="sm" onClick={() => onStartReviewNode(node)}>
                    <span>Ôn ngay</span>
                    <ArrowRight size={13} />
                  </Button>
                </div>
              );
            })}
            {dueNodes.length === 0 && (
              <div className="et-well rounded-xl text-center py-8 text-xs text-[var(--text-muted)]">
                Bạn đã hoàn thành mọi lượt ôn tập đến hạn cho hôm nay.
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
