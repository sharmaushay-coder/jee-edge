import rawQuestions from '../data/questions.json';
import rawBank from '../data/bank.json';
import type { Bank, Question, SubjectKey } from './types';

export const QUESTIONS = rawQuestions as unknown as Question[];
export const BANK = rawBank as unknown as Bank;

export const QBYID = new Map<string, Question>(QUESTIONS.map((q) => [q.id, q]));

export const SUBJECT_KEYS: SubjectKey[] = ['physics', 'chemistry', 'mathematics'];

export const SUBJECT_NAME: Record<SubjectKey, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  mathematics: 'Mathematics',
};

export const SUBJECT_COLOR: Record<SubjectKey, string> = {
  physics: '#6366f1',
  chemistry: '#10b981',
  mathematics: '#f59e0b',
};

const chapterIndex = new Map<string, Question[]>();
const setIndex = new Map<string, Question[]>();
for (const q of QUESTIONS) {
  const ck = `${q.subject}|${q.chapter}`;
  if (!chapterIndex.has(ck)) chapterIndex.set(ck, []);
  chapterIndex.get(ck)!.push(q);
  const sk = `${q.subject}|${q.setNo}`;
  if (!setIndex.has(sk)) setIndex.set(sk, []);
  setIndex.get(sk)!.push(q);
}

export function chapterQuestions(subject: SubjectKey, chapter: string): Question[] {
  return chapterIndex.get(`${subject}|${chapter}`) ?? [];
}

export function setQuestions(subject: SubjectKey, setNo: number): Question[] {
  return setIndex.get(`${subject}|${setNo}`) ?? [];
}

export function subjectQuestions(subject: SubjectKey): Question[] {
  return QUESTIONS.filter((q) => q.subject === subject);
}

export function chaptersOf(subject: SubjectKey) {
  return BANK.subjects.find((s) => s.key === subject)?.chapters ?? [];
}

export function setsOf(subject: SubjectKey) {
  return BANK.subjects.find((s) => s.key === subject)?.sets ?? [];
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function questionLabel(q: Question) {
  return `${q.subjectName.slice(0, 3).toUpperCase()} · Set ${String(q.setNo).padStart(2, '0')} · Q${q.qNo}`;
}
