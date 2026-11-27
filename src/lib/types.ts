export type SubjectKey = 'physics' | 'chemistry' | 'mathematics';

export interface Seg {
  page: number;
  x0: number;
  x1: number;
  top: number;
  bottom: number;
  pageHeight: number;
}

export interface Question {
  id: string;
  subject: SubjectKey;
  subjectName: string;
  setNo: number;
  qNo: number;
  chapter: string;
  branch: string | null;
  chapterConfidence: 'high' | 'medium' | 'low';
  chapterMethod: string;
  needsVerification: boolean;
  text: string;
  options: { k: string; t: string }[];
  optionCount: number;
  answerType: 'single' | 'numerical';
  answer: string;
  page: number;
  segments: Seg[];
}

export interface ChapterMeta {
  name: string;
  branch: string | null;
  count: number;
}

export interface SubjectMeta {
  key: SubjectKey;
  name: string;
  pdf: string;
  total: number;
  chapters: ChapterMeta[];
  sets: { setNo: number; chapters: string[]; count: number }[];
}

export interface Bank {
  generatedAt: string;
  total: number;
  subjects: SubjectMeta[];
}

export interface AttemptRec {
  questionId: string;
  subject: SubjectKey;
  chapter: string;
  setNo: number;
  answer: string;
  lastCorrect: boolean;
  timeSpent: number;
  count: number;
  correctCount: number;
  lastAt: number;
}

export interface EventRec {
  id?: number;
  questionId: string;
  subject: SubjectKey;
  chapter: string;
  correct: boolean;
  at: number;
  mode: string;
}

export interface MockRec {
  id?: number;
  title: string;
  questionIds: string[];
  answers: Record<string, string>;
  marked: string[];
  durationSec: number;
  scheme: { correct: number; wrong: number; unattempted: number };
  startedAt: number;
  submittedAt?: number;
  status: 'active' | 'done';
  score?: number;
  correctCount?: number;
  wrongCount?: number;
  unattempted?: number;
}

export interface NoteRec {
  questionId: string;
  text: string;
  updatedAt: number;
}

export interface BookmarkRec {
  questionId: string;
  at: number;
}
