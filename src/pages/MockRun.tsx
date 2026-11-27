import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, LayoutGrid, Send, Timer } from 'lucide-react';
import { QBYID, SUBJECT_NAME } from '../lib/bank';
import { db } from '../lib/db';
import { clock, evaluateMock } from '../lib/scoring';
import { QuestionPlayer } from '../components/QuestionPlayer';
import { PdfViewer } from '../lib/pdf';
import { Badge, Card, Modal, Spinner } from '../components/ui';
import type { SubjectKey } from '../lib/types';

export default function MockRun() {
  const { id } = useParams();
  const mockId = Number(id);
  const navigate = useNavigate();
  const mock = useLiveQuery(() => db.mocks.get(mockId), [mockId]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [remaining, setRemaining] = useState(0);
  const [palette, setPalette] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [pdf, setPdf] = useState<{ subject: SubjectKey; page: number } | null>(null);
  const submitted = useRef(false);
  const initialised = useRef(false);
  const answersRef = useRef<Record<string, string>>({});

  const questions = (mock?.questionIds ?? []).map((qid) => QBYID.get(qid)).filter(Boolean) as NonNullable<
    ReturnType<typeof QBYID.get>
  >[];

  useEffect(() => {
    if (!mock || initialised.current) return;
    initialised.current = true;
    setAnswers(mock.answers ?? {});
    answersRef.current = mock.answers ?? {};
    setMarked(new Set(mock.marked ?? []));
  }, [mock]);

  useEffect(() => {
    if (!mock) return;
    if (mock.status === 'done') navigate(`/mock/result/${mockId}`, { replace: true });
  }, [mock, mockId, navigate]);

  useEffect(() => {
    if (!mock) return;
    const tick = () => {
      const left = Math.round((mock.startedAt + mock.durationSec * 1000 - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0 && !submitted.current && mock.status === 'active') {
        submitted.current = true;
        void submit(true);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mock?.startedAt, mock?.durationSec, mock?.status]);

  const submit = async (auto = false) => {
    if (!mock || submitted.current) return;
    submitted.current = true;
    const now = Date.now();
    const full = { ...mock, answers: answersRef.current, marked: [...marked], submittedAt: now };
    const result = evaluateMock(full, questions);
    await db.mocks.update(mockId, {
      answers: answersRef.current,
      marked: [...marked],
      submittedAt: now,
      status: 'done',
      score: result.score,
      correctCount: result.correct,
      wrongCount: result.wrong,
      unattempted: result.unattempted,
    });
    navigate(`/mock/result/${mockId}${auto ? '?auto=1' : ''}`, { replace: true });
  };

  if (!mock) return <Spinner label="Loading test…" />;

  const q = questions[idx];
  if (!q) return <Spinner label="Preparing questions…" />;

  const updateAnswer = async (v: string) => {
    const next = { ...answersRef.current, [q.id]: v };
    answersRef.current = next;
    setAnswers(next);
    await db.mocks.update(mockId, { answers: next });
  };

  const saveMarked = async (next: Set<string>) => {
    setMarked(next);
    await db.mocks.update(mockId, { marked: [...next] });
  };

  const goto = (i: number) => {
    setIdx(Math.max(0, Math.min(questions.length - 1, i)));
    setPalette(false);
  };

  const timeCritical = remaining < 300;

  return (
    <div className="space-y-4">
      <div className="sticky top-[57px] z-20 -mx-4 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur dark:border-white/10 dark:bg-[#070b16]/90 sm:-mx-6 sm:px-6">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{mock.title}</div>
          <div className="text-[11px] text-slate-500">
            {Object.keys(answers).filter((k) => answers[k] !== '').length}/{questions.length} answered · {marked.size} marked
          </div>
        </div>
        <div
          className={`ml-auto flex items-center gap-2 rounded-xl px-3 py-1.5 font-bold tabular-nums ${
            timeCritical ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-slate-100 dark:bg-white/10'
          }`}
        >
          <Timer className="h-4 w-4" /> {clock(remaining)}
        </div>
        <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => setPalette(true)}>
          <LayoutGrid className="h-4 w-4" /> Palette
        </button>
        <button className="btn-primary !px-3 !py-2 text-xs" onClick={() => setConfirmSubmit(true)}>
          <Send className="h-4 w-4" /> Submit
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1">
            {(['physics', 'chemistry', 'mathematics'] as SubjectKey[]).map((s) => {
              const first = questions.findIndex((x) => x.subject === s);
              if (first < 0) return null;
              return (
                <button key={s} className="chip" onClick={() => goto(first)}>
                  {SUBJECT_NAME[s]}
                </button>
              );
            })}
            <span className="ml-auto self-center text-xs text-slate-500">
              +{mock.scheme.correct} / {mock.scheme.wrong} · {Math.round(mock.durationSec / 60)} min
            </span>
          </div>

          <QuestionPlayer
            q={q}
            index={idx}
            total={questions.length}
            value={answers[q.id] ?? ''}
            onChange={updateAnswer}
            mock
            marked={marked.has(q.id)}
            onMark={() => {
              const n = new Set(marked);
              n.has(q.id) ? n.delete(q.id) : n.add(q.id);
              void saveMarked(n);
            }}
            onPrev={() => goto(idx - 1)}
            onNext={() => goto(idx + 1)}
            onOpenPdf={() => setPdf({ subject: q.subject, page: q.page })}
          />

          <div className="flex flex-wrap gap-2">
            <button
              className="btn-ghost"
              onClick={async () => {
                await updateAnswer('');
              }}
            >
              Clear response
            </button>
            <button className="btn-soft" onClick={() => goto(idx + 1)}>
              Save & Next
            </button>
          </div>
        </div>

        <aside className="hidden lg:block">
          <Card className="sticky top-32 p-4">
            <div className="label mb-2">Palette</div>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((x, i) => {
                const answered = (answers[x.id] ?? '') !== '';
                const isMarked = marked.has(x.id);
                return (
                  <button
                    key={x.id}
                    onClick={() => goto(i)}
                    className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-semibold ${
                      i === idx ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-[#0d1526]' : ''
                    } ${
                      isMarked
                        ? 'bg-amber-500 text-white'
                        : answered
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-emerald-600" /> answered
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-amber-500" /> marked
              </span>
            </div>
            <div className="mt-3 border-t border-slate-200 pt-2 text-xs dark:border-white/10">
              <Badge tone="indigo">{questions.length} questions</Badge>
            </div>
          </Card>
        </aside>
      </div>

      <Modal open={palette} onClose={() => setPalette(false)} title="Question palette" wide>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {questions.map((x, i) => {
            const answered = (answers[x.id] ?? '') !== '';
            const isMarked = marked.has(x.id);
            return (
              <button
                key={x.id}
                onClick={() => goto(i)}
                className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold ${
                  isMarked ? 'bg-amber-500 text-white' : answered ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-white/10'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal open={confirmSubmit} onClose={() => setConfirmSubmit(false)} title="Submit test?">
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          You have answered {Object.keys(answers).filter((k) => answers[k] !== '').length} of {questions.length} questions.
          Submission is final.
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setConfirmSubmit(false)}>
            Continue test
          </button>
          <button className="btn-primary" onClick={() => void submit(false)}>
            Submit now
          </button>
        </div>
      </Modal>

      {pdf && <PdfViewer subject={pdf.subject} page={pdf.page} onClose={() => setPdf(null)} />}
    </div>
  );
}
