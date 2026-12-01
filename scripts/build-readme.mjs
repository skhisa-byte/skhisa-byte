#!/usr/bin/env node
// Syncs the profile README with the research site (shreyakhisa.site):
//   1. "Selected publications" block  <- /papers.json   (from papers.bib)
//   2. CV copy in cv/ + the CV badge  <- /profile.json  (cv URL from site.config.ts)
//
//   node scripts/build-readme.mjs                   # use the live site
//   node scripts/build-readme.mjs --source ./papers.json --profile ./profile.json --limit 6
//   node scripts/build-readme.mjs --cv-date 2026-11-30   # date to show if the CV changed
//
// Only the text between the PUBLICATIONS and CV markers is touched.

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, dirname, resolve } from 'node:path';

const SITE = 'https://shreyakhisa.site';
const ME = 'S. Khisa';
const PUB = ['<!-- PUBLICATIONS:START -->', '<!-- PUBLICATIONS:END -->'];
const CV_START = /<!-- CV:START(?: updated=(\d{4}-\d{2}-\d{2}))? -->/;
const CV_END = '<!-- CV:END -->';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]]);
    return acc;
  }, []),
);
const limit = Number(args.limit ?? 6);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readmePath = resolve(root, 'README.md');
const cvDir = resolve(root, 'cv');

const isUrl = (s) => /^https?:\/\//.test(s);
async function get(src, as) {
  if (!isUrl(src)) {
    const buf = await readFile(src);
    return as === 'json' ? JSON.parse(buf.toString('utf8')) : buf;
  }
  const res = await fetch(src);
  if (!res.ok) throw new Error(`GET ${src} -> ${res.status}`);
  return as === 'json' ? res.json() : Buffer.from(await res.arrayBuffer());
}

function splice(text, start, end, replacement) {
  const a = text.indexOf(start);
  const b = text.indexOf(end, a);
  if (a === -1 || b === -1) throw new Error(`markers ${start} … ${end} not found in README.md`);
  return text.slice(0, a) + replacement + text.slice(b + end.length);
}

// ---------- publications ----------

const esc = (s) => s.replace(/([\\`*_[\]<>|])/g, '\\$1');

function paperLine(p) {
  const authors = p.authors.map((a) => (a === ME ? `**${a}**` : a)).join(', ');
  const venue = p.kind === 'preprint' ? 'arXiv preprint' : p.venue;
  const tag = { journal: 'journal', conference: 'conf', preprint: 'preprint' }[p.kind] ?? p.kind;
  return `- **[${esc(p.title)}](${SITE}/papers/#${p.id})**<br/>\n  ${authors}<br/>\n  <sub>\`${tag}\` *${esc(venue)}*, ${p.year}</sub>`;
}

function papersBlock(papers) {
  const sorted = [...papers].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  const n = (k) => papers.filter((p) => p.kind === k).length;
  const counts = [
    `${papers.length} papers`,
    n('journal') && `${n('journal')} journal`,
    n('conference') && `${n('conference')} conference`,
    n('preprint') && `${n('preprint')} preprint`,
  ].filter(Boolean).join(' · ');
  return [
    PUB[0],
    ...sorted.slice(0, limit).map(paperLine),
    '',
    `<sub>${counts} · full list with plain-language summaries at <a href="${SITE}/papers/">shreyakhisa.site/papers</a> · synced automatically from the site</sub>`,
    PUB[1],
  ].join('\n');
}

// ---------- CV ----------

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const month = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

async function syncCv(readme) {
  let cvUrl = `${SITE}/Shreya_Khisa_CV.pdf`;
  try {
    const profile = await get(args.profile ?? `${SITE}/profile.json`, 'json');
    if (profile.cv) cvUrl = profile.cv;
  } catch (e) {
    console.warn(`profile.json unavailable (${e.message}); using ${cvUrl}`);
  }

  const pdf = await get(cvUrl, 'buffer');
  if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error(`${cvUrl} is not a PDF`);

  const name = decodeURIComponent(basename(isUrl(cvUrl) ? new URL(cvUrl).pathname : cvUrl));
  const dest = resolve(cvDir, name);
  await mkdir(cvDir, { recursive: true });
  const old = await readFile(dest).catch(() => null);
  const changed = !old || sha(old) !== sha(pdf);
  if (changed) await writeFile(dest, pdf);
  // drop a CV left behind under an old file name
  for (const f of await readdir(cvDir)) if (f !== name && f.toLowerCase().endsWith('.pdf')) await rm(resolve(cvDir, f));

  const prev = readme.match(CV_START)?.[1];
  const today = new Date().toISOString().slice(0, 10);
  const updated = changed ? (args['cv-date'] ?? today) : (prev ?? today);
  const label = `updated ${month(updated)}`;
  const href = `cv/${encodeURIComponent(name)}`;
  const badge = `https://img.shields.io/badge/CV-${encodeURIComponent(label.replace(/-/g, '--').replace(/ /g, '_'))}-C97A12?style=flat-square&logo=readdotcv&logoColor=white`;
  const block = `<!-- CV:START updated=${updated} --><a href="${href}"><img alt="CV (PDF), ${label}" src="${badge}"></a>${CV_END}`;

  const m = readme.match(CV_START);
  if (!m) throw new Error('CV markers not found in README.md');
  const next = splice(readme, m[0], CV_END, block);
  console.log(changed ? `CV ${old ? 'updated' : 'added'}: ${href} (${pdf.length} bytes)` : 'CV unchanged.');
  return next;
}

// ---------- run ----------

const data = await get(args.source ?? `${SITE}/papers.json`, 'json');
const papers = Array.isArray(data) ? data : data.papers;
if (!Array.isArray(papers) || papers.length === 0) throw new Error('no papers found');

const readme = await readFile(readmePath, 'utf8');
let next = splice(readme, PUB[0], PUB[1], papersBlock(papers));
next = await syncCv(next);

if (next === readme) {
  console.log(`README.md already up to date (${papers.length} papers).`);
} else {
  await writeFile(readmePath, next);
  console.log(`README.md updated (${Math.min(limit, papers.length)} of ${papers.length} papers listed).`);
}
