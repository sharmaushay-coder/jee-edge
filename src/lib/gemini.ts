/**
 * AI provider layer: Google Gemini and OpenAI (ChatGPT).
 * Keys live only in this browser's localStorage and are sent directly to the
 * provider you choose. No server, no key in the bundle.
 */

export type AiProvider = 'gemini' | 'openai';

export interface AiConfig {
  provider: AiProvider;
  geminiPrimary: string;
  geminiBackup: string;
  openaiKey: string;
  openaiModel: string;
}

const STORE = 'jee-ai-config';

const DEFAULTS: AiConfig = {
  provider: 'gemini',
  geminiPrimary: '',
  geminiBackup: '',
  openaiKey: '',
  openaiModel: 'gpt-4o-mini',
};

export function getConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(STORE);
    const parsed = raw ? (JSON.parse(raw) as Partial<AiConfig>) : {};
    // migrate keys saved by the earlier Gemini-only build
    const legacyPrimary = localStorage.getItem('jee-gemini-primary') ?? '';
    const legacyBackup = localStorage.getItem('jee-gemini-backup') ?? '';
    return {
      ...DEFAULTS,
      ...parsed,
      geminiPrimary: parsed.geminiPrimary || legacyPrimary,
      geminiBackup: parsed.geminiBackup || legacyBackup,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveConfig(config: AiConfig) {
  localStorage.setItem(
    STORE,
    JSON.stringify({
      ...config,
      geminiPrimary: config.geminiPrimary.trim(),
      geminiBackup: config.geminiBackup.trim(),
      openaiKey: config.openaiKey.trim(),
      openaiModel: config.openaiModel.trim() || DEFAULTS.openaiModel,
    }),
  );
}

export function hasAiKey(config = getConfig()): boolean {
  return Boolean(config.geminiPrimary || config.geminiBackup || config.openaiKey);
}

/** Backwards-compatible helpers used by older components. */
export interface GeminiKeys {
  primary: string;
  backup: string;
}
export function getKeys(): GeminiKeys {
  const c = getConfig();
  return { primary: c.geminiPrimary, backup: c.geminiBackup };
}
export function saveKeys(keys: GeminiKeys) {
  const c = getConfig();
  saveConfig({ ...c, geminiPrimary: keys.primary, geminiBackup: keys.backup });
}

const GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash'];

export interface AskResult {
  text: string;
  provider: AiProvider;
  keyUsed: 'primary' | 'backup' | 'openai';
  model: string;
}

interface Attempt {
  provider: AiProvider;
  key: string;
  label: 'primary' | 'backup' | 'openai';
  model: string;
}

function attemptsFor(config: AiConfig): Attempt[] {
  const gemini: Attempt[] = [];
  if (config.geminiPrimary.trim()) {
    gemini.push({ provider: 'gemini', key: config.geminiPrimary.trim(), label: 'primary', model: GEMINI_MODELS[0] });
  }
  if (config.geminiBackup.trim()) {
    gemini.push({ provider: 'gemini', key: config.geminiBackup.trim(), label: 'backup', model: GEMINI_MODELS[0] });
  }
  const openai: Attempt[] = config.openaiKey.trim()
    ? [
        {
          provider: 'openai',
          key: config.openaiKey.trim(),
          label: 'openai',
          model: config.openaiModel.trim() || DEFAULTS.openaiModel,
        },
      ]
    : [];
  return config.provider === 'openai' ? [...openai, ...gemini] : [...gemini, ...openai];
}

async function callGemini(key: string, model: string, prompt: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 1800 },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini ${res.status}: ${body.slice(0, 220)}`);
  }
  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? '').join('') ?? '';
  if (!text.trim()) throw new Error('Gemini returned an empty response.');
  return text;
}

async function callOpenAI(key: string, model: string, prompt: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 1800,
      messages: [
        {
          role: 'system',
          content: 'You are a concise, accurate JEE Main tutor for Physics, Chemistry and Mathematics.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenAI ${res.status}: ${body.slice(0, 220)}`);
  }
  const data = await res.json();
  const text: string = data?.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new Error('OpenAI returned an empty response.');
  return text;
}

/**
 * Sends one prompt. Tries the selected provider first (Gemini primary, then
 * Gemini backup), then falls back to the other provider if it has a key.
 */
export async function askAI(prompt: string, config = getConfig()): Promise<AskResult> {
  const attempts = attemptsFor(config);
  if (!attempts.length) {
    throw new Error('Add a Gemini or OpenAI API key in the AI Assistant tab first.');
  }
  let lastError = 'The AI request failed.';
  for (const attempt of attempts) {
    const models = attempt.provider === 'gemini' ? GEMINI_MODELS : [attempt.model];
    for (const model of models) {
      try {
        const text =
          attempt.provider === 'gemini'
            ? await callGemini(attempt.key, model, prompt)
            : await callOpenAI(attempt.key, model, prompt);
        return { text, provider: attempt.provider, keyUsed: attempt.label, model };
      } catch (err: any) {
        lastError = err?.message ?? String(err);
      }
    }
  }
  throw new Error(lastError);
}

/** Backwards-compatible Gemini-only wrapper. */
export async function askGemini(prompt: string, keys = getKeys()): Promise<AskResult> {
  return askAI(prompt, { ...getConfig(), provider: 'gemini', geminiPrimary: keys.primary, geminiBackup: keys.backup });
}

export interface QuestionContext {
  subjectName: string;
  chapter: string;
  text: string;
  answer: string;
  answerType: string;
  options: { k: string; t: string }[];
}

export function buildQuestionPrompt(
  kind: 'explain' | 'hint' | 'similar' | 'wrong-options',
  q: QuestionContext,
) {
  const base = `You are a concise JEE Main tutor. Subject: ${q.subjectName}. Chapter: ${q.chapter}.
Question (formulas may be missing because they are rendered as images; reason from the text and the stated answer):
"""
${q.text}
"""
Correct answer: ${q.answer}${q.answerType === 'numerical' ? ' (numerical value)' : ''}.
Options: ${q.options.map((o) => `(${o.k}) ${o.t || 'see question image'}`).join(' ')}`;

  if (kind === 'hint') {
    return `${base}\n\nGive ONE short hint that nudges the student toward the method WITHOUT revealing the final answer. Max 70 words.`;
  }
  if (kind === 'similar') {
    return `${base}\n\nCreate one similar JEE Main practice question with four options and the correct answer. Keep it solvable and concise. Use LaTeX for math ($...$).`;
  }
  if (kind === 'wrong-options') {
    return `${base}\n\nExplain why the correct answer is right and why EACH of the other options is wrong. Use short paragraphs and LaTeX for math ($...$).`;
  }
  return `${base}\n\nGive a complete step-by-step solution: the concept tested, the working, the final answer, and the key takeaway. Use LaTeX for math ($...$). If an exact value is not visible in the text, state the method instead of inventing numbers.`;
}

/** Prompt for a free-form doubt about the current question, with chat history. */
export function buildQuestionChatPrompt(
  q: QuestionContext,
  history: { role: 'user' | 'assistant'; text: string }[],
  question: string,
) {
  const base = buildQuestionPrompt('explain', q);
  const convo = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
    .join('\n');
  return `${base}\n\nConversation so far:\n${convo || '(none)'}\n\nStudent's new question: "${question}"\n\nAnswer this specific doubt clearly and concisely. Use LaTeX ($...$) for math.`;
}
