import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { AlertTriangle, ArrowUp, Loader2, Sparkles } from 'lucide-react';
import { askAI, getConfig, hasAiKey } from '../lib/gemini';
import { AiSettings } from '../components/AiSettings';
import { Badge, Card, SectionTitle } from '../components/ui';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  meta?: string;
}

const SUGGESTIONS = [
  "Explain Kirchhoff's laws with a quick example.",
  'Difference between SN1 and SN2 with one example each.',
  'How do I choose the right substitution for a definite integral?',
  'Give me a 5-step strategy for rotational motion problems.',
];

export default function AI() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const configured = hasAiKey(getConfig());

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, loading, error]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || loading) return;
    setInput('');
    setLoading(true);
    setError('');
    const history = messages;
    setMessages((m) => [...m, { role: 'user', text: question }]);
    const convo = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
      .join('\n');
    const prompt = `You are a concise, accurate JEE Main tutor for Physics, Chemistry and Mathematics.
Use short paragraphs and LaTeX for math ($...$).

Conversation so far:
${convo || '(none)'}

Student: ${question}`;
    try {
      const res = await askAI(prompt);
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

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <SectionTitle
          title="AI Assistant"
          subtitle="Google Gemini or ChatGPT · optional, needs internet, keys stay on this device"
          right={<Badge tone={configured ? 'green' : 'amber'}>{configured ? 'Key configured' : 'No key yet'}</Badge>}
        />
        <AiSettings />
      </Card>

      <Card className="flex flex-col p-5">
        <SectionTitle title="Ask any doubt" subtitle="Physics, Chemistry, Mathematics — free-form chat" />
        <div className="min-h-56 flex-1 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[.03]">
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-slate-500">
              <Sparkles className="h-6 w-6 text-violet-500" />
              <p>Ask a concept, a formula, a reaction, or a full doubt.</p>
              <div className="mt-2 flex max-w-xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    className="chip text-left hover:border-indigo-400"
                    onClick={() => send(s)}
                    disabled={!configured}
                  >
                    {s}
                  </button>
                ))}
              </div>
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
            placeholder={configured ? 'Ask anything…' : 'Add a key above to start chatting'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          <button className="btn-primary !px-3 !py-2.5" onClick={() => send(input)} disabled={loading || !input.trim()} aria-label="Send">
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          AI answers can be wrong. For exam-critical facts, verify with your notes or the original PDF.
        </p>
      </Card>
    </div>
  );
}
