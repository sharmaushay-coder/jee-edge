import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Download, Upload, Trash2, Moon, Sun, Database, Info, Sparkles } from 'lucide-react';
import { db, clearUserData, exportAll, importAll } from '../lib/db';
import { QUESTIONS } from '../lib/bank';
import { AiSettings } from '../components/AiSettings';
import { Badge, Card, SectionTitle } from '../components/ui';

export default function SettingsPage() {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const [msg, setMsg] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const counts = useLiveQuery(
    async () => ({
      attempts: await db.attempts.count(),
      events: await db.events.count(),
      mocks: await db.mocks.count(),
      bookmarks: await db.bookmarks.count(),
      notes: await db.notes.count(),
    }),
    [],
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('jee-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const doExport = async () => {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jee-edge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Backup downloaded.');
  };

  const doImport = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      await importAll(data);
      setMsg('Backup imported. Reload to refresh every view.');
    } catch (err: any) {
      setMsg(`Import failed: ${err?.message ?? 'invalid file'}`);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <SectionTitle title="Appearance" subtitle="Dark mode is the default for long study sessions" />
        <div className="flex items-center gap-3">
          <button className={dark ? 'btn-primary' : 'btn-ghost'} onClick={() => setDark(true)}>
            <Moon className="h-4 w-4" /> Dark
          </button>
          <button className={!dark ? 'btn-primary' : 'btn-ghost'} onClick={() => setDark(false)}>
            <Sun className="h-4 w-4" /> Light
          </button>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle
          title="AI provider & keys"
          subtitle="Gemini or ChatGPT · optional, the app works fully without it"
          right={
            <Link to="/ai" className="btn-soft !px-3 !py-1.5 !text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Open AI Assistant
            </Link>
          }
        />
        <AiSettings compact />
      </Card>

      <Card className="p-5">
        <SectionTitle title="Your data" subtitle="Everything is stored locally in IndexedDB" />
        <div className="mb-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
          {[
            ['Attempts', counts?.attempts ?? 0],
            ['Sessions', counts?.events ?? 0],
            ['Mocks', counts?.mocks ?? 0],
            ['Bookmarks', counts?.bookmarks ?? 0],
            ['Notes', counts?.notes ?? 0],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl bg-slate-100 p-3 dark:bg-white/5">
              <div className="text-xl font-bold tabular-nums">{value as number}</div>
              <div className="text-xs text-slate-500">{label}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={doExport}>
            <Download className="h-4 w-4" /> Export backup
          </button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = '';
            }}
          />
        </div>
        {msg && <p className="mt-2 text-xs text-slate-500">{msg}</p>}
        <div className="mt-5 rounded-xl border border-rose-200 p-3 dark:border-rose-500/20">
          <div className="text-sm font-semibold text-rose-600 dark:text-rose-300">Clear all progress</div>
          <p className="mt-1 text-xs text-slate-500">
            Deletes attempts, mocks, bookmarks and notes from this browser. Type DELETE to confirm. Export a backup first.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input className="input max-w-40" placeholder="DELETE" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
            <button
              className="btn-danger"
              disabled={confirmText !== 'DELETE'}
              onClick={async () => {
                await clearUserData();
                setConfirmText('');
                setMsg('All progress cleared.');
              }}
            >
              <Trash2 className="h-4 w-4" /> Clear data
            </button>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="About this build" />
        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">{QUESTIONS.length} questions</Badge>
            <Badge>36 sets</Badge>
            <Badge>3 subjects</Badge>
            <Badge tone="amber">Chapter labels inferred</Badge>
          </div>
          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Database className="mt-0.5 h-4 w-4 shrink-0" />
            Questions are bundled with the app and also mirrored into IndexedDB. Original PDFs live in{' '}
            <code>public/pdfs</code> and are rendered on demand, so formulas and diagrams stay exactly as printed.
          </p>
          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Chapter mapping is inferred from each set's syllabus and question order. Low-confidence mappings are flagged
            in the question view and counted in the extraction report.
          </p>
        </div>
      </Card>
    </div>
  );
}
