import { describe, expect, it } from 'vitest';
import { computeStreak, evaluateMock, isCorrect, pct } from './scoring';
import { QUESTIONS, BANK, QBYID } from './bank';
import type { MockRec, Question } from './types';

const q = (over: Partial<Question>): Question => ({
  id: 'X',
  subject: 'physics',
  subjectName: 'Physics',
  setNo: 1,
  qNo: 1,
  chapter: 'Current Electricity',
  branch: null,
  chapterConfidence: 'high',
  chapterMethod: 'block',
  needsVerification: false,
  text: 'test',
  options: [],
  optionCount: 0,
  answerType: 'single',
  answer: 'b',
  page: 1,
  segments: [],
  ...over,
});

describe('answer checking', () => {
  it('matches single-correct options case-insensitively', () => {
    expect(isCorrect(q({ answer: 'b' }), 'B')).toBe(true);
    expect(isCorrect(q({ answer: 'b' }), 'a')).toBe(false);
  });
  it('accepts numerical answers within tolerance', () => {
    expect(isCorrect(q({ answerType: 'numerical', answer: '12' }), '12')).toBe(true);
    expect(isCorrect(q({ answerType: 'numerical', answer: '12' }), '12.0')).toBe(true);
    expect(isCorrect(q({ answerType: 'numerical', answer: '12' }), '12.5')).toBe(false);
    expect(isCorrect(q({ answerType: 'numerical', answer: '0.5' }), '.5')).toBe(true);
  });
  it('treats empty answers as incorrect', () => {
    expect(isCorrect(q({}), '')).toBe(false);
    expect(isCorrect(q({}), undefined)).toBe(false);
  });
});

describe('mock evaluation', () => {
  const mock: MockRec = {
    title: 't',
    questionIds: ['a', 'b', 'c'],
    answers: { a: 'a', b: 'c' },
    marked: [],
    durationSec: 600,
    scheme: { correct: 4, wrong: -1, unattempted: 0 },
    startedAt: 1000,
    submittedAt: 61000,
    status: 'done',
  };
  const qs = [q({ id: 'a', answer: 'a' }), q({ id: 'b', answer: 'b' }), q({ id: 'c', answer: 'c' })];
  const result = evaluateMock(mock, qs);

  it('scores +4 / -1 and leaves unattempted at 0', () => {
    expect(result.score).toBe(3);
    expect(result.correct).toBe(1);
    expect(result.wrong).toBe(1);
    expect(result.unattempted).toBe(1);
    expect(result.accuracy).toBe(50);
  });
  it('reports time and subject breakdown', () => {
    expect(result.timeSpent).toBe(60);
    expect(result.bySubject.physics.total).toBe(3);
    expect(result.maxScore).toBe(12);
  });
});

describe('helpers', () => {
  it('pct handles zero', () => {
    expect(pct(0, 0)).toBe(0);
    expect(pct(1, 3)).toBe(33.3);
  });
  it('streak counts today and yesterday', () => {
    const now = Date.now();
    const yesterday = now - 86400000;
    expect(computeStreak([{ at: now }, { at: yesterday }])).toBe(2);
    expect(computeStreak([])).toBe(0);
  });
});

describe('question bank integrity', () => {
  it('contains exactly 2,340 questions across 36 sets', () => {
    expect(QUESTIONS.length).toBe(2340);
    const sets = new Set(QUESTIONS.map((x) => `${x.subject}-${x.setNo}`));
    expect(sets.size).toBe(36);
    expect(BANK.total).toBe(2340);
  });
  it('has unique ids and an answer for every question', () => {
    expect(QBYID.size).toBe(2340);
    expect(QUESTIONS.every((x) => x.answer && x.answer.length > 0)).toBe(true);
    expect(QUESTIONS.every((x) => x.segments.length > 0)).toBe(true);
  });
  it('maps every question to a chapter that exists in its subject', () => {
    for (const s of BANK.subjects) {
      const names = new Set(s.chapters.map((c) => c.name));
      const list = QUESTIONS.filter((x) => x.subject === s.key);
      expect(list.length).toBe(s.total);
      expect(list.every((x) => names.has(x.chapter))).toBe(true);
      expect(s.chapters.every((c) => c.count > 0)).toBe(true);
    }
  });
  it('preserves per-set question counts', () => {
    const expected: Record<string, number[]> = {
      physics: [50, 60, 70, 60, 60, 60, 80, 80, 70, 60, 80, 60],
      chemistry: [50, 75, 60, 60, 60, 80, 80, 80, 75, 50, 75, 30],
      mathematics: [50, 50, 60, 60, 60, 60, 80, 80, 65, 60, 70, 80],
    };
    for (const [subject, counts] of Object.entries(expected)) {
      for (let i = 0; i < 12; i++) {
        expect(QUESTIONS.filter((x) => x.subject === subject && x.setNo === i + 1).length).toBe(counts[i]);
      }
    }
  });
});
