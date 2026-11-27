import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, XCircle, MinusCircle, RotateCcw, ChevronDown } from 'lucide-react';
import { QBYID, SUBJECT_NAME } from '../lib/bank';
import { db } from '../lib/db';
import { evaluateMock, formatDuration, isCorrect, pct } from '../lib/scoring';
import { PdfCrop } from '../lib/pdf';
import { Badge, Card, Empty, Progress, SectionTitle, Spinner } from '../components/ui';
import type { Question } from '../lib/types';

type Filter = 'all' | 'correct' | 'wrong' | 'unattempted';

export default function MockResult() {
  const { id } = useParams();
  const mockId = Number(id);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mock = useLiveQuery(() => db.mocks.get(mockId), [mockId]);
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState(10);

  const questions = useMemo(
    () => (mock?.questionIds ?? []).map((qid) => QBYID.get(qid)).filter(Boolean) as Question[],
    [mock],
  );
  const result = useMemo(() => (mock ? evaluateMock(mock, questions) : null), [mock, questions]);

  if (!mock) return <Spinner label="Loading result…" />;
  if (mock.status !== 'done' || !result) {
    return (
      <Empty
        title="Test not submitted yet"
        body="Finish the mock to see your analysis."
        action={
          <Link to={`/mock/run/${mockId}`} className="btn-primary mt-2">
            Resume test
          </Link>
        }
      />
    );
  }

  const filtered = questions.filter((q) => {
    const ans = mock.answers[q.id];
    const attempted = ans !== undefined && ans !== '';
    const ok = attempted && isCorrect(q, ans);
    if (filter === 'correct') return ok;
    if (filter === 'wrong') return attempted && !ok;
    if (filter === 'unattempted') return !attempted;
    return true;
  });

  const reattempt = async () => {
    const newId = await db.mocks.add({
      title: `${mock.title} (retake)`,
      questionIds: mock.questionIds,
      answers: {},
      marked: [],
      durationSec: mock.durationSec,
      scheme: mock.scheme,
      startedAt: Date.now(),
      status: 'active',
    });
    navigate(`/mock/run/${newId}`);
  };

  return (
    <div className="space-y-5">
      {params.get('auto') && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Time expired — the test was submitted automatically.
        </div>
      )}

      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="indigo">Result</Badge>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">{mock.title}</h2>
            <p className="text-sm text-slate-500">
              {questions.length} questions · {formatDuration(result.timeSpent)} used of {Math.round(mock.durationSec / 60)} min
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-black tabular-nums">
              {result.score}
              <span className="text-base font-medium text-slate-400"> / {result.maxScore}</span>
            </div>
            <div className="text-sm text-slate-500">{result.accuracy}% accuracy</div>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
            <div className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Correct
            </div>
            <div className="text-xl font-bold">{result.correct}</div>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-500/10">
            <div className="flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300">
              <XCircle className="h-3.5 w-3.5" /> Incorrect
            </div>
            <div className="text-xl font-bold">{result.wrong}</div>
          </div>
          <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/5">
            <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
              <MinusCircle className="h-3.5 w-3.5" /> Unattempted
            </div>
            <div className="text-xl font-bold">{result.unattempted}</div>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
            <div className="text-xs text-indigo-700 dark:text-indigo-300">Attempted</div>
            <div className="text-xl font-bold">{result.correct + result.wrong}</div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle title="Subject-wise" />
          <div className="space-y-3">
            {Object.entries(result.bySubject).map(([key, s]) => (
              <div key={key}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{SUBJECT_NAME[key as keyof typeof SUBJECT_NAME] ?? key}</span>
                  <span className="text-xs text-slate-500">
                    {s.correct}/{s.total} · {s.score} marks
                  </span>
                </div>
                <Progress className="mt-1.5" value={pct(s.correct, s.total)} />
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionTitle title="Chapter-wise" />
          <div className="max-h-64 space-y-2 overflow-auto pr-1">
            {Object.entries(result.byChapter)
              .sort((a, b) => pct(a[1].correct, a[1].total) - pct(b[1].correct, b[1].total))
              .map(([chapter, c]) => (
                <div key={chapter} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">{chapter}</span>
                  <span className="shrink-0 tabular-nums text-slate-500">
                    {c.correct}/{c.total} ({pct(c.correct, c.total)}%)
                  </span>
                </div>
              ))}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={reattempt}>
          <RotateCcw className="h-4 w-4" /> Retake this test
        </button>
        <Link to="/mock" className="btn-ghost">
          All mocks
        </Link>
        <Link to="/analytics" className="btn-ghost">
          Full analytics
        </Link>
      </div>

      <section>
        <SectionTitle title="Question review" subtitle={`${filtered.length} question${filtered.length === 1 ? '' : 's'}`} />
        <div className="mb-3 flex flex-wrap gap-1">
          {(
            [
              ['all', 'All'],
              ['correct', 'Correct'],
              ['wrong', 'Incorrect'],
              ['unattempted', 'Unattempted'],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setShown(10);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filtered.slice(0, shown).map((q) => {
            const ans = mock.answers[q.id] ?? '';
            const attempted = ans !== '';
            const ok = attempted && isCorrect(q, ans);
            return (
              <Card key={q.id} className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2 text-xs dark:border-white/10">
                  <Badge tone={ok ? 'green' : attempted ? 'red' : 'default'}>
                    {ok ? 'Correct' : attempted ? 'Incorrect' : 'Unattempted'}
                  </Badge>
                  <span className="font-medium">
                    Q{q.qNo} · {q.chapter}
                  </span>
                  <span className="ml-auto text-slate-500">
                    Your answer: <strong className="uppercase">{attempted ? ans : '—'}</strong> · Correct:{' '}
                    <strong className="uppercase">{q.answer}</strong>
                  </span>
                </div>
                <div className="bg-slate-50 p-3 dark:bg-black/20">
                  <PdfCrop subject={q.subject} segments={q.segments} />
                </div>
              </Card>
            );
          })}
        </div>
        {filtered.length > shown && (
          <button className="btn-ghost mt-3 w-full" onClick={() => setShown((s) => s + 20)}>
            <ChevronDown className="h-4 w-4" /> Show more ({filtered.length - shown} left)
          </button>
        )}
      </section>
    </div>
  );
}
