#!/usr/bin/env node
// Builds the static status site for this repo: one index page listing every
// spike with a derived status, plus one page per spike rendered from its
// SPIKE.md (and PLAN.md / report.html when present). See AGENTS.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

export const IDLE_DAYS = 30;
export const ORPHAN_DAYS = 365;

const DAY_MS = 86_400_000;
const FIELD = /^- \*\*(.+?):\*\*\s*(.*)$/;
// Root folders that are tooling, not spikes (this generator lives in site/).
const NOT_SPIKES = new Set(['site', 'node_modules']);
const ALLOWED_AT_SPIKE_ROOT = new Set(['SPIKE.md', 'PLAN.md', 'report.html', 'research', 'prototype']);

// Display order on the index page.
export const STATUSES = {
  active: 'Active',
  idle: 'Idle',
  'presumed-orphan': 'Presumed orphan',
  graduated: 'Graduated',
  shelved: 'Shelved',
};

// ---------------------------------------------------------------- parsing

/** ORPHANS.md -> Map(name -> { state: 'shelved' | 'graduated', fields }) */
export function parseOrphans(text) {
  const registry = new Map();
  let current = null;
  for (const line of text.split('\n')) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      const graduated = /\s+\(graduated\)$/i.test(heading[1]);
      const name = heading[1].replace(/\s+\(graduated\)$/i, '');
      current = { state: graduated ? 'graduated' : 'shelved', fields: {} };
      registry.set(name, current);
      continue;
    }
    const field = line.match(FIELD);
    if (field && current) current.fields[field[1].toLowerCase()] = field[2].trim();
  }
  return registry;
}

/** SPIKE.md / PLAN.md -> { title, fields, sections } (section keys lowercased) */
export function parseDoc(text) {
  const fields = {};
  const sections = new Map();
  let title = null;
  let section = null;
  let inFence = false;
  for (const line of text.split('\n')) {
    if (line.trim().startsWith('```')) inFence = !inFence;
    if (!inFence) {
      const h1 = line.match(/^#\s+(.+)$/);
      if (h1 && !title) {
        title = h1[1].trim();
        continue;
      }
      const h2 = line.match(/^##\s+(.+)$/);
      if (h2) {
        section = h2[1].trim().toLowerCase();
        sections.set(section, []);
        continue;
      }
      const field = line.match(FIELD);
      if (field && !section) {
        fields[field[1].toLowerCase()] = field[2].trim();
        continue;
      }
    }
    if (section) sections.get(section).push(line);
  }
  return { title, fields, sections };
}

function plainText(markdown) {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstParagraph(lines) {
  const paragraph = [];
  for (const line of lines ?? []) {
    if (!line.trim()) {
      if (paragraph.length) break;
      continue;
    }
    if (line.startsWith('#')) continue;
    paragraph.push(line.trim());
  }
  return plainText(paragraph.join(' '));
}

export function summarize(doc, max = 240) {
  const source =
    doc.sections.get('idea') ?? doc.sections.get('one-line summary') ?? [...doc.sections.values()][0];
  const text = firstParagraph(source);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function parseDate(value) {
  const match = value?.match(/\d{4}-\d{2}-\d{2}/);
  if (!match) return null;
  const date = new Date(match[0]);
  return Number.isNaN(date.getTime()) ? null : date;
}

// ----------------------------------------------------------------- status

/**
 * ORPHANS.md is the only source for shelved/graduated (a human decision).
 * Everything else is derived from how long ago the spike was last worked on.
 */
export function deriveStatus({ registryState, lastActivity, now }) {
  if (registryState) return registryState;
  const days = daysBetween(lastActivity, now);
  if (days > ORPHAN_DAYS) return 'presumed-orphan';
  if (days > IDLE_DAYS) return 'idle';
  return 'active';
}

export function daysBetween(from, to) {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / DAY_MS));
}

function ago(days) {
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  if (days < 60) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${(days / 365).toFixed(1)} years ago`;
}

/** Author dates of every commit touching `dir`. Empty outside git or if untracked. */
export function gitDates(root, dir) {
  try {
    const output = execFileSync('git', ['-C', root, 'log', '--format=%aI', '--', dir], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return output
      .split('\n')
      .filter(Boolean)
      .map((value) => new Date(value));
  } catch {
    return [];
  }
}

// ------------------------------------------------------------- collection

function listSpikeDirs(root) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith('.') && !name.startsWith('_') && !NOT_SPIKES.has(name))
    .sort();
}

function readIfExists(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

export function collect({ root, now = new Date(), git = gitDates }) {
  const errors = [];
  const warnings = [];
  const registry = parseOrphans(readIfExists(path.join(root, 'ORPHANS.md')) ?? '');
  const spikes = [];

  for (const name of listSpikeDirs(root)) {
    const dir = path.join(root, name);
    const spikeText = readIfExists(path.join(dir, 'SPIKE.md'));
    if (spikeText === null) {
      errors.push(`${name}/: missing SPIKE.md (required for every spike)`);
      continue;
    }
    const doc = parseDoc(spikeText);
    const planText = readIfExists(path.join(dir, 'PLAN.md'));
    const plan = planText === null ? null : parseDoc(planText);
    const entry = registry.get(name) ?? null;

    for (const key of ['started', 'last updated', 'status']) {
      if (!doc.fields[key]) warnings.push(`${name}/SPIKE.md: header field "${key}" is missing`);
    }
    for (const extra of fs.readdirSync(dir)) {
      if (!extra.startsWith('.') && !ALLOWED_AT_SPIKE_ROOT.has(extra)) {
        warnings.push(`${name}/${extra}: not part of the spike layout, move it into research/ or prototype/`);
      }
    }
    const headerStatus = (doc.fields.status ?? '').toLowerCase();
    if (entry && headerStatus && !headerStatus.startsWith(entry.state)) {
      warnings.push(`${name}/SPIKE.md: Status is "${doc.fields.status}" but ORPHANS.md says ${entry.state}`);
    }
    if (!entry && /^(shelved|graduated)/.test(headerStatus)) {
      warnings.push(`${name}/SPIKE.md: Status is "${doc.fields.status}" but ORPHANS.md has no entry`);
    }

    const commits = git(root, name);
    const headerDate = parseDate(doc.fields['last updated']) ?? parseDate(doc.fields.started);
    let lastActivity;
    let lastActivitySource;
    if (commits.length) {
      lastActivity = new Date(Math.max(...commits.map((date) => date.getTime())));
      lastActivitySource = 'git';
    } else if (headerDate) {
      lastActivity = headerDate;
      lastActivitySource = 'header';
    } else {
      lastActivity = fs.statSync(path.join(dir, 'SPIKE.md')).mtime;
      lastActivitySource = 'mtime';
    }
    const started =
      parseDate(doc.fields.started) ??
      (commits.length ? new Date(Math.min(...commits.map((date) => date.getTime()))) : null);

    spikes.push({
      name,
      title: doc.title ?? name,
      summary: summarize(doc),
      status: deriveStatus({ registryState: entry?.state, lastActivity, now }),
      started: started ? isoDate(started) : null,
      lastActivity: isoDate(lastActivity),
      lastActivityAt: lastActivity.toISOString(),
      lastActivitySource,
      daysSinceActivity: daysBetween(lastActivity, now),
      commits: commits.length,
      readMinutes: readMinutes(spikeText),
      openQuestions: (doc.sections.get('open questions') ?? []).filter((line) => /^\d+\.\s/.test(line)).length,
      planDecision: plan ? (plan.fields.decision ?? 'pending') : null,
      hasPlan: plan !== null,
      hasReport: fs.existsSync(path.join(dir, 'report.html')),
      hasPrototype: fs.existsSync(path.join(dir, 'prototype')),
      registry: entry?.fields ?? null,
      spikeText,
      planText,
    });
  }

  for (const name of registry.keys()) {
    if (!fs.existsSync(path.join(root, name))) warnings.push(`ORPHANS.md: "${name}" has no folder`);
  }

  const order = Object.keys(STATUSES);
  spikes.sort(
    (a, b) =>
      order.indexOf(a.status) - order.indexOf(b.status) ||
      b.lastActivity.localeCompare(a.lastActivity) ||
      a.name.localeCompare(b.name),
  );
  return { spikes, errors, warnings };
}

// -------------------------------------------------------------- rendering

const isoDate = (date) => date.toISOString().slice(0, 10);

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const LOCAL_TARGETS = { 'SPIKE.md': 'index.html', 'PLAN.md': 'plan.html', 'report.html': 'report.html' };

/** Reading time of a markdown document at 220 words per minute, code blocks excluded. */
export function readMinutes(markdown) {
  const prose = markdown.replace(/```[\s\S]*?```/g, ' ');
  const words = prose.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return Math.max(1, Math.ceil(words / 220));
}

/**
 * The page header already shows the title, and for notes the dates and status,
 * so drop the document's own h1 (and header field bullets) before rendering.
 */
export function stripHeader(markdown, { fields = true } = {}) {
  const lines = markdown.split('\n');
  const kept = [];
  let seenTitle = false;
  let inHeader = true;
  for (const line of lines) {
    if (inHeader) {
      if (!seenTitle && /^#\s+/.test(line)) {
        seenTitle = true;
        continue;
      }
      if (/^##\s+/.test(line) || line.trim().startsWith('```')) inHeader = false;
      else if (fields && FIELD.test(line)) continue;
    }
    kept.push(line);
  }
  return kept.join('\n').replace(/^\n+/, '');
}

/** Relative links in a spike's markdown point at repo files the site does not host. */
function renderMarkdown(markdown, { spike, repoUrl, ref }) {
  const marked = new Marked({
    gfm: true,
    walkTokens(token) {
      if (token.type !== 'link' && token.type !== 'image') return;
      if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(token.href)) return;
      const target = token.href.replace(/^\.\//, '');
      if (LOCAL_TARGETS[target]) token.href = LOCAL_TARGETS[target];
      else if (repoUrl) token.href = `${repoUrl}/blob/${ref}/${spike}/${target}`;
    },
  });
  return marked.parse(markdown);
}

// The build bakes in ages as of build time. This recomputes them from the
// current time on page load, so the site stays correct between deploys.
const LIVE_SCRIPT = `<script>
(() => {
  const DAY = 86400000;
  const LABELS = ${JSON.stringify(STATUSES)};
  const days = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
  const ago = (d) =>
    d === 0 ? 'today' : d === 1 ? '1 day ago' : d < 60 ? d + ' days ago'
    : d < 365 ? Math.floor(d / 30) + ' months ago' : (d / 365).toFixed(1) + ' years ago';
  for (const el of document.querySelectorAll('[data-ago]')) el.textContent = ago(days(el.dataset.ago));
  for (const el of document.querySelectorAll('.badge[data-last]')) {
    const d = days(el.dataset.last);
    const status = d > ${ORPHAN_DAYS} ? 'presumed-orphan' : d > ${IDLE_DAYS} ? 'idle' : 'active';
    el.className = 'badge s-' + status;
    el.lastChild.textContent = LABELS[status];
  }
  for (const el of document.querySelectorAll('[data-tally]')) {
    const count = document.querySelectorAll('.spikes .badge.s-' + el.dataset.tally).length;
    el.querySelector('b').textContent = count;
    el.hidden = count === 0;
  }
})();
</script>`;

function layout({ title, rootPath, body, now }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<link rel="stylesheet" href="${rootPath}style.css">
</head>
<body>
<main>
${body}
</main>
<footer>
<p>Built ${isoDate(now)}. A spike is <strong>idle</strong> after ${IDLE_DAYS} days without a commit and a
<strong>presumed orphan</strong> after ${ORPHAN_DAYS}, counted from today each time this page is opened.
<strong>Shelved</strong> and <strong>graduated</strong> are recorded by hand in <code>ORPHANS.md</code>.</p>
</footer>
${LIVE_SCRIPT}
</body>
</html>
`;
}

// Shelved and graduated are fixed. The rest carry the last-activity timestamp
// so the browser can recompute the status when the page is opened.
function badge(spike) {
  const live = spike.registry ? '' : ` data-last="${spike.lastActivityAt}"`;
  return `<span class="badge s-${spike.status}"${live}><span class="dot"></span>${esc(STATUSES[spike.status])}</span>`;
}

/** Returns HTML fragments (values here are dates and numbers, nothing to escape). */
function metaItems(spike, minutes = spike.readMinutes) {
  const items = [];
  if (spike.started) items.push(`Started ${spike.started}`);
  items.push(
    `Last worked on ${spike.lastActivity} (<span data-ago="${spike.lastActivityAt}">${ago(spike.daysSinceActivity)}</span>)`,
  );
  items.push(`${minutes} min read`);
  if (spike.openQuestions) items.push(`${spike.openQuestions} open question${spike.openQuestions === 1 ? '' : 's'}`);
  return items;
}

function registryNote(spike) {
  const fields = spike.registry;
  if (!fields) {
    return spike.status === 'presumed-orphan'
      ? `<p class="note">No commits for over a year. Shelve it in <code>ORPHANS.md</code> or pick it back up.</p>`
      : '';
  }
  const parts = [];
  if (fields.shelved) parts.push(`Shelved ${esc(fields.shelved)}`);
  if (fields.graduated) parts.push(`Graduated ${esc(fields.graduated)}`);
  if (fields.why) parts.push(esc(fields.why));
  if (fields['new repo']) parts.push(`New repo: ${esc(fields['new repo'])}`);
  if (fields['revive if'] && fields['revive if'].toLowerCase() !== 'n/a') {
    parts.push(`Revive if: ${esc(fields['revive if'])}`);
  }
  return parts.length ? `<p class="note">${parts.join(' · ')}</p>` : '';
}

function docLinks(spike, { prefix, current, repoUrl, ref }) {
  const link = (key, href, label) =>
    key === current ? `<li><span aria-current="page">${label}</span></li>` : `<li><a href="${href}">${label}</a></li>`;
  const links = [link('notes', `${prefix}index.html`, 'Notes')];
  if (spike.hasPlan) links.push(link('plan', `${prefix}plan.html`, `Plan: ${esc(spike.planDecision)}`));
  if (spike.hasReport) links.push(link('report', `${prefix}report.html`, 'Report'));
  if (spike.hasPrototype) {
    links.push(
      repoUrl
        ? `<li><a href="${repoUrl}/tree/${ref}/${spike.name}/prototype">Prototype</a></li>`
        : `<li><span>Prototype</span></li>`,
    );
  }
  return `<ul class="docs">${links.join('')}</ul>`;
}

function renderIndex(spikes, options) {
  const tally = Object.entries(STATUSES)
    .map(([status, label]) => [status, label, spikes.filter((spike) => spike.status === status).length])
    .map(
      ([status, label, count]) =>
        `<li class="s-${status}" data-tally="${status}"${count ? '' : ' hidden'}><span class="dot"></span><b>${count}</b> ${esc(label)}</li>`,
    )
    .join('');

  const rows = spikes
    .map(
      (spike) => `<li class="spike">
<div class="spike-head"><h2><a href="${spike.name}/index.html">${esc(spike.name)}</a></h2>${badge(spike)}</div>
${spike.summary ? `<p class="summary">${esc(spike.summary)}</p>` : ''}
${registryNote(spike)}
<ul class="meta">${metaItems(spike)
        .map((item) => `<li>${item}</li>`)
        .join('')}</ul>
${docLinks(spike, { ...options, prefix: `${spike.name}/` })}
</li>`,
    )
    .join('\n');

  const body = `<header class="top">
<h1>Spikes</h1>
<p class="lede">Every time-boxed exploration in this repo: what is being worked on, what went quiet, and what was shelved or graduated.</p>
<ul class="tally">${tally}</ul>
</header>
${spikes.length ? `<ol class="spikes">\n${rows}\n</ol>` : '<p>No spikes yet.</p>'}`;
  return layout({ title: 'Spikes: status', rootPath: '', body, now: options.now });
}

function renderSpikePage(spike, current, options) {
  const source = current === 'plan' ? spike.planText : spike.spikeText;
  const markdown = stripHeader(source, { fields: current !== 'plan' });
  const meta = metaItems(spike, readMinutes(source));
  const body = `<nav class="crumbs"><a href="../index.html">All spikes</a></nav>
<header class="top">
<div class="spike-head"><h1>${esc(spike.name)}</h1>${badge(spike)}</div>
${registryNote(spike)}
<ul class="meta">${meta.map((item) => `<li>${item}</li>`).join('')}</ul>
${docLinks(spike, { ...options, prefix: './', current })}
</header>
<article class="doc">
${renderMarkdown(markdown, { ...options, spike: spike.name })}
</article>`;
  const suffix = current === 'plan' ? 'plan' : 'notes';
  return layout({ title: `${spike.name}: ${suffix}`, rootPath: '../', body, now: options.now });
}

// ------------------------------------------------------------------ build

export function build({ root, out, now = new Date(), repoUrl = null, ref = 'main', git = gitDates }) {
  const result = collect({ root, now, git });
  if (result.errors.length) return result;

  const options = { now, repoUrl, ref };
  const here = path.dirname(fileURLToPath(import.meta.url));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(here, 'style.css'), path.join(out, 'style.css'));
  fs.writeFileSync(path.join(out, 'index.html'), renderIndex(result.spikes, options));
  fs.writeFileSync(
    path.join(out, 'status.json'),
    `${JSON.stringify(
      {
        generated: now.toISOString(),
        spikes: result.spikes.map(({ spikeText, planText, ...rest }) => rest),
      },
      null,
      2,
    )}\n`,
  );

  for (const spike of result.spikes) {
    const dir = path.join(out, spike.name);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'index.html'), renderSpikePage(spike, 'notes', options));
    if (spike.hasPlan) fs.writeFileSync(path.join(dir, 'plan.html'), renderSpikePage(spike, 'plan', options));
    if (spike.hasReport) fs.copyFileSync(path.join(root, spike.name, 'report.html'), path.join(dir, 'report.html'));
  }
  return result;
}

/**
 * Hosted builders often clone with depth 1, which would make every spike look
 * like it was last worked on at the newest commit. Fetch the rest if we can.
 */
function unshallow(root) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'true') return;
    git('fetch', '--unshallow', '--quiet');
  } catch {
    console.warn('warning: shallow git clone could not be deepened; "last worked on" dates may be wrong');
  }
}

function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const { GITHUB_ACTIONS, GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_SHA } = process.env;

  const root = path.resolve(option('--root') ?? path.join(here, '..'));
  unshallow(root);

  const result = build({
    root,
    out: path.resolve(option('--out') ?? path.join(here, 'dist')),
    now: option('--now') ? new Date(option('--now')) : new Date(),
    repoUrl: GITHUB_REPOSITORY ? `${GITHUB_SERVER_URL ?? 'https://github.com'}/${GITHUB_REPOSITORY}` : null,
    ref: GITHUB_SHA ?? 'main',
  });

  for (const warning of result.warnings) console.warn(GITHUB_ACTIONS ? `::warning::${warning}` : `warning: ${warning}`);
  for (const error of result.errors) console.error(GITHUB_ACTIONS ? `::error::${error}` : `error: ${error}`);
  if (result.errors.length) {
    console.error('Site not built.');
    process.exit(1);
  }
  for (const spike of result.spikes) {
    console.log(`${STATUSES[spike.status].padEnd(16)} ${spike.name.padEnd(24)} last worked on ${spike.lastActivity} (${spike.lastActivitySource})`);
  }
  console.log(`Built ${result.spikes.length} spikes.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
