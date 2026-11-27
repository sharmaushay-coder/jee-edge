/**
 * Structural validation of the extracted question bank.
 * Run: bun run validate   (exits non-zero on failure)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const questions = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/questions.json'), 'utf8'));
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/bank.json'), 'utf8'));

const errors: string[] = [];
const warnings: string[] = [];

const expected: Record<string, number[]> = {
  physics: [50, 60, 70, 60, 60, 60, 80, 80, 70, 60, 80, 60],
  chemistry: [50, 75, 60, 60, 60, 80, 80, 80, 75, 50, 75, 30],
  mathematics: [50, 50, 60, 60, 60, 60, 80, 80, 65, 60, 70, 80],
};

if (questions.length !== 2340) errors.push(`Expected 2340 questions, found ${questions.length}`);
if (bank.total !== questions.length) errors.push('bank.json total mismatch');

const ids = new Set<string>();
for (const q of questions) {
  if (ids.has(q.id)) errors.push(`Duplicate id ${q.id}`);
  ids.add(q.id);
  if (!q.answer) errors.push(`${q.id} has no answer`);
  if (!q.chapter) errors.push(`${q.id} has no chapter`);
  if (!q.segments?.length) errors.push(`${q.id} has no PDF segments`);
  for (const s of q.segments ?? []) {
    if (!(s.x1 > s.x0) || !(s.top > s.bottom)) errors.push(`${q.id} invalid segment`);
    if (s.page < 1) errors.push(`${q.id} invalid page`);
  }
  if (q.answerType === 'single' && q.optionCount < 2) warnings.push(`${q.id} single-correct with <2 detected options`);
}

for (const [subject, counts] of Object.entries(expected)) {
  const list = questions.filter((q: any) => q.subject === subject);
  const total = counts.reduce((a, b) => a + b, 0);
  if (list.length !== total) errors.push(`${subject}: expected ${total}, found ${list.length}`);
  counts.forEach((n, i) => {
    const got = list.filter((q: any) => q.setNo === i + 1).length;
    if (got !== n) errors.push(`${subject} set ${i + 1}: expected ${n}, found ${got}`);
  });
}

for (const s of bank.subjects) {
  const list = questions.filter((q: any) => q.subject === s.key);
  const chapterNames = new Set(s.chapters.map((c: any) => c.name));
  const unmapped = list.filter((q: any) => !chapterNames.has(q.chapter));
  if (unmapped.length) errors.push(`${s.key}: ${unmapped.length} questions outside declared chapters`);
  if (list.length !== s.total) errors.push(`${s.key}: total mismatch`);
  for (const c of s.chapters) {
    if (!c.count) errors.push(`${s.key}/${c.name}: zero questions`);
  }
}

const byConfidence = questions.reduce((acc: any, q: any) => {
  acc[q.chapterConfidence] = (acc[q.chapterConfidence] ?? 0) + 1;
  return acc;
}, {});
const needsReview = questions.filter((q: any) => q.needsVerification).length;
const numerical = questions.filter((q: any) => q.answerType === 'numerical').length;

const report = {
  total: questions.length,
  sets: new Set(questions.map((q: any) => `${q.subject}-${q.setNo}`)).size,
  chapters: bank.subjects.reduce((s: number, x: any) => s + x.chapters.length, 0),
  byConfidence,
  needsReview,
  numerical,
  single: questions.length - numerical,
  errors,
  warnings: warnings.slice(0, 20),
  warningCount: warnings.length,
};

fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/validation-report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (errors.length) {
  console.error(`\nVALIDATION FAILED with ${errors.length} error(s)`);
  process.exit(1);
}
console.log('\nVALIDATION PASSED');
