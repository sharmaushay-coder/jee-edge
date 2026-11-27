import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Layers,
  Shuffle,
  Sparkles,
  Target,
  CheckSquare,
  XCircle,
} from 'lucide-react';
import { db } from '../lib/db';
import { BANK, SUBJECT_COLOR, SUBJECT_NAME, chaptersOf, setsOf } from '../lib/bank';
import { pct } from '../lib/scoring';
import { Badge, Card, Modal, Progress, SectionTitle } from '../components/ui';
import type { SubjectKey } from '../lib/types';

const SUBJECTS = BANK.subjects;

export default function Practice() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const subject = (params.get('subject') as SubjectKey) || 'physics';
  const [tab, setTab] = useState<'chapters' | 'sets' | 'modes'>('chapters');
  const attempts = useLiveQuery(() => db.attempts.toArray(), []);
  const [customOpen, setCustomOpen] = useState(false);
  const [customSubject, setCustomSubject] = useState<SubjectKey>(subject);
  const [customChapters, setCustomChapters] = useState<string[]>([]);

  const attemptMap = useMemo(() => new Map((attempts ?? []).map((a) => [a.questionId, a])), [attempts]);

  const chapterStats = (subj: SubjectKey, chapter: string) => {
    const list = (attempts ?? []).filter((a) => a.subject === subj && a.chapter === chapter);
    const correct = list.filter((a) => a.lastCorrect).length;
    return { attempted: list.length, correct, accuracy: pct(correct, list.length) };
  };

  const meta = SUBJECTS.find((s) => s.key === subject)!;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <button
            key={s.key}
            onClick={() => setParams({ subject: s.key })}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              subject === s.key
                ? 'border-transparent text-white shadow-lg'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
            }`}
            style={subject === s.key ? { background: SUBJECT_COLOR[s.key] } : undefined}
          >
            {s.name}
            <span className="ml-2 text-xs opacity-80">{s.total}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
        {(
          [
            ['chapters', 'Chapters', BookOpen],
            ['sets', 'Question sets', Layers],
            ['modes', 'Practice modes', Target],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              tab === id ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'chapters' && (
        <section>
          <SectionTitle
            title={`${meta.name} chapters`}
            subtitle={`${meta.chapters.length} chapters · ${meta.total} questions · mapped from the source PDFs`}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {meta.chapters.map((c) => {
              const st = chapterStats(subject, c.name);
              return (
                <Link
                  key={c.name}
                  to={`/session?subject=${subject}&chapter=${encodeURIComponent(c.name)}&mode=chapter`}
                  className="card card-hover p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{c.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{c.count} questions</span>
                        {c.branch && <Badge>{c.branch}</Badge>}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>{st.attempted} attempted</span>
                    <span className={st.attempted ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                      {st.attempted ? `${st.accuracy}% accuracy` : 'not started'}
                    </span>
                  </div>
                  <Progress className="mt-2" value={pct(st.attempted, c.count)} />
                  <div className="mt-2 text-[11px] text-slate-400">{pct(st.attempted, c.count)}% completed</div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'sets' && (
        <section>
          <SectionTitle title={`${meta.name} · 12 sets`} subtitle="Original QRP sets, preserved with their question numbers" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {setsOf(subject).map((s) => (
              <Link
                key={s.setNo}
                to={`/session?subject=${subject}&set=${s.setNo}&mode=set`}
                className="card card-hover p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">QRP {String(s.setNo).padStart(2, '0')}</span>
                  <Badge tone="indigo">{s.count} Qs</Badge>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {s.chapters.map((c) => (
                    <li key={c} className="truncate">
                      • {c}
                    </li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
        </section>
      )}

      {tab === 'modes' && (
        <section>
          <SectionTitle title="Practice modes" subtitle="Every mode draws from the same 2,340-question bank" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <ModeCard
              icon={<Shuffle className="h-5 w-5" />}
              title="Random 20"
              body="Mixed subjects, instant variety."
              onClick={() => navigate('/session?mode=random&limit=20')}
            />
            <ModeCard
              icon={<Target className="h-5 w-5" />}
              title="Unattempted"
              body={`${meta.name} questions you have not touched yet.`}
              onClick={() => navigate(`/session?subject=${subject}&mode=unattempted&limit=30`)}
            />
            <ModeCard
              icon={<XCircle className="h-5 w-5" />}
              title="Incorrect only"
              body={`${meta.name} questions you last got wrong.`}
              onClick={() => navigate(`/session?subject=${subject}&mode=incorrect`)}
            />
            <ModeCard
              icon={<Bookmark className="h-5 w-5" />}
              title="Bookmarked"
              body="Your saved questions across all subjects."
              onClick={() => navigate('/session?mode=bookmarked')}
            />
            <ModeCard
              icon={<CheckSquare className="h-5 w-5" />}
              title="Custom chapters"
              body="Combine chapters from one subject into one session."
              onClick={() => {
                setCustomSubject(subject);
                setCustomChapters([]);
                setCustomOpen(true);
              }}
            />
            <ModeCard
              icon={<Sparkles className="h-5 w-5" />}
              title="Set-wise"
              body="Jump straight into an original 50–80 question set."
              onClick={() => setTab('sets')}
            />
          </div>
        </section>
      )}

      <Modal open={customOpen} onClose={() => setCustomOpen(false)} title="Custom practice" wide>
        <div className="mb-3 flex gap-2">
          {SUBJECTS.map((s) => (
            <button
              key={s.key}
              className={`btn !px-3 !py-1.5 !text-xs ${customSubject === s.key ? 'bg-indigo-600 text-white' : 'btn-ghost'}`}
              onClick={() => {
                setCustomSubject(s.key);
                setCustomChapters([]);
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="grid max-h-72 gap-2 overflow-auto sm:grid-cols-2">
          {chaptersOf(customSubject).map((c) => {
            const on = customChapters.includes(c.name);
            return (
              <button
                key={c.name}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm ${
                  on ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-white/10'
                }`}
                onClick={() =>
                  setCustomChapters((prev) => (on ? prev.filter((x) => x !== c.name) : [...prev, c.name]))
                }
              >
                <span className="truncate">{c.name}</span>
                <span className="text-xs text-slate-500">{c.count}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            {customChapters.length} chapters ·{' '}
            {chaptersOf(customSubject)
              .filter((c) => customChapters.includes(c.name))
              .reduce((s, c) => s + c.count, 0)}{' '}
            questions
          </span>
          <button
            className="btn-primary"
            disabled={!customChapters.length}
            onClick={() => {
              const pairs = customChapters.map((c) => `${customSubject}::${c}`).join('||');
              setCustomOpen(false);
              navigate(`/session?chapters=${encodeURIComponent(pairs)}&mode=custom`);
            }}
          >
            Start custom practice
          </button>
        </div>
      </Modal>
    </div>
  );
}

function ModeCard({
  icon,
  title,
  body,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  onClick: () => void;
}) {
  return (
    <Card className="card-hover flex flex-col p-4">
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
        {icon}
      </div>
      <div className="font-semibold">{title}</div>
      <p className="mt-1 flex-1 text-xs text-slate-500 dark:text-slate-400">{body}</p>
      <button className="btn-soft mt-3 !py-2" onClick={onClick}>
        Start <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </Card>
  );
}
