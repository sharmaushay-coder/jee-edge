import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Flame, Target, Timer, TrendingUp, BookMarked, AlertTriangle } from 'lucide-react';
import { db } from '../lib/db';
import { BANK, QUESTIONS, SUBJECT_COLOR, SUBJECT_NAME } from '../lib/bank';
import { computeStreak, pct } from '../lib/scoring';
import { Card, Progress, SectionTitle, Stat, Badge } from '../components/ui';
import type { SubjectKey } from '../lib/types';

export default function Dashboard() {
  const navigate = useNavigate();
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const events = useLiveQuery(() => db.events.orderBy('at').toArray(), []);
  const mocks = useLiveQuery(() => db.mocks.orderBy('startedAt').reverse().toArray(), []);
  const bookmarks = useLiveQuery(() => db.bookmarks.count(), []);

  const stats = useMemo(() => {
    const a = attempts ?? [];
    const ev = events ?? [];
    const correct = a.filter((x) => x.lastCorrect).length;
    const attempted = a.length;
    const streak = computeStreak(ev);
    const days = [...Array(14)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toDateString();
      const dayEvents = ev.filter((e) => new Date(e.at).toDateString() === key);
      return {
        day: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        attempts: dayEvents.length,
        correct: dayEvents.filter((e) => e.correct).length,
      };
    });
    const chapterMap = new Map<string, { subject: SubjectKey; chapter: string; attempted: number; correct: number }>();
    for (const x of a) {
      const key = `${x.subject}|${x.chapter}`;
      const row = chapterMap.get(key) ?? { subject: x.subject, chapter: x.chapter, attempted: 0, correct: 0 };
      row.attempted += 1;
      row.correct += x.lastCorrect ? 1 : 0;
      chapterMap.set(key, row);
    }
    const weak = [...chapterMap.values()]
      .filter((c) => c.attempted >= 3)
      .map((c) => ({ ...c, accuracy: pct(c.correct, c.attempted) }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5);
    const last = [...a].sort((x, y) => y.lastAt - x.lastAt)[0];
    return { attempted, correct, accuracy: pct(correct, attempted), streak, days, weak, last, events: ev };
  }, [attempts, events]);

  const recentMocks = (mocks ?? []).filter((m) => m.status === 'done').slice(0, 3);
  const loading = !attempts || !events || !mocks;

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="indigo">JEE Main · CBT practice</Badge>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {stats.attempted === 0 ? 'Your 2,340-question bank is ready.' : 'Keep the edge sharp.'}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              {stats.attempted === 0
                ? 'Start with a chapter, a set, or a full mock. Everything is saved on this device — no login, no server.'
                : `${stats.attempted} questions attempted with ${stats.accuracy}% accuracy. ${stats.streak}-day streak.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => navigate('/practice')}>
              Start practising <ArrowRight className="h-4 w-4" />
            </button>
            <button className="btn-ghost" onClick={() => navigate('/mock')}>
              <Timer className="h-4 w-4" /> Mock test
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Questions" value={QUESTIONS.length.toLocaleString()} note="36 sets · 3 subjects" />
        <Stat label="Attempted" value={stats.attempted} note={`${pct(stats.attempted, QUESTIONS.length)}% of bank`} />
        <Stat label="Accuracy" value={`${stats.accuracy}%`} note={`${stats.correct} correct`} accent="text-emerald-600 dark:text-emerald-400" />
        <Stat
          label="Streak"
          value={
            <span className="flex items-center gap-1.5">
              {stats.streak} <Flame className="h-6 w-6 text-amber-500" />
            </span>
          }
          note="consecutive days"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitle title="Last 14 days" subtitle="Attempts and correct answers" />
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.days} margin={{ left: -22, right: 6, top: 6 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} axisLine={false} interval={2} />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#0d1526', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="attempts" stroke="#6366f1" strokeWidth={2} fill="url(#g1)" />
                <Area type="monotone" dataKey="correct" stroke="#10b981" strokeWidth={2} fill="url(#g2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle title="Continue" subtitle={stats.last ? 'Pick up where you left off' : 'Suggested start'} />
          {stats.last ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/[.03]">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{SUBJECT_NAME[stats.last.subject]}</div>
                <div className="mt-0.5 font-semibold">{stats.last.chapter}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {stats.last.count} attempt{stats.last.count === 1 ? '' : 's'} · {stats.last.lastCorrect ? 'last correct' : 'last incorrect'}
                </div>
              </div>
              <button
                className="btn-primary w-full"
                onClick={() =>
                  navigate(`/session?subject=${stats.last!.subject}&chapter=${encodeURIComponent(stats.last!.chapter)}&mode=chapter`)
                }
              >
                Continue chapter <ArrowRight className="h-4 w-4" />
              </button>
              <Link to="/revision" className="btn-ghost w-full">
                <BookMarked className="h-4 w-4" /> Revise mistakes ({stats.weak.reduce((s, c) => s + c.attempted, 0)})
              </Link>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
              <p>No attempts yet. Start with Physics → Mathematics in Physics, or take a 20-question random set.</p>
              <button className="btn-primary w-full" onClick={() => navigate('/practice')}>
                Browse chapters <ArrowRight className="h-4 w-4" />
              </button>
              <button className="btn-ghost w-full" onClick={() => navigate('/session?mode=random&limit=20')}>
                <Target className="h-4 w-4" /> 20 random questions
              </button>
            </div>
          )}
        </Card>
      </div>

      <section>
        <SectionTitle
          title="Subjects"
          subtitle="Chapter-level progress from your real attempts"
          right={
            <Link to="/practice" className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">
              Open practice →
            </Link>
          }
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {BANK.subjects.map((s) => {
            const list = (attempts ?? []).filter((a) => a.subject === s.key);
            const correct = list.filter((a) => a.lastCorrect).length;
            return (
              <Link
                key={s.key}
                to={`/practice?subject=${s.key}`}
                className="card card-hover p-4"
                style={{ borderTopColor: SUBJECT_COLOR[s.key], borderTopWidth: 3 }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs text-slate-500">{s.chapters.length} chapters</span>
                </div>
                <div className="mt-2 text-2xl font-bold tabular-nums">{s.total}</div>
                <div className="text-xs text-slate-500">questions in {s.sets.length} sets</div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>{list.length} attempted</span>
                  <span>{pct(correct, list.length)}% accuracy</span>
                </div>
                <Progress className="mt-2" value={pct(list.length, s.total)} />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle title="Weak chapters" subtitle="Minimum 3 attempts · lowest accuracy first" />
          {stats.weak.length === 0 ? (
            <p className="text-sm text-slate-500">Attempt a few questions to reveal weak areas.</p>
          ) : (
            <div className="space-y-3">
              {stats.weak.map((c) => (
                <Link
                  key={`${c.subject}|${c.chapter}`}
                  to={`/session?subject=${c.subject}&chapter=${encodeURIComponent(c.chapter)}&mode=chapter`}
                  className="block rounded-xl border border-slate-200 p-3 transition hover:border-indigo-400 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{c.chapter}</span>
                    <span className="shrink-0 text-xs font-semibold text-rose-500">{c.accuracy}%</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{SUBJECT_NAME[c.subject]}</span>
                    <span>
                      {c.correct}/{c.attempted} correct
                    </span>
                  </div>
                  <Progress className="mt-2" value={c.accuracy} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionTitle title="Recent mock tests" subtitle={`${bookmarks ?? 0} bookmarked questions`} />
          {loading ? (
            <p className="text-sm text-slate-500">Loading…</p>
          ) : recentMocks.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-500">No completed mocks yet. A full CBT mock is the best reality check.</p>
              <button className="btn-primary" onClick={() => navigate('/mock')}>
                <Timer className="h-4 w-4" /> Start a mock
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentMocks.map((m) => (
                <button
                  key={m.id}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-sm transition hover:border-indigo-400 dark:border-white/10"
                  onClick={() => navigate(`/mock/result/${m.id}`)}
                >
                  <div>
                    <div className="font-medium">{m.title}</div>
                    <div className="text-xs text-slate-500">
                      {new Date(m.submittedAt ?? m.startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ·{' '}
                      {m.questionIds.length} questions
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{m.score}</div>
                    <div className="text-xs text-slate-500">
                      {m.correctCount}/{m.questionIds.length} correct
                    </div>
                  </div>
                </button>
              ))}
              <button className="btn-ghost mt-1 w-full" onClick={() => navigate('/mock')}>
                All mock tests <TrendingUp className="h-4 w-4" />
              </button>
            </div>
          )}
        </Card>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        Chapter labels are inferred from the source PDFs' syllabus and question order. Questions marked “needs review” have
        low-confidence mapping — see the extraction report.
      </div>
    </div>
  );
}
