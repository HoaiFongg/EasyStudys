import { NodeMasteryRecord } from './types';

// Leitner intervals in days: Box 1 (1 day), Box 2 (3 days), Box 3 (7 days), Box 4 (21 days)
export const LEITNER_INTERVALS_DAYS = { 1: 1, 2: 3, 3: 7, 4: 21 } as const;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export class LeitnerManager {
  static createInitialRecord(nodeId: string): NodeMasteryRecord {
    return {
      nodeId,
      box: 1,
      consecutiveSuccess: 0,
      stars: 0,
      bestScore: 0,
      lastReviewedAt: 0,
      nextDueAt: 0,
      attemptsCount: 0,
      isCompleted: false,
    };
  }

  static processAttempt(record: NodeMasteryRecord, rawScore: number, now: number = Date.now()): NodeMasteryRecord {
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(1, rawScore)) : 0;
    const isSuccess = score >= 0.8;
    const attempts = record.attemptsCount + 1;
    let nextBox = record.box;
    let consecutive = record.consecutiveSuccess;

    if (isSuccess) {
      consecutive += 1;
      if (nextBox < 4) nextBox = (nextBox + 1) as 1 | 2 | 3 | 4;
    } else {
      consecutive = 0;
      nextBox = 1;
    }

    const starsEarned = !isSuccess ? 0 : score >= 1.0 ? 3 : score >= 0.85 ? 2 : 1;
    const isCompleted = record.isCompleted || isSuccess;

    return {
      nodeId: record.nodeId,
      box: nextBox,
      consecutiveSuccess: consecutive,
      stars: Math.max(record.stars, starsEarned),
      bestScore: Math.max(record.bestScore, score),
      lastReviewedAt: now,
      nextDueAt: isCompleted ? now + LEITNER_INTERVALS_DAYS[nextBox] * ONE_DAY_MS : 0,
      attemptsCount: attempts,
      isCompleted,
    };
  }

  static isDueForReview(record: NodeMasteryRecord, now: number = Date.now()): boolean {
    return record.isCompleted && record.nextDueAt > 0 && now >= record.nextDueAt;
  }

  static calculateMasteryPercentage(
    records: Record<string, NodeMasteryRecord>,
    totalNodes: number,
    targetNodeIds?: string[]
  ): number {
    if (!Number.isFinite(totalNodes) || totalNodes <= 0) return 0;
    const allowed = targetNodeIds ? new Set(targetNodeIds) : null;
    let totalScore = 0;
    for (const [id, r] of Object.entries(records)) {
      if (allowed && !allowed.has(id)) continue;
      if (r && r.isCompleted) {
        totalScore += Math.max(1, Math.min(4, r.box));
      }
    }
    return Math.max(0, Math.min(100, Math.round((totalScore / (totalNodes * 4)) * 100)));
  }
}
