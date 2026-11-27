import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Bookmark, CheckCircle2, LayoutGrid, XCircle, RotateCcw } from 'lucide-react';
import { db, recordAttempt, saveNote, toggleBookmark } from '../lib/db';
import { QBYID, QUESTIONS, SUBJECT_NAME, shuffle } from '../lib/bank';
import { formatDuration, isCorrect } from '../lib/scoring';
import { QuestionPlayer } from '../components/QuestionPlayer';
import { PdfViewer } from '../lib/pdf';
import { Badge, Card, Empty, Modal, Progress, Spinner } from '../components/ui';
import type { Question, SubjectKey } from '../lib/types';

function buildList(params: URLSearchParams, attempts: Map<string, any>, bookmarks: Set<string>): Question[] {
  const ids = params.get('ids');
  if (ids) {
    return ids
      .split(',')
      .map((id) => QBYID.get(id))
      .filter((q): q is Question => Boolean(q));
  }
  const subject = params.get('subject') as SubjectKey | null;
  const chapter = params.get('chapter');
  const set = params.get('set');
  const mode = params.get('mode') ?? 'chapter';
  const chaptersParam = params.get('chapters');
  let pool = QUESTIONS.slice();
  if (subject) pool = pool.filter((q) => q.subject === subject);
  if (chapter) pool = pool.filter((q) => q.chapter === chapter);
  if (set) pool = pool.filter((q) => q.setNo === Number(set));
  if (chaptersParam) {
    const pairs = chaptersParam.split('||').map((p) => p.split('::'));
    pool = pool.filter((q) => pairs.some(([s, c]) => s === q.subject && c === q.chapter));
  }
  if (mode === 'incorrect') pool = pool.filter((q) => attempts.get(q.id)?.lastCorrect === false);
  if (mode === 'unattempted') pool = pool.filter((q) => !attempts.has(q.id));
  if (mode === 'bookmarked') pool = pool.filter((q) => bookmarks.has(q.id));
  if (mode === 'random') pool = shuffle(pool);
  const limit = Number(params.get('limit') ?? 0);
  if (limit > 0) pool = pool.slice(0, limit);
  return pool;
}

export default function Session() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const bookmarkRows = useLiveQuery(() => db.bookmarks.toArray(), []);
  const [list, setList] = useState<Question[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [palette, setPalette] = useState(false);
  const [pdf, setPdf] = useState<{ subject: SubjectKey; page: number } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [summary, setSummary] = useState(false);
  const builtKey = useRef('');
  const qStart = useRef(Date.now());
  const sessionStart = useRef(Date.now());
  const paramsKey = params.toString();

  useEffect(() => {
    if (!attempts || !bookmarkRows) return;
    if (builtKey.current === paramsKey) return;
    builtKey.current = paramsKey;
    const attemptMap = new Map(attempts.map((a) => [a.questionId, a]));
    const bm = new Set(bookmarkRows.map((b) => b.questionId));
    setList(buildList(params, attemptMap, bm));
    setIdx(0);
    setAnswers({});
    setChecked(new Set());
    setMarked(new Set());
    sessionStart.current = Date.now();
    qStart.current = Date.now();
  }, [attempts, bookmarkRows, paramsKey, params]);

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.round((Date.now() - sessionStart.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [list]);

  const q = list?.[idx];
  const note = useLiveQuery(() => (q ? db.notes.get(q.id) : undefined), [q?.id]);
  const bookmarkSet = useMemo(() => new Set((bookmarkRows ?? []).map((b) => b.questionId)), [bookmarkRows]);

  const mode = params.get('mode') ?? 'chapter';
  const subject = params.get('subject') as SubjectKey | null;
  const title = params.get('chapter')
    ? params.get('chapter')!
    : params.get('set')
      ? `${subject ? SUBJECT_NAME[subject] : ''} · Set ${params.get('set')}`
      : mode === 'bookmarked'
        ? 'Bookmarked questions'
        : mode === 'incorrect'
          ? 'Incorrect questions'
          : mode === 'unattempted'
            ? 'Unattempted questions'
            : mode === 'custom'
              ? 'Custom practice'
              : mode === 'random'
                ? 'Random practice'
                : 'Practice';

  useEffect(() => {
    qStart.current = Date.now();
  }, [idx]);

  const setAnswer = (v: string) => {
    if (!q) return;
    setAnswers((prev) => ({ ...prev, [q.id]: v }));
  };

  const check = async () => {
    if (!q) return;
    const ans = answers[q.id] ?? '';
    if (!ans) return;
    const correct = isCorrect(q, ans);
    const spent = Math.max(1, Math.round((Date.now() - qStart.current) / 1000));
    await recordAttempt(q, ans, correct, spent, mode);
    setChecked((prev) => new Set(prev).add(q.id));
  };

  if (!list) return <Spinner label="Preparing your session…" />;

  if (!list.length) {
    return (
      <Empty
        title="No questions match this mode"
        body="Try another chapter, or attempt a few questions first so this list has data."
        action={
          <Link to="/practice" className="btn-primary mt-2">
            Back to practice
          </Link>
        }
      />
    );
  }

  const current = q!;
  const correctCount = list.filter((x) => checked.has(x.id) && isCorrect(x, answers[x.id])).length;
  const wrongIds = list.filter((x) => checked.has(x.id) && !isCorrect(x, answers[x.id])).map((x) => x.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost !p-2" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{title}</div>
          <div className="text-xs text-slate-500">
            {list.length} questions · {checked.size} checked · {formatDuration(elapsed)}
          </div>
        </div>
        <div className="ml-auto flex gap-2">
          <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => setPalette(true)}>
            <LayoutGrid className="h-4 w-4" /> Palette
          </button>
          <button className="btn-primary !px-3 !py-2 text-xs" onClick={() => setSummary(true)}>
            Finish
          </button>
        </div>
      </div>
      <Progress value={(checked.size / list.length) * 100} />

      <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
        <QuestionPlayer
          q={current}
          index={idx}
          total={list.length}
          value={answers[current.id] ?? ''}
          onChange={setAnswer}
          checked={checked.has(current.id)}
          marked={marked.has(current.id)}
          onMark={() =>
            setMarked((prev) => {
              const n = new Set(prev);
              n.has(current.id) ? n.delete(current.id) : n.add(current.id);
              return n;
            })
          }
          bookmarked={bookmarkSet.has(current.id)}
          onBookmark={() => toggleBookmark(current.id, !bookmarkSet.has(current.id))}
          note={note?.text}
          onNote={(text) => saveNote(current.id, text)}
          onCheck={check}
          onPrev={() => setIdx((i) => Math.max(0, i - 1))}
          onNext={() => setIdx((i) => Math.min(list.length - 1, i + 1))}
          onOpenPdf={() => setPdf({ subject: current.subject, page: current.page })}
          timeLabel={`session ${formatDuration(elapsed)}`}
        />

        <aside className="hidden lg:block">
          <Card className="sticky top-20 p-4">
            <div className="label mb-2">Question palette</div>
            <div className="grid grid-cols-5 gap-1.5">
              {list.map((x, i) => {
                const done = checked.has(x.id);
                const ok = done && isCorrect(x, answers[x.id]);
                return (
                  <button
                    key={x.id}
                    onClick={() => setIdx(i)}
                    className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition ${
                      i === idx
                        ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-[#0d1526]'
                        : ''
                    } ${
                      done
                        ? ok
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-500 text-white'
                        : answers[x.id]
                          ? 'bg-indigo-500/80 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-1 text-[11px] text-slate-500">
              <div className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-emerald-500" /> correct
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-rose-500" /> incorrect
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-indigo-500" /> answered
              </div>
            </div>
            <div className="mt-4 border-t border-slate-200 pt-3 text-xs dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Correct</span>
                <span className="font-semibold text-emerald-600">{correctCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Incorrect</span>
                <span className="font-semibold text-rose-500">{checked.size - correctCount}</span>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <Modal open={palette} onClose={() => setPalette(false)} title="Question palette" wide>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {list.map((x, i) => {
            const done = checked.has(x.id);
            const ok = done && isCorrect(x, answers[x.id]);
            return (
              <button
                key={x.id}
                onClick={() => {
                  setIdx(i);
                  setPalette(false);
                }}
                className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold ${
                  done ? (ok ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white') : answers[x.id] ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-white/10'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal open={summary} onClose={() => setSummary(false)} title="Session summary">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/5">
            <div className="text-2xl font-bold">{checked.size}</div>
            <div className="text-xs text-slate-500">checked</div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
            <div className="text-2xl font-bold text-emerald-600">{correctCount}</div>
            <div className="text-xs text-slate-500">correct</div>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-500/10">
            <div className="text-2xl font-bold text-rose-500">{checked.size - correctCount}</div>
            <div className="text-xs text-slate-500">incorrect</div>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-500">
          {checked.size === 0
            ? 'Nothing checked yet — answers are saved only when you press Check.'
            : 'Every checked answer is saved to your local analytics.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {wrongIds.length > 0 && (
            <Link to={`/session?ids=${wrongIds.join(',')}&mode=incorrect`} className="btn-primary">
              <XCircle className="h-4 w-4" /> Practise {wrongIds.length} incorrect
            </Link>
          )}
          <Link to="/practice" className="btn-ghost">
            <RotateCcw className="h-4 w-4" /> New session
          </Link>
          <button className="btn-ghost" onClick={() => setSummary(false)}>
            Keep going
          </button>
        </div>
      </Modal>

      {pdf && <PdfViewer subject={pdf.subject} page={pdf.page} onClose={() => setPdf(null)} />}
    </div>
  );
}
