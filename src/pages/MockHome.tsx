import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Timer, Trash2, ChevronDown, Info } from 'lucide-react';
import { BANK, QUESTIONS, shuffle } from '../lib/bank';
import { db } from '../lib/db';
import { Badge, Card, SectionTitle, Stat } from '../components/ui';
import type { SubjectKey } from '../lib/types';

export default function MockHome() {
  const navigate = useNavigate();
  const mocks = useLiveQuery(() => db.mocks.orderBy('startedAt').reverse().toArray(), []);
  const [title, setTitle] = useState('JEE Main mock');
  const [duration, setDuration] = useState(180);
  const [count, setCount] = useState(75);
  const [correct, setCorrect] = useState(4);
  const [wrong, setWrong] = useState(-1);
  const [subjects, setSubjects] = useState<SubjectKey[]>(['physics', 'chemistry', 'mathematics']);
  const [chapters, setChapters] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(BANK.subjects.map((s) => [s.key, s.chapters.map((c) => c.name)])),
  );
  const [error, setError] = useState('');

  const pool = useMemo(
    () =>
      QUESTIONS.filter(
        (q) => subjects.includes(q.subject) && (chapters[q.subject] ?? []).includes(q.chapter),
      ),
    [subjects, chapters],
  );

  const start = async () => {
    if (!pool.length) {
      setError('Select at least one subject and chapter.');
      return;
    }
    const ids = shuffle(pool).slice(0, Math.min(count, pool.length)).map((q) => q.id);
    const id = await db.mocks.add({
      title: title.trim() || 'JEE Main mock',
      questionIds: ids,
      answers: {},
      marked: [],
      durationSec: Math.max(1, duration) * 60,
      scheme: { correct, wrong, unattempted: 0 },
      startedAt: Date.now(),
      status: 'active',
    });
    navigate(`/mock/run/${id}`);
  };

  const history = (mocks ?? []).filter((m) => m.status === 'done');

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="p-5">
          <SectionTitle title="Build a mock test" subtitle="Randomised from the exact question bank · full or part syllabus" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="label">Test name</span>
              <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label>
              <span className="label">Duration (minutes)</span>
              <input
                type="number"
                min={5}
                max={300}
                className="input mt-1"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </label>
            <label>
              <span className="label">Questions</span>
              <input
                type="number"
                min={1}
                max={pool.length}
                className="input mt-1"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              />
            </label>
            <label>
              <span className="label">Marks per correct</span>
              <input type="number" className="input mt-1" value={correct} onChange={(e) => setCorrect(Number(e.target.value))} />
            </label>
            <label>
              <span className="label">Penalty per wrong</span>
              <input type="number" className="input mt-1" value={wrong} onChange={(e) => setWrong(Number(e.target.value))} />
            </label>
          </div>

          <div className="mt-4">
            <div className="label mb-2">Subjects & chapters</div>
            <div className="space-y-2">
              {BANK.subjects.map((s) => {
                const on = subjects.includes(s.key);
                const selected = chapters[s.key] ?? [];
                return (
                  <div key={s.key} className="rounded-xl border border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-3 p-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-indigo-600"
                        checked={on}
                        onChange={(e) =>
                          setSubjects((prev) => (e.target.checked ? [...prev, s.key] : prev.filter((x) => x !== s.key)))
                        }
                      />
                      <span className="font-medium">{s.name}</span>
                      <span className="text-xs text-slate-500">{s.total} questions</span>
                      <button
                        className="ml-auto text-xs font-semibold text-indigo-600 dark:text-indigo-300"
                        onClick={() =>
                          setChapters((prev) => ({
                            ...prev,
                            [s.key]: selected.length === s.chapters.length ? [] : s.chapters.map((c) => c.name),
                          }))
                        }
                      >
                        {selected.length === s.chapters.length ? 'Clear' : 'All'}
                      </button>
                    </div>
                    <details className="border-t border-slate-100 px-3 py-2 dark:border-white/5">
                      <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-slate-500">
                        <ChevronDown className="h-3.5 w-3.5" /> {selected.length} of {s.chapters.length} chapters selected
                      </summary>
                      <div className="mt-2 grid max-h-48 gap-1 overflow-auto sm:grid-cols-2">
                        {s.chapters.map((c) => (
                          <label key={c.name} className="flex items-center gap-2 rounded px-1 py-1 text-xs">
                            <input
                              type="checkbox"
                              className="h-3.5 w-3.5 accent-indigo-600"
                              checked={selected.includes(c.name)}
                              onChange={(e) =>
                                setChapters((prev) => ({
                                  ...prev,
                                  [s.key]: e.target.checked
                                    ? [...(prev[s.key] ?? []), c.name]
                                    : (prev[s.key] ?? []).filter((x) => x !== c.name),
                                }))
                              }
                            />
                            <span className="truncate">{c.name}</span>
                            <span className="ml-auto text-slate-400">{c.count}</span>
                          </label>
                        ))}
                      </div>
                    </details>
                  </div>
                );
              })}
            </div>
          </div>

          {error && <p className="mt-3 text-sm text-rose-500">{error}</p>}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button className="btn-primary" onClick={start}>
              <Play className="h-4 w-4" /> Start mock ({Math.min(count, pool.length)} questions)
            </button>
            <span className="text-xs text-slate-500">
              {pool.length} questions in the selected pool · +{correct} / {wrong}
            </span>
          </div>
        </Card>

        <div className="space-y-3">
          <Stat label="Question pool" value={pool.length} note="matches your current selection" />
          <Card className="p-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
              <Info className="h-4 w-4" /> CBT rules
            </div>
            <ul className="space-y-1">
              <li>• Countdown timer with automatic submission.</li>
              <li>• Save & Next, Mark for Review, Clear Response.</li>
              <li>• Question palette with answered / marked states.</li>
              <li>• Mock answers never touch your practice attempts.</li>
            </ul>
          </Card>
        </div>
      </div>

      <section>
        <SectionTitle title="Mock history" subtitle={`${history.length} completed test${history.length === 1 ? '' : 's'}`} />
        {history.length === 0 ? (
          <Card className="p-6 text-sm text-slate-500">No completed mocks yet.</Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {history.map((m) => {
              const attempted = Object.keys(m.answers ?? {}).length;
              return (
                <Card key={m.id} className="flex items-center gap-3 p-4">
                  <button className="min-w-0 flex-1 text-left" onClick={() => navigate(`/mock/result/${m.id}`)}>
                    <div className="truncate font-semibold">{m.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {new Date(m.startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ·{' '}
                      {m.questionIds.length} Qs · {attempted} attempted
                    </div>
                  </button>
                  <div className="text-right">
                    <div className="text-lg font-bold tabular-nums">{m.score}</div>
                    <Badge tone={m.correctCount && m.correctCount / m.questionIds.length >= 0.5 ? 'green' : 'amber'}>
                      {m.correctCount}/{m.questionIds.length}
                    </Badge>
                  </div>
                  <button
                    className="btn-ghost !p-2"
                    aria-label="Delete mock"
                    onClick={async () => {
                      if (confirm('Delete this mock result?')) await db.mocks.delete(m.id!);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
