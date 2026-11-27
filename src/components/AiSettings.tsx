import { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { askAI, getConfig, hasAiKey, saveConfig, type AiConfig, type AiProvider } from '../lib/gemini';

export function AiSettings({ compact = false }: { compact?: boolean }) {
  const [config, setConfig] = useState<AiConfig>(getConfig());
  const [saved, setSaved] = useState('');
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (patch: Partial<AiConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
    setSaved('');
    setTest(null);
  };

  const save = () => {
    saveConfig(config);
    setSaved('Keys saved in this browser.');
  };

  const runTest = async () => {
    setTesting(true);
    setTest(null);
    try {
      saveConfig(config);
      const res = await askAI('Reply with exactly one word: ready', config);
      setTest({ ok: true, text: `Connected via ${res.provider} (${res.model}, ${res.keyUsed} key).` });
    } catch (err: any) {
      setTest({ ok: false, text: err?.message ?? 'Connection failed.' });
    } finally {
      setTesting(false);
    }
  };

  const provider = (p: AiProvider) => (
    <button
      type="button"
      onClick={() => update({ provider: p })}
      className={`btn !px-3 !py-1.5 !text-xs ${config.provider === p ? 'bg-indigo-600 text-white' : 'btn-ghost'}`}
    >
      {p === 'gemini' ? 'Google Gemini' : 'ChatGPT (OpenAI)'}
    </button>
  );

  return (
    <div className="space-y-4">
      {!compact && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Choose your provider. Gemini uses a primary key and automatically falls back to the backup key; OpenAI uses one
          key. If the selected provider fails, the other provider is tried when a key is present.
        </p>
      )}

      <div>
        <div className="label mb-2">Provider</div>
        <div className="flex flex-wrap gap-2">
          {provider('gemini')}
          {provider('openai')}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">Gemini primary key</span>
          <input
            className="input mt-1"
            type="password"
            placeholder="AIza…"
            value={config.geminiPrimary}
            onChange={(e) => update({ geminiPrimary: e.target.value })}
          />
        </label>
        <label>
          <span className="label">Gemini backup key (optional)</span>
          <input
            className="input mt-1"
            type="password"
            placeholder="AIza… used if primary fails"
            value={config.geminiBackup}
            onChange={(e) => update({ geminiBackup: e.target.value })}
          />
        </label>
        <label>
          <span className="label">OpenAI (ChatGPT) key</span>
          <input
            className="input mt-1"
            type="password"
            placeholder="sk-…"
            value={config.openaiKey}
            onChange={(e) => update({ openaiKey: e.target.value })}
          />
        </label>
        <label>
          <span className="label">OpenAI model</span>
          <input
            className="input mt-1"
            placeholder="gpt-4o-mini"
            value={config.openaiModel}
            onChange={(e) => update({ openaiModel: e.target.value })}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={save}>
          <KeyRound className="h-4 w-4" /> Save keys
        </button>
        <button className="btn-ghost" onClick={runTest} disabled={testing || !hasAiKey(config)}>
          {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Test connection
        </button>
        {saved && (
          <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> {saved}
          </span>
        )}
      </div>

      {test && (
        <div
          className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
            test.ok
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {test.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="break-words">{test.text}</span>
        </div>
      )}

      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
        Keys are stored in this browser's localStorage and sent directly to the provider. There is no server, so anyone
        with access to this browser profile could read them. Use a restricted key, never commit it to GitHub, and note
        that the assistant needs internet while the rest of JEE Edge works offline.
      </p>
    </div>
  );
}
