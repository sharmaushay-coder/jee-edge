import Dexie, { type Table } from 'dexie';
import type { AttemptRec, BookmarkRec, EventRec, MockRec, NoteRec, Question } from './types';

class JeeEdgeDB extends Dexie {
  attempts!: Table<AttemptRec, string>;
  events!: Table<EventRec, number>;
  mocks!: Table<MockRec, number>;
  bookmarks!: Table<BookmarkRec, string>;
  notes!: Table<NoteRec, string>;
  settings!: Table<{ key: string; value: unknown }, string>;
  questions!: Table<Question, string>;

  constructor() {
    super('jee-edge');
    this.version(1).stores({
      attempts: 'questionId, subject, chapter, setNo, lastAt, lastCorrect',
      events: '++id, questionId, subject, chapter, at, correct',
      mocks: '++id, startedAt, status',
      bookmarks: 'questionId, at',
      notes: 'questionId, updatedAt',
      settings: 'key',
      questions: 'id, subject, chapter, setNo',
    });
  }
}

export const db = new JeeEdgeDB();

export async function seedQuestions(questions: Question[]) {
  const marker = await db.settings.get('bankVersion');
  const version = String(questions.length);
  if (marker?.value === version) return;
  await db.questions.clear();
  for (let i = 0; i < questions.length; i += 400) {
    await db.questions.bulkPut(questions.slice(i, i + 400));
  }
  await db.settings.put({ key: 'bankVersion', value: version });
}

export async function recordAttempt(
  q: Question,
  answer: string,
  correct: boolean,
  timeSpent: number,
  mode: string,
) {
  const now = Date.now();
  await db.transaction('rw', db.attempts, db.events, async () => {
    const prev = await db.attempts.get(q.id);
    await db.attempts.put({
      questionId: q.id,
      subject: q.subject,
      chapter: q.chapter,
      setNo: q.setNo,
      answer,
      lastCorrect: correct,
      timeSpent: (prev?.timeSpent ?? 0) + Math.max(0, Math.round(timeSpent)),
      count: (prev?.count ?? 0) + 1,
      correctCount: (prev?.correctCount ?? 0) + (correct ? 1 : 0),
      lastAt: now,
    });
    await db.events.add({ questionId: q.id, subject: q.subject, chapter: q.chapter, correct, at: now, mode });
  });
}

export async function toggleBookmark(questionId: string, on: boolean) {
  if (on) await db.bookmarks.put({ questionId, at: Date.now() });
  else await db.bookmarks.delete(questionId);
}

export async function saveNote(questionId: string, text: string) {
  if (!text.trim()) {
    await db.notes.delete(questionId);
    return;
  }
  await db.notes.put({ questionId, text, updatedAt: Date.now() });
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value });
}

export async function exportAll() {
  const [attempts, events, mocks, bookmarks, notes, settings] = await Promise.all([
    db.attempts.toArray(),
    db.events.toArray(),
    db.mocks.toArray(),
    db.bookmarks.toArray(),
    db.notes.toArray(),
    db.settings.toArray(),
  ]);
  return {
    app: 'jee-edge',
    version: 1,
    exportedAt: new Date().toISOString(),
    attempts,
    events,
    mocks,
    bookmarks,
    notes,
    settings,
  };
}

export async function importAll(data: any) {
  if (!data || data.app !== 'jee-edge') throw new Error('Not a JEE Edge backup file.');
  await db.transaction(
    'rw',
    [db.attempts, db.events, db.mocks, db.bookmarks, db.notes, db.settings],
    async () => {
      if (Array.isArray(data.attempts)) await db.attempts.bulkPut(data.attempts);
      if (Array.isArray(data.events)) await db.events.bulkPut(data.events);
      if (Array.isArray(data.mocks)) await db.mocks.bulkPut(data.mocks);
      if (Array.isArray(data.bookmarks)) await db.bookmarks.bulkPut(data.bookmarks);
      if (Array.isArray(data.notes)) await db.notes.bulkPut(data.notes);
      if (Array.isArray(data.settings)) {
        for (const s of data.settings) if (s.key !== 'bankVersion') await db.settings.put(s);
      }
    },
  );
}

export async function clearUserData() {
  await db.transaction(
    'rw',
    [db.attempts, db.events, db.mocks, db.bookmarks, db.notes, db.settings],
    async () => {
      await db.attempts.clear();
      await db.events.clear();
      await db.mocks.clear();
      await db.bookmarks.clear();
      await db.notes.clear();
      await db.settings.clear();
    },
  );
}
