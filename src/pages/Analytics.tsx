import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { db } from '../lib/db';
import { BANK, QUESTIONS, SUBJECT_COLOR, SUBJECT_NAME } from '../lib/bank';
import { pct } from '../lib/scoring';
import { Badge, Card, Progress, SectionTitle, Stat } from '../components/ui';
import type { SubjectKey } from '../lib/types';

export default function Analytics() {
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const events = useLiveQuery(() => db.events.toArray(), []);
  const mocks = useLiveQuery(() => db.mocks.toArray(), []);
  const [subject, setSubject] = useState<SubjectKey | 'all'>('all');

  const data = useMemo(() => {
    const a = attempts ?? [];
    const ev = events ?? [];
    const filtered = subject === 'all' ? a : a.filter((x) => x.subject === subject);
    const correct = filtered.filter((x) => x.lastCorrect).length;
    const chapters = new Map<string, { subject: SubjectKey; chapter: string; total: number; attempted: number; correct: number; time: number }>();
    for (const s of BANK.subjects) {
      for (const c of s.chapters) {
        chapters.set(`${s.key}|${c.name}`, { subject: s.key, chapter: c.name, total: c.count, attempted: 0, correct: 0, time: 0 });
      }
    }
    for (const x of filtered) {
      const row = chapters.get(`${x.subject}|${x.chapter}`);
      if (!row) continue;
      row.attempted++;
      row.correct += x.lastCorrect ? 1 : 0;
      row.time += x.timeSpent;
    }
    const chapterRows = [...chapters.values()]
      .filter((c) => subject === 'all' || c.subject === subject)
      .map((c) => ({ ...c, accuracy: pct(c.correct, c.attempted), completion: pct(c.attempted, c.total) }));
    const weak = chapterRows.filter((c) => c.attempted >= 3).sort((a, b) => a.accuracy - b.accuracy).slice(0, 6);
    const strong = chapterRows.filter((c) => c.attempted >= 3).sort((a, b) => b.accuracy - a.accuracy).slice(0, 6);
    const repeated = a
      .filter((x) => x.count >= 2 && x.correctCount === 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    const days = [...Array(30)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const key = d.toDateString();
      const list = ev.filter((e) => new Date(e.at).toDateString() === key);
      return {
        day: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        attempts: list.length,
        accuracy: list.length ? Math.round((list.filter((e) => e.correct).length / list.length) * 100) : 0,
      };
    });
    const subjectRows = BANK.subjects.map((s) => {
      const list = a.filter((x) => x.subject === s.key);
      return {
        name: s.name,
        accuracy: pct(list.filter((x) => x.lastCorrect).length, list.length),
        attempted: list.length,
        total: s.total,
        fill: SUBJECT_COLOR[s.key],
      };
    });
    const totalTime = filtered.reduce((s, x) => s + x.timeSpent, 0);
    return {
      attempted: filtered.length,
      correct,
      accuracy: pct(correct, filtered.length),
      totalTime,
      avgTime: filtered.length ? Math.round(totalTime / filtered.length) : 0,
      chapterRows,
      weak,
      strong,
      repeated,
      days,
      subjectRows,
      mockCount: (mocks ?? []).filter((m) => m.status === 'done').length,
    };
  }, [attempts, events, mocks, subject]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
          {(['all', 'physics', 'chemistry', 'mathematics'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSubject(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                subject === s ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {s === 'all' ? 'All subjects' : SUBJECT_NAME[s]}
            </button>
          ))}
        </div>
        <Badge tone="indigo">{QUESTIONS.length} question bank</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Attempted" value={data.attempted} note={`${pct(data.attempted, subject === 'all' ? QUESTIONS.length : BANK.subjects.find((s) => s.key === subject)!.total)}% of bank`} />
        <Stat label="Accuracy" value={`${data.accuracy}%`} accent="text-emerald-600 dark:text-emerald-400" note={`${data.correct} correct`} />
        <Stat label="Avg time / question" value={`${data.avgTime}s`} note={`${Math.round(data.totalTime / 60)} min total`} />
        <Stat label="Mocks completed" value={data.mockCount} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle title="Accuracy by subject" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subjectRows} margin={{ left: -24, right: 6, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0d1526', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="accuracy" radius={[8, 8, 0, 0]}>
                  {data.subjectRows.map((row) => (
                    <Cell key={row.name} fill={row.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle title="30-day accuracy trend" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.days} margin={{ left: -24, right: 6, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.2)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 9 }} stroke="#94a3b8" tickLine={false} axisLine={false} interval={5} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0d1526', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle title="Weakest chapters" subtitle="Minimum 3 attempts" />
          {data.weak.length === 0 ? (
            <p className="text-sm text-slate-500">Not enough attempts yet.</p>
          ) : (
            <div className="space-y-3">
              {data.weak.map((c) => (
                <div key={`${c.subject}|${c.chapter}`}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <TrendingDown className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <span className="truncate">{c.chapter}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-rose-500">{c.accuracy}%</span>
                  </div>
                  <Progress className="mt-1" value={c.accuracy} />
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5">
          <SectionTitle title="Strongest chapters" subtitle="Minimum 3 attempts" />
          {data.strong.length === 0 ? (
            <p className="text-sm text-slate-500">Not enough attempts yet.</p>
          ) : (
            <div className="space-y-3">
              {data.strong.map((c) => (
                <div key={`${c.subject}|${c.chapter}`}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span className="truncate">{c.chapter}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-emerald-600">{c.accuracy}%</span>
                  </div>
                  <Progress className="mt-1" value={c.accuracy} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <SectionTitle title="Chapter performance" subtitle="Every chapter in the bank, with your real progress" />
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-[#0d1526]">
              <tr>
                <th className="py-2">Chapter</th>
                <th className="py-2">Subject</th>
                <th className="py-2 text-right">Attempted</th>
                <th className="py-2 text-right">Accuracy</th>
                <th className="py-2 text-right">Completion</th>
              </tr>
            </thead>
            <tbody>
              {data.chapterRows.map((c) => (
                <tr key={`${c.subject}|${c.chapter}`} className="border-t border-slate-100 dark:border-white/5">
                  <td className="max-w-56 truncate py-2 pr-2">{c.chapter}</td>
                  <td className="py-2 text-xs text-slate-500">{SUBJECT_NAME[c.subject]}</td>
                  <td className="py-2 text-right tabular-nums">
                    {c.attempted}/{c.total}
                  </td>
                  <td className={`py-2 text-right tabular-nums ${c.attempted ? (c.accuracy >= 60 ? 'text-emerald-600' : 'text-rose-500') : 'text-slate-400'}`}>
                    {c.attempted ? `${c.accuracy}%` : '—'}
                  </td>
                  <td className="py-2 text-right tabular-nums text-slate-500">{c.completion}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Repeatedly incorrect" subtitle="Questions you have never got right in 2+ attempts" />
        {data.repeated.length === 0 ? (
          <p className="text-sm text-slate-500">None yet — keep practising.</p>
        ) : (
          <div className="space-y-2">
            {data.repeated.map((x) => (
              <a
                key={x.questionId}
                href={`#/session?ids=${x.questionId}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm hover:border-indigo-400 dark:border-white/10"
              >
                <span className="truncate">{x.chapter}</span>
                <span className="shrink-0 text-xs text-rose-500">
                  {x.count} attempts · 0 correct
                </span>
              </a>
            ))}
          </div>
        )}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        Analytics include practice attempts only. Mock answers are stored separately inside each mock test.
      </div>
    </div>
  );
}
