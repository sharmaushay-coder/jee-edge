/**
 * JEE Edge — question bank extractor.
 *
 * Source of truth: the three Quizrr Ranker's Package PDFs (12 sets each).
 * The PDFs render mathematics with vector/Type-3 glyphs that have no Unicode
 * mapping, so a text-only export loses every formula and option value. To keep
 * the original wording, equations, units and diagrams intact, each question
 * stores the exact page regions it occupies; the web app renders those regions
 * with pdf.js. The extracted text is used for search and classification.
 *
 * Run:  bun scripts/extract.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { SUBJECTS, type SubjectDef, type SubjectKey } from './lexicon';

const ROOT = path.resolve(process.cwd());
const SRC = path.resolve(ROOT, '..');
const OUT = path.resolve(ROOT, 'src/data');

/** Original download filenames as provided by the user. */
const SOURCE_PDF: Record<SubjectKey, string> = {
  physics: 'physics-qrps_261118_145746.pdf',
  chemistry: 'chemistry-qrps_261118_145648.pdf',
  mathematics: 'mathematics-qrps.PDF',
};

interface TextItem {
  str: string;
  x: number;
  y: number;
  h: number;
  w: number;
}

interface Seg {
  page: number;
  x0: number;
  x1: number;
  top: number;
  bottom: number;
  pageHeight: number;
}

interface Question {
  id: string;
  subject: SubjectKey;
  subjectName: string;
  setNo: number;
  qNo: number;
  chapter: string;
  branch: string | null;
  chapterConfidence: 'high' | 'medium' | 'low';
  chapterMethod: 'keyword' | 'sequence' | 'single-chapter' | 'block';
  needsVerification: boolean;
  text: string;
  options: { k: string; t: string }[];
  optionCount: number;
  answerType: 'single' | 'numerical';
  answer: string;
  page: number;
  segments: Seg[];
}

const clean = (s: string) => s.replace(/\u0000/g, '').replace(/\s+/g, ' ').trim();

function groupLines(items: TextItem[]): TextItem[][] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: TextItem[][] = [];
  for (const it of sorted) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line[0].y - it.y) <= 2.5) line.push(it);
    else lines.push([it]);
  }
  for (const line of lines) line.sort((a, b) => a.x - b.x);
  return lines;
}

function lineText(line: TextItem[]): string {
  let out = '';
  let prevEnd: number | null = null;
  for (const it of line) {
    if (prevEnd !== null && it.x - prevEnd > 4) out += ' ';
    out += it.str;
    prevEnd = it.x + it.w;
  }
  return clean(out);
}

function parseAnswerKey(pageText: string): Map<number, string> {
  const map = new Map<number, string>();
  const re = /(?:^|[\s(])(\d{1,3})\.\s*\(([a-d]|-?\d+(?:\.\d+)?)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pageText))) {
    const n = Number(m[1]);
    if (!map.has(n)) map.set(n, m[2]);
  }
  return map;
}

function scoreChapter(text: string, keywords: string[]): number {
  const hay = text.toLowerCase();
  let score = 0;
  for (const kwRaw of keywords) {
    const kw = kwRaw.toLowerCase();
    if (!kw) continue;
    const weight = kw.includes(' ') ? 2 : 1;
    let idx = 0;
    let hits = 0;
    while ((idx = hay.indexOf(kw, idx)) !== -1 && hits < 4) {
      const before = idx === 0 ? ' ' : hay[idx - 1];
      const after = hay[idx + kw.length] ?? ' ';
      const boundary = !/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after);
      if (boundary || kw.length > 5) hits++;
      idx += kw.length;
    }
    score += hits * weight;
  }
  return score;
}

async function loadPdf(file: string) {
  const data = new Uint8Array(fs.readFileSync(file));
  const doc = await getDocument({ data, useSystemFonts: true, isEvalSupported: false }).promise;
  return doc;
}

async function processSubject(def: SubjectDef) {
  const pdfPath = path.join(SRC, SOURCE_PDF[def.key]);
  if (!fs.existsSync(pdfPath)) throw new Error(`Missing PDF: ${pdfPath}`);
  const doc = await loadPdf(pdfPath);
  const pageItems: TextItem[][] = [];
  const pageTexts: string[] = [];
  const pageHeights: number[] = [];
  const pageSet: (number | null)[] = [];
  const keyPages = new Set<number>();
  const keysBySet = new Map<number, Map<number, string>>();
  const keyPageBySet = new Map<number, number>();

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items: TextItem[] = [];
    for (const raw of content.items as any[]) {
      if (typeof raw.str !== 'string') continue;
      const tr = raw.transform as number[];
      items.push({
        str: raw.str,
        x: tr[4],
        y: tr[5],
        h: raw.height || 10,
        w: raw.width || 0,
      });
    }
    const text = clean(items.map((i) => i.str).join(' '));
    pageItems.push(items);
    pageTexts.push(text);
    pageHeights.push(page.view[3]);

    const setMatch = text.match(/\(QRP\)\s*0?(\d{1,2})\s*\|\s*(Physics|Chemistry|Mathematics)/i);
    const setNo = setMatch ? Number(setMatch[1]) : null;
    pageSet.push(setNo);

    const keyCount = (text.match(/\d{1,3}\.\s*\([a-d]\)/g) || []).length;
    if (/ANSWER KEY/i.test(text) && keyCount >= 5) {
      keyPages.add(p);
      if (setNo) {
        keysBySet.set(setNo, parseAnswerKey(text));
        if (!keyPageBySet.has(setNo)) keyPageBySet.set(setNo, p);
      }
    }
  }

  // Determine per-set question start positions.
  const starts: { setNo: number; qNo: number; page: number; top: number }[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const setNo = pageSet[p - 1];
    if (!setNo || keyPages.has(p)) continue;
    for (const it of pageItems[p - 1]) {
      const m = it.str.trim().match(/^(\d{1,3})\.$/);
      if (!m) continue;
      if (it.x > 50) continue; // indented numbered sub-items are not question numbers
      if (it.y < def.page.bottom || it.y > def.page.top + 6) continue;
      starts.push({ setNo, qNo: Number(m[1]), page: p, top: it.y + it.h * 0.9 + 1 });
    }
  }
  starts.sort((a, b) => a.page - b.page || b.top - a.top);

  const questions: Question[] = [];
  const issues: string[] = [];
  const reportBlocks: any[] = [];

  for (let s = 1; s <= 12; s++) {
    const setStarts = starts.filter((x) => x.setNo === s);
    const key = keysBySet.get(s);
    if (!key) issues.push(`Set ${s}: no answer key page found`);
    const nums = setStarts.map((x) => x.qNo);
    const maxQ = key ? Math.max(...key.keys()) : Math.max(...nums);
    const missing = [];
    for (let n = 1; n <= maxQ; n++) if (!nums.includes(n)) missing.push(n);
    const dupes = nums.filter((n, i) => nums.indexOf(n) !== i);
    if (missing.length) issues.push(`Set ${s}: missing question numbers ${missing.join(',')}`);
    if (dupes.length) issues.push(`Set ${s}: duplicate question numbers ${[...new Set(dupes)].join(',')}`);
    if (nums.length !== maxQ) issues.push(`Set ${s}: ${nums.length} starts vs ${maxQ} answers`);

    for (let i = 0; i < setStarts.length; i++) {
      const st = setStarts[i];
      const next = setStarts[i + 1];
      const endTop = next
        ? next.page === st.page
          ? next.top - 2
          : def.page.bottom
        : def.page.bottom;

      const segments: Seg[] = [];
      if (!next || next.page === st.page) {
        segments.push({
          page: st.page,
          x0: def.page.x0,
          x1: def.page.x1,
          top: st.top,
          bottom: endTop,
          pageHeight: pageHeights[st.page - 1],
        });
      } else {
        segments.push({
          page: st.page,
          x0: def.page.x0,
          x1: def.page.x1,
          top: st.top,
          bottom: def.page.bottom,
          pageHeight: pageHeights[st.page - 1],
        });
        for (let p = st.page + 1; p < next.page; p++) {
          segments.push({
            page: p,
            x0: def.page.x0,
            x1: def.page.x1,
            top: def.page.top,
            bottom: def.page.bottom,
            pageHeight: pageHeights[p - 1],
          });
        }
        segments.push({
          page: next.page,
          x0: def.page.x0,
          x1: def.page.x1,
          top: def.page.top,
          bottom: next.top - 2,
          pageHeight: pageHeights[next.page - 1],
        });
      }

      // The final question of a set can spill onto extra pages before the
      // answer key page. Include those pages, trimmed to their real content.
      if (i === setStarts.length - 1) {
        const keyPage = keyPageBySet.get(s);
        if (keyPage && st.page + 1 < keyPage) {
          for (let p = st.page + 1; p < keyPage; p++) {
            const contentItems = pageItems[p - 1].filter(
              (it) => it.y > def.page.bottom + 5 && it.y < def.page.top,
            );
            const minY = contentItems.length
              ? Math.min(...contentItems.map((it) => it.y))
              : def.page.bottom;
            segments.push({
              page: p,
              x0: def.page.x0,
              x1: def.page.x1,
              top: def.page.top,
              bottom: Math.max(def.page.bottom, minY - 6),
              pageHeight: pageHeights[p - 1],
            });
          }
        }
      }

      // Reconstruct text + options from the crop regions.
      const lines: TextItem[][] = [];
      for (const seg of segments) {
        const items = pageItems[seg.page - 1].filter(
          (it) => it.y <= seg.top + 2 && it.y >= seg.bottom - 2,
        );
        lines.push(...groupLines(items));
      }
      let text = lines.map(lineText).join('\n');
      text = text.replace(/^\s*\d{1,3}\.\s*/, '').trim();

      const options: { k: string; t: string }[] = [];
      for (const line of lines) {
        for (let j = 0; j < line.length; j++) {
          const m = line[j].str.trim().match(/^\(([a-d])\)$/);
          if (!m) continue;
          const keyLetter = m[1];
          if (options.some((o) => o.k === keyLetter)) continue;
          const parts: string[] = [];
          for (let k = j + 1; k < line.length; k++) {
            if (/^\([a-d]\)$/.test(line[k].str.trim())) break;
            parts.push(line[k].str);
          }
          options.push({ k: keyLetter, t: clean(parts.join(' ')) });
        }
      }
      options.sort((a, b) => a.k.localeCompare(b.k));

      const ans = key?.get(st.qNo);
      if (!ans) issues.push(`Set ${s} Q${st.qNo}: no answer in key`);
      const answerType: Question['answerType'] = ans && /^[a-d]$/.test(ans) ? 'single' : 'numerical';

      questions.push({
        id: `${def.name.slice(0, 3).toUpperCase()}-S${String(s).padStart(2, '0')}-Q${String(
          st.qNo,
        ).padStart(3, '0')}`,
        subject: def.key,
        subjectName: def.name,
        setNo: s,
        qNo: st.qNo,
        chapter: '',
        branch: null,
        chapterConfidence: 'low',
        chapterMethod: 'keyword',
        needsVerification: false,
        text,
        options,
        optionCount: options.length,
        answerType,
        answer: ans ?? '',
        page: st.page,
        segments,
      });
    }
  }

  // ---- Chapter mapping -------------------------------------------------
  for (let s = 1; s <= 12; s++) {
    const chapters = def.sets[s - 1].map((name) => def.chapters.find((c) => c.name === name)!);
    const inSet = questions.filter((q) => q.setNo === s);
    const scored = inSet.map((q) => {
      const scores = chapters.map((c) => ({
        name: c.name,
        branch: c.branch ?? null,
        score: scoreChapter(q.text, c.keywords),
      }));
      scores.sort((a, b) => b.score - a.score);
      return { q, scores };
    });

    const confident = new Map<string, string>();
    for (const { q, scores } of scored) {
      if (chapters.length === 1) {
        q.chapter = chapters[0].name;
        q.branch = chapters[0].branch ?? null;
        q.chapterConfidence = 'high';
        q.chapterMethod = 'single-chapter';
        confident.set(q.id, q.chapter);
        continue;
      }
      const [best, second] = scores;
      if (best.score >= 4 && best.score >= second.score * 2) {
        q.chapter = best.name;
        q.branch = best.branch;
        q.chapterConfidence = 'high';
        confident.set(q.id, q.chapter);
      } else if (best.score >= 2 && best.score > second.score) {
        q.chapter = best.name;
        q.branch = best.branch;
        q.chapterConfidence = 'medium';
        confident.set(q.id, q.chapter);
      } else {
        q.chapter = best.name;
        q.branch = best.branch;
        q.chapterConfidence = 'low';
      }
    }

    // Sequence pass: fill low-confidence gaps between confident neighbours that
    // agree, using the fact that questions are ordered by chapter within a set.
    for (let i = 0; i < inSet.length; i++) {
      const q = inSet[i];
      if (q.chapterConfidence !== 'low') continue;
      let prev: string | null = null;
      let next: string | null = null;
      for (let j = i - 1; j >= 0; j--) {
        const c = confident.get(inSet[j].id);
        if (c) {
          prev = c;
          break;
        }
      }
      for (let j = i + 1; j < inSet.length; j++) {
        const c = confident.get(inSet[j].id);
        if (c) {
          next = c;
          break;
        }
      }
      if (prev && prev === next) {
        q.chapter = prev;
        q.branch = chapters.find((c) => c.name === prev)?.branch ?? null;
        q.chapterConfidence = 'medium';
        q.chapterMethod = 'sequence';
      } else if (prev && !next) {
        q.chapter = prev;
        q.branch = chapters.find((c) => c.name === prev)?.branch ?? null;
        q.chapterConfidence = 'low';
        q.chapterMethod = 'sequence';
      } else if (next && !prev) {
        q.chapter = next;
        q.branch = chapters.find((c) => c.name === next)?.branch ?? null;
        q.chapterConfidence = 'low';
        q.chapterMethod = 'sequence';
      }
    }
  }

  // ---- Ordered block mapping -------------------------------------------
  // Within a QRP the questions are grouped by chapter in syllabus order.
  // A monotonic segmentation (each chapter gets one contiguous block) combines
  // that ordering with the keyword evidence, which is far more reliable than
  // scoring each question in isolation (formulas are glyphs, so text is thin).
  for (let s = 1; s <= 12; s++) {
    const chapters = def.sets[s - 1].map((name) => def.chapters.find((c) => c.name === name)!);
    const inSet = questions.filter((q) => q.setNo === s);
    const n = inSet.length;
    const k = chapters.length;
    if (k === 1 || n === 0) {
      for (const q of inSet) {
        q.chapter = chapters[0].name;
        q.branch = chapters[0].branch ?? null;
        q.chapterConfidence = 'high';
        q.chapterMethod = 'single-chapter';
      }
      continue;
    }
    const scores = inSet.map((q) => chapters.map((c) => scoreChapter(q.text, c.keywords)));
    const blockScore = (a: number, b: number, j: number) => {
      let t = 0;
      for (let i = a; i < b; i++) t += scores[i][j];
      return t;
    };
    const NEG = -1e9;
    const dp: number[][] = Array.from({ length: n + 1 }, () => Array(k + 1).fill(NEG));
    const prev: number[][] = Array.from({ length: n + 1 }, () => Array(k + 1).fill(-1));
    dp[0][0] = 0;
    for (let j = 1; j <= k; j++) {
      for (let i = j; i <= n - (k - j); i++) {
        for (let t = j - 1; t < i; t++) {
          if (dp[t][j - 1] === NEG) continue;
          const v = dp[t][j - 1] + blockScore(t, i, j - 1);
          if (v > dp[i][j]) {
            dp[i][j] = v;
            prev[i][j] = t;
          }
        }
      }
    }
    let cursor = n;
    const bounds = [n];
    for (let j = k; j >= 1; j--) {
      cursor = prev[cursor][j];
      bounds.push(cursor);
    }
    bounds.reverse();

    // Guard against degenerate blocks (e.g. one chapter getting a single
    // question because its formulas produced no searchable keywords).
    const minSize = Math.max(3, Math.floor(n * 0.1));
    for (let j = 0; j < k; j++) {
      const size = bounds[j + 1] - bounds[j];
      if (size >= minSize) continue;
      const need = minSize - size;
      const prevSize = j > 0 ? bounds[j] - bounds[j - 1] : -1;
      const nextSize = j + 1 < k ? bounds[j + 2] - bounds[j + 1] : -1;
      if (prevSize >= nextSize && prevSize > 1) {
        bounds[j] = Math.max(bounds[j - 1] + 1, bounds[j] - Math.min(need, prevSize - 1));
      } else if (nextSize > 1) {
        bounds[j + 1] = Math.min(bounds[j + 2] - 1, bounds[j + 1] + Math.min(need, nextSize - 1));
      }
    }

    for (let j = 0; j < k; j++) {
      for (let i = bounds[j]; i < bounds[j + 1]; i++) {
        const q = inSet[i];
        const own = scores[i][j];
        const best = Math.max(...scores[i]);
        q.chapter = chapters[j].name;
        q.branch = chapters[j].branch ?? null;
        q.chapterMethod = 'block';
        q.chapterConfidence = own > 0 && own === best ? 'high' : own > 0 ? 'medium' : 'low';
      }
    }
    reportBlocks.push({
      subject: def.key,
      setNo: s,
      chapters: chapters.map((c, j) => ({ name: c.name, from: bounds[j] + 1, to: bounds[j + 1] })),
    });
  }

  for (const q of questions) {
    q.needsVerification = q.chapterConfidence === 'low' || !q.answer;
    if (!q.chapter) {
      q.chapter = def.sets[q.setNo - 1][0];
      q.branch = def.chapters.find((c) => c.name === q.chapter)?.branch ?? null;
      q.needsVerification = true;
    }
  }

  return { questions, issues, pages: doc.numPages, blocks: reportBlocks };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  const all: Question[] = [];
  const report: any = { generatedAt: new Date().toISOString(), subjects: {}, issues: [] as string[], blocks: [] };

  for (const def of SUBJECTS) {
    console.log(`Extracting ${def.name}…`);
    const { questions, issues, pages, blocks } = await processSubject(def);
    all.push(...questions);
    report.blocks = [...(report.blocks ?? []), ...blocks];
    const bySet = [...Array(12)].map((_, i) => {
      const qs = questions.filter((q) => q.setNo === i + 1);
      return { set: i + 1, count: qs.length, answers: qs.filter((q) => q.answer).length };
    });
    const byChapter: Record<string, number> = {};
    for (const q of questions) byChapter[q.chapter] = (byChapter[q.chapter] ?? 0) + 1;
    report.subjects[def.key] = {
      name: def.name,
      pages,
      questions: questions.length,
      sets: bySet,
      chapters: byChapter,
      chapterConfidence: {
        high: questions.filter((q) => q.chapterConfidence === 'high').length,
        medium: questions.filter((q) => q.chapterConfidence === 'medium').length,
        low: questions.filter((q) => q.chapterConfidence === 'low').length,
      },
      needsVerification: questions.filter((q) => q.needsVerification).length,
      answerTypes: {
        single: questions.filter((q) => q.answerType === 'single').length,
        numerical: questions.filter((q) => q.answerType === 'numerical').length,
      },
    };
    report.issues.push(...issues);
  }

  const ids = new Set<string>();
  const dupIds = all.filter((q) => (ids.has(q.id) ? true : (ids.add(q.id), false)));
  if (dupIds.length) report.issues.push(`Duplicate IDs: ${dupIds.map((q) => q.id).join(', ')}`);

  const bank = {
    generatedAt: report.generatedAt,
    total: all.length,
    subjects: SUBJECTS.map((s) => ({
      key: s.key,
      name: s.name,
      pdf: s.pdf,
      total: all.filter((q) => q.subject === s.key).length,
      chapters: s.chapters.map((c) => ({
        name: c.name,
        branch: c.branch ?? null,
        count: all.filter((q) => q.subject === s.key && q.chapter === c.name).length,
      })),
      sets: s.sets.map((chapters, i) => ({
        setNo: i + 1,
        chapters,
        count: all.filter((q) => q.subject === s.key && q.setNo === i + 1).length,
      })),
    })),
  };

  fs.writeFileSync(path.join(OUT, 'questions.json'), JSON.stringify(all));
  fs.writeFileSync(path.join(OUT, 'bank.json'), JSON.stringify(bank, null, 2));
  fs.writeFileSync(path.join(OUT, 'extraction-report.json'), JSON.stringify(report, null, 2));

  const md: string[] = [];
  md.push('# JEE Edge — Extraction Verification Report', '');
  md.push(`Generated: ${report.generatedAt}`, '');
  md.push(`**Total questions extracted: ${all.length}**`, '');
  md.push('| Subject | Questions | Sets | High | Medium | Low | Needs verification |');
  md.push('|---|---:|---:|---:|---:|---:|---:|');
  for (const s of Object.values<any>(report.subjects)) {
    md.push(
      `| ${s.name} | ${s.questions} | ${s.sets.filter((x: any) => x.count > 0).length} | ${s.chapterConfidence.high} | ${s.chapterConfidence.medium} | ${s.chapterConfidence.low} | ${s.needsVerification} |`,
    );
  }
  md.push('', '## Per-set counts', '');
  for (const [key, s] of Object.entries<any>(report.subjects)) {
    md.push(`### ${s.name}`, '');
    md.push('| Set | Questions | Answers |', '|---|---:|---:|');
    for (const row of s.sets) md.push(`| QRP ${String(row.set).padStart(2, '0')} | ${row.count} | ${row.answers} |`);
    md.push('');
  }
  md.push('## Issues', '');
  md.push(report.issues.length ? report.issues.map((x: string) => `- ${x}`).join('\n') : '- None');
  fs.writeFileSync(path.join(ROOT, 'docs/extraction-report.md'), md.join('\n'));

  console.log(`\nExtracted ${all.length} questions.`);
  console.log(JSON.stringify(report.subjects, null, 2));
  if (report.issues.length) console.log('ISSUES:\n' + report.issues.join('\n'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
