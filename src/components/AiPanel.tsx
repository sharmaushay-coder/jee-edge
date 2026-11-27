import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { AlertTriangle, ArrowUp, KeyRound, Lightbulb, ListChecks, Loader2, Repeat2, Sparkles } from 'lucide-react';
import type { Question } from '../lib/types';
import {
  askAI,
  buildQuestionChatPrompt,
  buildQuestionPrompt,
  getConfig,
  hasAiKey,
} from '../lib/gemini';
import { Badge, Modal } from './ui';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  meta?: string;
}

export function AiPanel({ q, open, onClose }: { q: Question; open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const config = getConfig();
  const configured = hasAiKey(config);

  useEffect(() => {
    if (!open) {
      setMessages([]);
      setInput('');
      setError('');
      setLoading(false);
    }
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, loading, error]);

  const run = async (prompt: string, label: string, history: Msg[]) => {
    setLoading(true);
    setError('');
    setMessages((m) => [...m, { role: 'user', text: label }]);
    try {
      const res = await askAI(prompt, config);
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: res.text, meta: `${res.provider} · ${res.model}` },
      ]);
    } catch (err: any) {
      setError(err?.message ?? 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const quick = (kind: 'explain' | 'hint' | 'wrong-options' | 'similar') => {
    if (loading) return;
    const labels = {
      explain: 'Full step-by-step solution',
      hint: 'Give me a hint',
      'wrong-options': 'Why are the other options wrong?',
      similar: 'Give me a similar question',
    };
    void run(buildQuestionPrompt(kind, q), labels[kind], messages);
  };

  const ask = () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    void run(buildQuestionChatPrompt(q, messages, text), text, messages);
  };

  return (
    <Modal open={open} onClose={onClose} title="Ask AI about this question" wide>
      {!configured ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <div className="flex items-center gap-2 font-semibold">
            <KeyRound className="h-4 w-4" /> Add an API key first
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            Open the AI Assistant tab to add a Google Gemini or ChatGPT (OpenAI) key. The rest of JEE Edge works fully
            without it, including offline practice.
          </p>
          <Link to="/ai" onClick={onClose} className="btn-primary">
            <Sparkles className="h-4 w-4" /> Open AI Assistant
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="indigo">{config.provider === 'openai' ? 'ChatGPT' : 'Gemini'}</Badge>
            <span className="text-xs text-slate-500">
              Set {q.setNo} · Q{q.qNo} · {q.chapter}
            </span>
            <Link to="/ai" className="ml-auto text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              Change keys
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-soft !px-3 !py-1.5 !text-xs" onClick={() => quick('explain')} disabled={loading}>
              <ListChecks className="h-3.5 w-3.5" /> Full solution
            </button>
            <button className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => quick('hint')} disabled={loading}>
              <Lightbulb className="h-3.5 w-3.5" /> Hint only
            </button>
            <button className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => quick('wrong-options')} disabled={loading}>
              Why others are wrong
            </button>
            <button className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => quick('similar')} disabled={loading}>
              <Repeat2 className="h-3.5 w-3.5" /> Similar question
            </button>
          </div>

          <div className="mt-3 min-h-48 max-h-[48vh] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[.03]">
            {messages.length === 0 && !loading && (
              <div className="flex h-40 flex-col items-center justify-center gap-1 text-center text-sm text-slate-500">
                <Sparkles className="h-5 w-5 text-violet-500" />
                <p>Generate a solution or ask anything about this question.</p>
                <p className="text-xs">Example: “Why is the answer not (c)?” or “What formula is used in step 2?”</p>
              </div>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-2 text-sm text-white">
                  {m.text}
                </div>
              ) : (
                <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#101a2e]">
                  <div className="prose-ai">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{m.text}</ReactMarkdown>
                  </div>
                  {m.meta && <div className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{m.meta}</div>}
                </div>
              ),
            )}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </div>
            )}
            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">AI request failed</div>
                  <div className="mt-1 break-words text-xs">{error}</div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="mt-3 flex items-end gap-2">
            <textarea
              className="input min-h-11 resize-none"
              rows={1}
              placeholder="Ask anything about this question…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  ask();
                }
              }}
            />
            <button className="btn-primary !px-3 !py-2.5" onClick={ask} disabled={loading || !input.trim()} aria-label="Send">
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            AI can be wrong — verify against the original solution. Keys stay in this browser.
          </p>
        </>
      )}
    </Modal>
  );
}
