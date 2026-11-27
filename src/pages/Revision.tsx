import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bookmark, XCircle, StickyNote, Play, CircleSlash } from 'lucide-react';
import { db } from '../lib/db';
import { QBYID, SUBJECT_NAME } from '../lib/bank';
import { Badge, Card, Empty, SectionTitle } from '../components/ui';
import type { SubjectKey } from '../lib/types';

type Tab = 'incorrect' | 'bookmarked' | 'notes' | 'unattempted';

export default function Revision() {
  const [tab, setTab] = useState<Tab>('incorrect');
  const [subject, setSubject] = useState<SubjectKey | 'all'>('all');
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const bookmarks = useLiveQuery(() => db.bookmarks.toArray(), []);
  const notes = useLiveQuery(() => db.notes.toArray(), []);

  const rows = useMemo(() => {
    const a = attempts ?? [];
    const bm = bookmarks ?? [];
    const nt = notes ?? [];
    if (tab === 'incorrect') {
      return a
        .filter((x) => x.lastCorrect === false)
        .filter((x) => subject === 'all' || x.subject === subject)
        .sort((x, y) => y.count - x.count)
        .map((x) => ({ q: QBYID.get(x.questionId), meta: `${x.count} attempt${x.count === 1 ? '' : 's'} · ${x.correctCount} correct` }));
    }
    if (tab === 'bookmarked') {
      return bm
        .map((x) => QBYID.get(x.questionId))
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .filter((q) => subject === 'all' || q.subject === subject)
        .map((q) => ({ q, meta: `Set ${q.setNo} · Q${q.qNo}` }));
    }
    if (tab === 'notes') {
      return nt
        .map((n) => ({ q: QBYID.get(n.questionId), note: n.text }))
        .filter((x): x is { q: NonNullable<ReturnType<typeof QBYID.get>>; note: string } => Boolean(x.q))
        .filter((x) => subject === 'all' || x.q!.subject === subject)
        .map((x) => ({ q: x.q!, meta: x.note }));
    }
    const attempted = new Set(a.map((x) => x.questionId));
    return QBYID.size
      ? [...QBYID.values()]
          .filter((q) => !attempted.has(q.id))
          .filter((q) => subject === 'all' || q.subject === subject)
          .slice(0, 200)
          .map((q) => ({ q, meta: `${q.chapter}` }))
      : [];
  }, [tab, subject, attempts, bookmarks, notes]);

  const ids = rows.map((r) => r.q!.id).join(',');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
        {(
          [
            ['incorrect', 'Incorrect', XCircle],
            ['bookmarked', 'Bookmarked', Bookmark],
            ['notes', 'Notes', StickyNote],
            ['unattempted', 'Unattempted', CircleSlash],
          ] as [Tab, string, any][]
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold sm:text-sm ${
              tab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {(['all', 'physics', 'chemistry', 'mathematics'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSubject(s)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize ${
                subject === s ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {s === 'all' ? 'All' : SUBJECT_NAME[s]}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">{rows.length} questions</span>
        {rows.length > 0 && (
          <Link to={`/session?ids=${ids}&mode=${tab === 'unattempted' ? 'unattempted' : tab}`} className="btn-primary ml-auto !px-3 !py-2 text-xs">
            <Play className="h-3.5 w-3.5" /> Practise all
          </Link>
        )}
      </div>

      {rows.length === 0 ? (
        <Empty
          title={`No ${tab} questions`}
          body={
            tab === 'incorrect'
              ? 'Answer some questions incorrectly and they will appear here for revision.'
              : tab === 'bookmarked'
                ? 'Bookmark questions while practising to build a revision list.'
                : tab === 'notes'
                  ? 'Add a personal note to any question while practising.'
                  : 'You have attempted every question in this filter.'
          }
        />
      ) : (
        <div className="space-y-2">
          {rows.slice(0, 120).map(({ q, meta }) => {
            if (!q) return null;
            return (
              <Card key={q.id} className="flex flex-wrap items-center gap-3 p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{SUBJECT_NAME[q.subject]}</Badge>
                    <span className="text-xs font-medium text-slate-500">
                      Set {q.setNo} · Q{q.qNo}
                    </span>
                    <span className="text-xs text-slate-400">{q.chapter}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {q.text || 'Diagram-based question — open to view the original PDF crop.'}
                  </p>
                  {tab === 'notes' && <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{meta}</p>}
                </div>
                <Link to={`/session?ids=${q.id}`} className="btn-ghost !px-3 !py-2 text-xs">
                  Open
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
