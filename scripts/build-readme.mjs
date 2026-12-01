#!/usr/bin/env node
// Rewrites the "Selected publications" block in README.md from the list the
// research site publishes at https://shreyakhisa.site/papers.json
// (generated from src/data/papers.bib in the skhisa-portfolio repo).
//
//   node scripts/build-readme.mjs                    # fetch the live site
//   node scripts/build-readme.mjs --source ./papers.json --limit 6
//
// Only the text between the PUBLICATIONS markers is touched.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const SITE = 'https://shreyakhisa.site';
const ME = 'S. Khisa';
const START = '<!-- PUBLICATIONS:START -->';
const END = '<!-- PUBLICATIONS:END -->';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]]);
    return acc;
  }, []),
);
const source = args.source ?? `${SITE}/papers.json`;
const limit = Number(args.limit ?? 6);
const readmePath = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'README.md');

async function load(src) {
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`GET ${src} -> ${res.status}`);
    return res.json();
  }
  return JSON.parse(await readFile(src, 'utf8'));
}

const esc = (s) => s.replace(/([\\`*_[\]<>|])/g, '\\$1');

function line(p) {
  const authors = p.authors.map((a) => (a === ME ? `**${a}**` : a)).join(', ');
  const href = `${SITE}/papers/#${p.id}`;
  const venue = p.kind === 'preprint' ? 'arXiv preprint' : p.venue;
  const tag = { journal: 'journal', conference: 'conf', preprint: 'preprint' }[p.kind] ?? p.kind;
  return `- **[${esc(p.title)}](${href})**<br/>\n  ${authors}<br/>\n  <sub>\`${tag}\` *${esc(venue)}*, ${p.year}</sub>`;
}

function block(papers) {
  const sorted = [...papers].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  const n = (k) => papers.filter((p) => p.kind === k).length;
  const counts = [
    `${papers.length} papers`,
    n('journal') && `${n('journal')} journal`,
    n('conference') && `${n('conference')} conference`,
    n('preprint') && `${n('preprint')} preprint`,
  ].filter(Boolean).join(' · ');
  return [
    START,
    ...sorted.slice(0, limit).map(line),
    '',
    `<sub>${counts} · full list with plain-language summaries at <a href="${SITE}/papers/">shreyakhisa.site/papers</a> · synced automatically from the site</sub>`,
    END,
  ].join('\n');
}

const data = await load(source);
const papers = Array.isArray(data) ? data : data.papers;
if (!Array.isArray(papers) || papers.length === 0) throw new Error(`no papers in ${source}`);

const readme = await readFile(readmePath, 'utf8');
const a = readme.indexOf(START);
const b = readme.indexOf(END);
if (a === -1 || b === -1 || b < a) throw new Error('PUBLICATIONS markers not found in README.md');

const next = readme.slice(0, a) + block(papers) + readme.slice(b + END.length);
if (next === readme) {
  console.log(`README.md already up to date (${papers.length} papers).`);
} else {
  await writeFile(readmePath, next);
  console.log(`README.md updated: ${Math.min(limit, papers.length)} of ${papers.length} papers listed.`);
}
