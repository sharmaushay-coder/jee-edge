import { useEffect, useRef, useState } from 'react';
import { Loader2, AlertTriangle, ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { Seg, SubjectKey } from './types';

const asset = (p: string) => new URL(p, document.baseURI).href;

let pdfjs: any = null;
let pdfjsPromise: Promise<any> | null = null;

async function getPdfjs() {
  if (pdfjs) return pdfjs;
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* @vite-ignore */ asset('vendor/pdf.min.mjs')).then((m: any) => {
      m.GlobalWorkerOptions.workerSrc = asset('vendor/pdf.worker.min.mjs');
      pdfjs = m;
      return m;
    });
  }
  return pdfjsPromise;
}

const docs = new Map<SubjectKey, Promise<any>>();

export function loadDoc(subject: SubjectKey) {
  if (!docs.has(subject)) {
    docs.set(
      subject,
      getPdfjs().then((m) =>
        // Full-file download (no range requests) so the service worker can cache
        // the whole PDF for offline use on a tablet.
        m.getDocument({
          url: asset(`pdfs/${subject}-qrps.pdf`),
          disableAutoFetch: false,
          disableRange: true,
          disableStream: true,
        }).promise,
      ),
    );
  }
  return docs.get(subject)!;
}

/** Renders the exact PDF regions occupied by one question (formulas + diagrams intact). */
export function PdfCrop({ subject, segments }: { subject: SubjectKey; segments: Seg[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const key = segments.map((s) => `${s.page}:${s.top}:${s.bottom}`).join('|');

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    (async () => {
      try {
        const doc = await loadDoc(subject);
        const host = ref.current;
        if (cancelled || !host) return;
        host.innerHTML = '';
        for (const seg of segments) {
          const page = await doc.getPage(seg.page);
          if (cancelled) return;
          const scale = 2;
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil((seg.x1 - seg.x0) * scale);
          canvas.height = Math.ceil((seg.top - seg.bottom) * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const viewport = page.getViewport({ scale: 1 });
          await page.render({
            canvasContext: ctx,
            viewport,
            transform: [
              scale,
              0,
              0,
              scale,
              -seg.x0 * scale,
              -(seg.pageHeight - seg.top) * scale,
            ],
            background: '#ffffff',
          }).promise;
          if (cancelled) return;
          host.appendChild(canvas);
        }
        setState('ready');
      } catch (err) {
        console.error('PDF render failed', err);
        if (!cancelled) setState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subject, key]);

  return (
    <div>
      {state === 'loading' && (
        <div className="flex h-56 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 dark:border-white/10">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Rendering question…
        </div>
      )}
      {state === 'error' && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            Could not render this question from the PDF. Make sure the file exists at{' '}
            <code>public/pdfs/{subject}-qrps.pdf</code> and reload.
          </div>
        </div>
      )}
      <div ref={ref} className="paper divide-y divide-slate-200" />
    </div>
  );
}

export function PdfViewer({
  subject,
  page,
  onClose,
}: {
  subject: SubjectKey;
  page: number;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(page);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const doc = await loadDoc(subject);
        if (cancelled) return;
        setPages(doc.numPages);
        const p = await doc.getPage(current);
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = '';
        const base = Math.min(1.6, (Math.min(window.innerWidth - 96, 900) / p.getViewport({ scale: 1 }).width));
        const viewport = p.getViewport({ scale: base * zoom });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no ctx');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await p.render({ canvasContext: ctx, viewport, background: '#ffffff' }).promise;
        ref.current.appendChild(canvas);
      } catch (err) {
        console.error(err);
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subject, current, zoom]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 backdrop-blur-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#0b1220] px-4 py-3 text-white">
        <span className="mr-auto text-sm font-semibold">
          {subject[0].toUpperCase() + subject.slice(1)} · Original PDF
        </span>
        <button className="btn-ghost !px-3 !py-2" onClick={() => setCurrent((c) => Math.max(1, c - 1))} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-24 text-center text-sm tabular-nums">
          Page {current} {pages ? `/ ${pages}` : ''}
        </span>
        <button className="btn-ghost !px-3 !py-2" onClick={() => setCurrent((c) => Math.min(pages || c + 1, c + 1))} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button className="btn-ghost !px-3 !py-2" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} aria-label="Zoom out">
          <ZoomOut className="h-4 w-4" />
        </button>
        <button className="btn-ghost !px-3 !py-2" onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))} aria-label="Zoom in">
          <ZoomIn className="h-4 w-4" />
        </button>
        <button className="btn-ghost !px-3 !py-2" onClick={onClose} aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4 sm:p-8">
        {error ? (
          <div className="mx-auto max-w-md rounded-xl bg-white p-6 text-center text-slate-700">
            The PDF could not be opened. Check that <code>public/pdfs/{subject}-qrps.pdf</code> exists.
          </div>
        ) : (
          <div ref={ref} className="mx-auto w-fit overflow-hidden rounded-lg bg-white shadow-2xl" />
        )}
      </div>
    </div>
  );
}
