import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search as SearchIcon, SlidersHorizontal } from 'lucide-react';
import { db } from '../lib/db';
import { BANK, QUESTIONS, SUBJECT_NAME } from '../lib/bank';
import { Badge, Card } from '../components/ui';
import type { SubjectKey } from '../lib/types';

export default function SearchPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState<SubjectKey | 'all'>('all');
  const [chapter, setChapter] = useState('all');
  const [status, setStatus] = useState<'all' | 'attempted' | 'unattempted' | 'correct' | 'incorrect'>('all');
  const [type, setType] = useState<'all' | 'single' | 'numerical'>('all');
  const [setNo, setSetNo] = useState('all');
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const bookmarks = useLiveQuery(() => db.bookmarks.toArray(), []);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const attemptMap = useMemo(() => new Map((attempts ?? []).map((a) => [a.questionId, a])), [attempts]);
  const bookmarkSet = useMemo(() => new Set((bookmarks ?? []).map((b) => b.questionId)), [bookmarks]);

  const chapters = subject === 'all' ? [] : BANK.subjects.find((s) => s.key === subject)?.chapters ?? [];

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = QUESTIONS.filter((item) => {
      if (subject !== 'all' && item.subject !== subject) return false;
      if (chapter !== 'all' && item.chapter !== chapter) return false;
      if (setNo !== 'all' && item.setNo !== Number(setNo)) return false;
      if (type !== 'all' && item.answerType !== type) return false;
      if (bookmarkedOnly && !bookmarkSet.has(item.id)) return false;
      const att = attemptMap.get(item.id);
      if (status === 'attempted' && !att) return false;
      if (status === 'unattempted' && att) return false;
      if (status === 'correct' && !att?.lastCorrect) return false;
      if (status === 'incorrect' && att?.lastCorrect !== false) return false;
      if (!needle) return true;
      const hay = `${item.text} ${item.chapter} ${item.id} ${item.setNo} ${item.qNo} ${item.options.map((o) => o.t).join(' ')}`.toLowerCase();
      return hay.includes(needle);
    });
    return list;
  }, [q, subject, chapter, setNo, type, status, bookmarkedOnly, attemptMap, bookmarkSet]);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            autoFocus
            className="input pl-10"
            placeholder="Search question text, chapter, set or question number…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-400" />
          <select className="input !w-auto !py-1.5 text-xs" value={subject} onChange={(e) => { setSubject(e.target.value as any); setChapter('all'); }}>
            <option value="all">All subjects</option>
            {BANK.subjects.map((s) => (
              <option key={s.key} value={s.key}>{s.name}</option>
            ))}
          </select>
          <select className="input !w-auto !py-1.5 text-xs" value={chapter} onChange={(e) => setChapter(e.target.value)} disabled={subject === 'all'}>
            <option value="all">All chapters</option>
            {chapters.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          <select className="input !w-auto !py-1.5 text-xs" value={setNo} onChange={(e) => setSetNo(e.target.value)}>
            <option value="all">All sets</option>
            {[...Array(12)].map((_, i) => (
              <option key={i} value={i + 1}>Set {String(i + 1).padStart(2, '0')}</option>
            ))}
          </select>
          <select className="input !w-auto !py-1.5 text-xs" value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="all">Any status</option>
            <option value="attempted">Attempted</option>
            <option value="unattempted">Unattempted</option>
            <option value="correct">Last correct</option>
            <option value="incorrect">Last incorrect</option>
          </select>
          <select className="input !w-auto !py-1.5 text-xs" value={type} onChange={(e) => setType(e.target.value as any)}>
            <option value="all">Any type</option>
            <option value="single">Single correct</option>
            <option value="numerical">Numerical</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" className="accent-indigo-600" checked={bookmarkedOnly} onChange={(e) => setBookmarkedOnly(e.target.checked)} />
            Bookmarked
          </label>
          <span className="ml-auto text-xs text-slate-500">{results.length} matches</span>
        </div>
      </div>

      {results.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">No questions match these filters.</Card>
      ) : (
        <div className="space-y-2">
          {results.slice(0, 120).map((item) => {
            const att = attemptMap.get(item.id);
            return (
              <Card key={item.id} className="p-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="indigo">{SUBJECT_NAME[item.subject]}</Badge>
                  <span className="font-medium">Set {item.setNo} · Q{item.qNo}</span>
                  <span className="text-slate-400">{item.chapter}</span>
                  {item.answerType === 'numerical' && <Badge tone="amber">Numerical</Badge>}
                  {att && <Badge tone={att.lastCorrect ? 'green' : 'red'}>{att.lastCorrect ? 'Correct' : 'Incorrect'}</Badge>}
                  {bookmarkSet.has(item.id) && <Badge tone="indigo">Bookmarked</Badge>}
                  <button className="ml-auto text-xs font-semibold text-indigo-600 dark:text-indigo-300" onClick={() => navigate(`/session?ids=${item.id}`)}>
                    Open →
                  </button>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                  {item.text || 'Diagram-based question — open to view the original PDF crop.'}
                </p>
              </Card>
            );
          })}
          {results.length > 120 && (
            <p className="p-3 text-center text-xs text-slate-500">Showing the first 120 of {results.length}. Narrow the filters to see more.</p>
          )}
        </div>
      )}
    </div>
  );
}
