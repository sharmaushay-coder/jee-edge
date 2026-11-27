import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  FileText,
  Flag,
  Sparkles,
  StickyNote,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  RotateCcw,
} from 'lucide-react';
import type { Question } from '../lib/types';
import { PdfCrop } from '../lib/pdf';
import { isCorrect } from '../lib/scoring';
import { Badge, Modal } from './ui';
import { AiPanel } from './AiPanel';

export interface PlayerProps {
  q: Question;
  index: number;
  total: number;
  value: string;
  onChange: (v: string) => void;
  /** Practice mode: answer has been evaluated. */
  checked?: boolean;
  /** Review mode: always show the correct answer. */
  review?: boolean;
  /** Mock mode: no feedback and no practice tools. */
  mock?: boolean;
  locked?: boolean;
  marked?: boolean;
  onMark?: () => void;
  bookmarked?: boolean;
  onBookmark?: () => void;
  note?: string;
  onNote?: (text: string) => void;
  onCheck?: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  onOpenPdf: () => void;
  timeLabel?: string;
}

export function QuestionPlayer(props: PlayerProps) {
  const { q, value, onChange, checked, review, mock, locked, onOpenPdf, index, total } = props;
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(props.note ?? '');
  const [aiOpen, setAiOpen] = useState(false);
  const showFeedback = Boolean(review || checked);
  const correct = isCorrect(q, value);
  const answered = value !== '';

  useEffect(() => setNoteDraft(props.note ?? ''), [props.note, q.id]);

  const optionClass = (k: string) => {
    if (!showFeedback) return value === k ? 'opt opt-selected' : 'opt';
    if (k === q.answer) return 'opt opt-correct';
    if (value === k && k !== q.answer) return 'opt opt-wrong';
    return 'opt opacity-70';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="indigo">{q.subjectName}</Badge>
        <Badge>{q.chapter}</Badge>
        <Badge>
          Set {String(q.setNo).padStart(2, '0')} · Q{q.qNo}
        </Badge>
        {q.answerType === 'numerical' && <Badge tone="amber">Numerical</Badge>}
        {q.needsVerification && <Badge tone="red">Chapter needs review</Badge>}
        <div className="ml-auto flex items-center gap-1">
          {!mock && (
            <>
              <button
                className="btn-ghost !p-2"
                title={props.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                onClick={props.onBookmark}
              >
                {props.bookmarked ? <BookmarkCheck className="h-4 w-4 text-indigo-500" /> : <Bookmark className="h-4 w-4" />}
              </button>
              <button className="btn-ghost !p-2" title="Personal note" onClick={() => setNoteOpen(true)}>
                <StickyNote className={`h-4 w-4 ${props.note ? 'text-amber-500' : ''}`} />
              </button>
              <button className="btn-ghost !p-2" title="AI explanation" onClick={() => setAiOpen(true)}>
                <Sparkles className="h-4 w-4 text-violet-500" />
              </button>
            </>
          )}
          {mock && props.onMark && (
            <button
              className={props.marked ? 'btn bg-amber-500 !px-3 !py-2 text-white' : 'btn-ghost !px-3 !py-2'}
              onClick={props.onMark}
            >
              <Flag className="h-4 w-4" /> {props.marked ? 'Marked' : 'Mark for review'}
            </button>
          )}
          <button className="btn-ghost !p-2" title="Open original PDF page" onClick={onOpenPdf}>
            <FileText className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
          <span>
            Question {index + 1} of {total}
          </span>
          <span className="flex items-center gap-3">
            {props.timeLabel && <span className="tabular-nums">{props.timeLabel}</span>}
            <span>PDF p. {q.page}</span>
          </span>
        </div>
        <div className="bg-slate-50 p-3 dark:bg-black/20 sm:p-5">
          <PdfCrop subject={q.subject} segments={q.segments} />
        </div>
      </div>

      <div className="card p-4 sm:p-5">
        <div className="label mb-3">{q.answerType === 'numerical' ? 'Your answer (numerical value)' : 'Choose one option'}</div>
        {q.answerType === 'numerical' ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              className="input max-w-xs text-lg font-semibold tabular-nums"
              inputMode="decimal"
              placeholder="e.g. 12 or -0.5"
              value={value}
              disabled={locked || showFeedback}
              onChange={(e) => onChange(e.target.value.replace(/[^0-9.\-]/g, ''))}
            />
            <span className="text-xs text-slate-500">Tolerance ±0.01 (or 0.1% for large values)</span>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {['a', 'b', 'c', 'd'].map((k) => {
              const opt = q.options.find((o) => o.k === k);
              return (
                <button
                  key={k}
                  className={optionClass(k)}
                  disabled={locked || showFeedback}
                  onClick={() => onChange(k)}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/30 text-xs font-bold uppercase">
                    {k}
                  </span>
                  <span className="line-clamp-2 text-slate-700 dark:text-slate-200">
                    {opt?.t || `Option (${k})`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {showFeedback && (
          <div
            className={`mt-4 flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm ${
              correct
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
            }`}
          >
            {correct ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
            <span className="font-semibold">{correct ? 'Correct' : answered ? 'Incorrect' : 'Not attempted'}</span>
            <span className="opacity-80">
              Correct answer: <strong className="uppercase">{q.answer}</strong>
            </span>
            <span className="ml-auto text-xs opacity-70">
              {q.chapterConfidence === 'low' ? 'Chapter mapping flagged for verification' : ''}
            </span>
          </div>
        )}

        {!mock && !review && !checked && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-primary" disabled={!answered} onClick={props.onCheck}>
              <Send className="h-4 w-4" /> Check answer
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                onChange('');
              }}
            >
              <RotateCcw className="h-4 w-4" /> Clear
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <button className="btn-ghost" onClick={props.onPrev} disabled={props.index === 0}>
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="text-xs text-slate-500">{props.note ? 'Note saved' : ''}</span>
          <button className="btn-ghost" onClick={props.onNext} disabled={props.index >= props.total - 1}>
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Personal note">
        <textarea
          className="input min-h-40"
          placeholder="Your shortcut, mistake pattern, or formula reminder…"
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
        />
        <div className="mt-3 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setNoteOpen(false)}>
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              props.onNote?.(noteDraft);
              setNoteOpen(false);
            }}
          >
            Save note
          </button>
        </div>
      </Modal>

      <AiPanel q={q} open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
