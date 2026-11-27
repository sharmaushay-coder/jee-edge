import type { MockRec, Question } from './types';

export function normalize(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, '').replace(/,/g, '');
}

export function isCorrect(q: Question, answer: string | undefined): boolean {
  if (!answer) return false;
  if (q.answerType === 'numerical') {
    const a = Number(answer.trim().replace(/,/g, ''));
    const b = Number(q.answer);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return Math.abs(a - b) <= Math.max(0.01, Math.abs(b) * 0.001);
    }
    return normalize(answer) === normalize(q.answer);
  }
  return normalize(answer) === normalize(q.answer);
}

export function pct(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export interface MockResult {
  score: number;
  correct: number;
  wrong: number;
  unattempted: number;
  accuracy: number;
  total: number;
  maxScore: number;
  bySubject: Record<string, { total: number; correct: number; wrong: number; unattempted: number; score: number }>;
  byChapter: Record<string, { total: number; correct: number; wrong: number; unattempted: number }>;
  timeSpent: number;
}

export function evaluateMock(mock: MockRec, questions: Question[]): MockResult {
  const bySubject: MockResult['bySubject'] = {};
  const byChapter: MockResult['byChapter'] = {};
  let score = 0;
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;
  for (const q of questions) {
    const ans = mock.answers[q.id];
    const attempted = ans !== undefined && ans !== '';
    const ok = attempted && isCorrect(q, ans);
    if (!bySubject[q.subject]) {
      bySubject[q.subject] = { total: 0, correct: 0, wrong: 0, unattempted: 0, score: 0 };
    }
    if (!byChapter[q.chapter]) {
      byChapter[q.chapter] = { total: 0, correct: 0, wrong: 0, unattempted: 0 };
    }
    const s = bySubject[q.subject];
    const c = byChapter[q.chapter];
    s.total++;
    c.total++;
    if (!attempted) {
      unattempted++;
      s.unattempted++;
      c.unattempted++;
      score += mock.scheme.unattempted;
    } else if (ok) {
      correct++;
      s.correct++;
      c.correct++;
      score += mock.scheme.correct;
      s.score += mock.scheme.correct;
    } else {
      wrong++;
      s.wrong++;
      c.wrong++;
      score += mock.scheme.wrong;
      s.score += mock.scheme.wrong;
    }
  }
  const attemptedCount = correct + wrong;
  const elapsed = mock.submittedAt
    ? Math.round((mock.submittedAt - mock.startedAt) / 1000)
    : mock.durationSec;
  return {
    score,
    correct,
    wrong,
    unattempted,
    accuracy: pct(correct, attemptedCount),
    total: questions.length,
    maxScore: questions.length * mock.scheme.correct,
    bySubject,
    byChapter,
    timeSpent: Math.min(elapsed, mock.durationSec),
  };
}

export function daysAgo(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - d.getTime()) / 86400000);
}

export function computeStreak(events: { at: number }[]): number {
  if (!events.length) return 0;
  const days = new Set(events.map((e) => new Date(e.at).toDateString()));
  let streak = 0;
  for (let i = 0; ; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    if (days.has(d.toDateString())) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}
