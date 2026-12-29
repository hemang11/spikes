#!/usr/bin/env node
// Builds the static status site for this repo: one index page listing every
// spike with a derived status, plus pages for each spike's SPIKE.md and for
// everything SPIKE.md links to inside the spike folder. See AGENTS.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

export const IDLE_DAYS = 30;
export const ORPHAN_DAYS = 365;
export const PAGE_SIZE = 7;

const DAY_MS = 86_400_000;
const FIELD = /^- \*\*(.+?):\*\*\s*(.*)$/;
// Root folders that are tooling, not spikes (this generator lives in site/).
const NOT_SPIKES = new Set(['site', 'node_modules']);
const MAX_DOC_LINKS = 8;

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

// ------------------------------------------------------------- references
//
// SPIKE.md is the only required file. Whatever it links to with a relative
// link is part of the spike: linked markdown is rendered as a page (and its
// own links are followed), linked HTML and images are copied, and linked
// folders or other files point at the repository.

const isExternal = (href) => /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href);

function extractLinks(markdown) {
  const links = [];
  new Marked({
    gfm: true,
    walkTokens(token) {
      if (token.type === 'link' || token.type === 'image') {
        links.push({ href: token.href, text: token.text ?? '', image: token.type === 'image' });
      }
    },
  }).parse(markdown);
  return links;
}

/** Path of a link target relative to the spike folder, or null for a link to nowhere. */
function resolveRef(fromDoc, href) {
  let target = href.split('#')[0].split('?')[0];
  try {
    target = decodeURI(target);
  } catch {
    // keep the raw path
  }
  if (!target) return null;
  return path.posix.normalize(path.posix.join(path.posix.dirname(fromDoc), target)).replace(/\/$/, '');
}

/** Where a spike file lands in the built site, relative to the spike's folder. */
function outPath(docPath) {
  if (docPath === 'SPIKE.md') return 'index.html';
  return docPath.replace(/\.(md|ipynb)$/i, '.html');
}

/** The spike's shareable report: a first-class deliverable, not just another link. */
const isReport = (ref) => ref.path.toLowerCase() === 'report.html';

const isLocal = (ref) => ['md', 'notebook', 'html', 'asset'].includes(ref.kind);

export function collectRefs({ dir, name, spikeText }) {
  const refs = new Map();
  const docs = new Map([['SPIKE.md', spikeText]]);
  const warnings = new Set();
  const queue = ['SPIKE.md'];

  while (queue.length) {
    const from = queue.shift();
    for (const link of extractLinks(docs.get(from))) {
      if (isExternal(link.href)) continue;
      const target = resolveRef(from, link.href);
      if (!target || target === '.' || target === 'SPIKE.md') continue;
      if (target.startsWith('..')) {
        warnings.add(`${name}/${from}: link "${link.href}" points outside the spike folder`);
        continue;
      }
      const file = path.join(dir, target);
      if (!fs.existsSync(file)) {
        warnings.add(`${name}/${from}: broken link "${link.href}"`);
        continue;
      }
      let ref = refs.get(target);
      if (!ref) {
        let kind = 'file';
        if (fs.statSync(file).isDirectory()) kind = 'dir';
        else if (/\.md$/i.test(target)) kind = 'md';
        else if (/\.ipynb$/i.test(target)) kind = 'notebook';
        else if (/\.html?$/i.test(target)) kind = 'html';
        ref = { path: target, label: plainText(link.text) || target, kind, direct: false };
        refs.set(target, ref);
        if (kind === 'md') {
          docs.set(target, fs.readFileSync(file, 'utf8'));
          queue.push(target);
        }
        // Notebooks are rendered as pages too, but their links are not followed.
        if (kind === 'notebook') docs.set(target, fs.readFileSync(file, 'utf8'));
      }
      if (link.image && ref.kind === 'file') ref.kind = 'asset';
      if (from === 'SPIKE.md') ref.direct = true;
    }
  }

  const list = [...refs.values()];
  for (const entry of fs.readdirSync(dir)) {
    if (entry.startsWith('.') || entry === 'SPIKE.md') continue;
    if (!list.some((ref) => ref.path === entry || ref.path.startsWith(`${entry}/`))) {
      warnings.add(`${name}/${entry}: not linked from SPIKE.md (link it, or remove it)`);
    }
  }
  const outputs = new Map([['index.html', 'SPIKE.md']]);
  for (const ref of list.filter(isLocal)) {
    const clash = outputs.get(outPath(ref.path));
    if (clash) warnings.add(`${name}/${ref.path}: would overwrite the page built from ${clash}`);
    else outputs.set(outPath(ref.path), ref.path);
  }
  return { refs: list, docs, warnings: [...warnings] };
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
    const { refs, docs, warnings: refWarnings } = collectRefs({ dir, name, spikeText });
    const plan = docs.has('PLAN.md') ? parseDoc(docs.get('PLAN.md')) : null;
    const entry = registry.get(name) ?? null;

    for (const key of ['started', 'last updated', 'status']) {
      if (!doc.fields[key]) warnings.push(`${name}/SPIKE.md: header field "${key}" is missing`);
    }
    warnings.push(...refWarnings);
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
      refs,
      hasReport: refs.some(isReport),
      registry: entry?.fields ?? null,
      docs,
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

/** Link from the page built for `fromDoc` to another file of the same spike. */
function relativeHref(fromDoc, target) {
  return path.posix.relative(path.posix.dirname(outPath(fromDoc)), outPath(target));
}

/** href for a reference: a built page or copied file when local, otherwise the repository. */
function refHref(spike, ref, { repoUrl, ref: gitRef }, local) {
  if (isLocal(ref)) return local(ref.path);
  if (!repoUrl) return null;
  return `${repoUrl}/${ref.kind === 'dir' ? 'tree' : 'blob'}/${gitRef}/${spike.name}/${ref.path}`;
}

function renderMarkdown(markdown, { spike, docPath, ...options }) {
  const byPath = new Map(spike.refs.map((ref) => [ref.path, ref]));
  const marked = new Marked({
    gfm: true,
    walkTokens(token) {
      if (token.type !== 'link' && token.type !== 'image') return;
      if (isExternal(token.href)) return;
      const target = resolveRef(docPath, token.href);
      const fragment = token.href.includes('#') ? token.href.slice(token.href.indexOf('#')) : '';
      if (target === 'SPIKE.md') {
        token.href = relativeHref(docPath, 'SPIKE.md') + fragment;
        return;
      }
      const ref = byPath.get(target);
      if (!ref) return;
      const href = refHref(spike, ref, options, (to) => relativeHref(docPath, to));
      if (href) token.href = href + (isLocal(ref) ? fragment : '');
    },
  });
  return marked.parse(markdown);
}

const ANSI = /\u001b\[[0-9;]*m/g;
const cellText = (value) => [].concat(value ?? []).join('');

function parseNotebook(text) {
  try {
    const cells = JSON.parse(text).cells;
    return Array.isArray(cells) ? cells : null;
  } catch {
    return null;
  }
}

/** Prose of a notebook (its markdown cells), for the reading-time estimate. */
function notebookProse(text) {
  return (parseNotebook(text) ?? [])
    .filter((cell) => cell.cell_type === 'markdown')
    .map((cell) => cellText(cell.source))
    .join('\n\n');
}

/** Jupyter notebook as static HTML: markdown cells, code cells, and their saved outputs. */
function renderNotebook(text, context) {
  const cells = parseNotebook(text);
  if (!cells) return '<p class="note">This notebook could not be read.</p>';
  return cells
    .map((cell) => {
      const source = cellText(cell.source);
      if (cell.cell_type === 'markdown') return renderMarkdown(source, context);
      if (cell.cell_type !== 'code' || !source.trim()) return '';
      const outputs = (cell.outputs ?? [])
        .map((output) => {
          if (output.output_type === 'stream') return `<pre class="out">${esc(cellText(output.text))}</pre>`;
          if (output.output_type === 'error') {
            return `<pre class="out">${esc(cellText((output.traceback ?? []).join('\n')).replace(ANSI, ''))}</pre>`;
          }
          const data = output.data ?? {};
          if (data['image/png']) {
            return `<img alt="Cell output" src="data:image/png;base64,${esc(cellText(data['image/png']).replace(/\s/g, ''))}">`;
          }
          return data['text/plain'] ? `<pre class="out">${esc(cellText(data['text/plain']))}</pre>` : '';
        })
        .join('\n');
      return `<div class="cell">\n<pre><code>${esc(source)}</code></pre>\n${outputs}\n</div>`;
    })
    .join('\n');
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

  // Index page: sorting and paging, kept in the URL (?sort=modified&dir=asc&page=2).
  const list = document.querySelector('.spikes');
  if (list) {
    const SIZE = ${PAGE_SIZE};
    const ORDER = Object.keys(LABELS);
    const rows = Array.from(list.children);
    const pages = Math.ceil(rows.length / SIZE);
    const sorter = document.querySelector('.sorter');
    const select = sorter.querySelector('select');
    const pager = document.querySelector('.pager');
    const [prev, label, next] = pager.children;
    const rank = (row) => ORDER.findIndex((status) => row.querySelector('.badge').classList.contains('s-' + status));
    const toggle = sorter.querySelector('button');
    // d is 1 for the default direction (newest or most active first), -1 for reversed.
    // A spike with no date always sorts last.
    const byDate = (key) => (a, b, d) => {
      const x = a.dataset[key] || '';
      const y = b.dataset[key] || '';
      if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
      return d * y.localeCompare(x);
    };
    const SORTS = {
      status: (a, b, d) => d * (rank(a) - rank(b)) || byDate('modified')(a, b, d),
      modified: byDate('modified'),
      created: byDate('created'),
    };
    const DIRECTIONS = {
      status: ['Active first', 'Shelved first'],
      modified: ['Newest first', 'Oldest first'],
      created: ['Newest first', 'Oldest first'],
    };
    let reversed = false;
    let page = 1;
    const clamp = (value) => Math.min(pages, Math.max(1, value || 1));
    const render = () => {
      const d = reversed ? -1 : 1;
      const direction = DIRECTIONS[select.value][reversed ? 1 : 0];
      toggle.textContent = reversed ? '\\u2191' : '\\u2193';
      toggle.title = direction;
      toggle.setAttribute('aria-label', 'Order: ' + direction + '. Click to reverse.');
      toggle.setAttribute('aria-pressed', String(reversed));
      rows.sort((a, b) => SORTS[select.value](a, b, d)).forEach((row, i) => {
        list.appendChild(row);
        row.hidden = Math.floor(i / SIZE) + 1 !== page;
      });
      label.textContent = 'Page ' + page + ' of ' + pages;
      prev.disabled = page === 1;
      next.disabled = page === pages;
    };
    const read = () => {
      const params = new URLSearchParams(location.search);
      select.value = SORTS[params.get('sort')] ? params.get('sort') : 'status';
      reversed = params.get('dir') === 'asc';
      page = clamp(Number(params.get('page')));
      render();
    };
    const go = (target) => {
      page = clamp(target);
      const url = new URL(location.href);
      if (select.value === 'status') url.searchParams.delete('sort');
      else url.searchParams.set('sort', select.value);
      if (reversed) url.searchParams.set('dir', 'asc');
      else url.searchParams.delete('dir');
      if (page === 1) url.searchParams.delete('page');
      else url.searchParams.set('page', page);
      history.pushState(null, '', url);
      render();
    };
    prev.addEventListener('click', () => { go(page - 1); scrollTo(0, 0); });
    next.addEventListener('click', () => { go(page + 1); scrollTo(0, 0); });
    select.addEventListener('change', () => { reversed = false; go(1); });
    toggle.addEventListener('click', () => { reversed = !reversed; go(1); });
    addEventListener('popstate', read);
    sorter.hidden = rows.length < 2;
    pager.hidden = pages < 2;
    read();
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
<link rel="icon" type="image/svg+xml" href="${rootPath}favicon.svg">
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
    `Last worked on <span data-ago="${spike.lastActivityAt}" title="${spike.lastActivity}">${ago(spike.daysSinceActivity)}</span>`,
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

/**
 * Notes, then the report (highlighted), then the other files SPIKE.md links to
 * directly. Inline images are content, not documents, so they get no entry.
 * `local` maps a spike file to an href.
 */
function docLinks(spike, options, { local, current = null }) {
  const item = (docPath, href, label, primary = false) => {
    const text = esc(label.length > 40 ? `${label.slice(0, 39)}…` : label);
    if (docPath === current) return `<li><span aria-current="page">${text}</span></li>`;
    if (!href) return `<li><span>${text}</span></li>`;
    return `<li><a${primary ? ' class="primary"' : ''} href="${esc(href)}">${text}</a></li>`;
  };
  const direct = spike.refs.filter((ref) => ref.direct && ref.kind !== 'asset');
  const report = direct.find(isReport);
  const others = direct.filter((ref) => ref !== report);

  const links = [item('SPIKE.md', local('SPIKE.md'), 'Notes')];
  if (report) links.push(item(report.path, local(report.path), 'Report', true));
  for (const ref of others.slice(0, MAX_DOC_LINKS)) {
    const label = ref.path === 'PLAN.md' ? `Plan: ${spike.planDecision}` : ref.label;
    links.push(item(ref.path, refHref(spike, ref, options, local), label));
  }
  if (others.length > MAX_DOC_LINKS) links.push(`<li><span>+${others.length - MAX_DOC_LINKS} more</span></li>`);
  return `<ul class="docs">${links.join('')}</ul>`;
}

// Both controls are revealed by the page script: the sorter when there is more
// than one spike, the pager when there are more than PAGE_SIZE. Without
// JavaScript the whole list stays visible in build order (by status).
const SORTER = `<div class="sorter" hidden>
<label>Sort by <select>
<option value="status">Status</option>
<option value="modified">Last modified</option>
<option value="created">Date created</option>
</select></label>
<button type="button" title="Reverse order"></button>
</div>`;

const PAGER = `<nav class="pager" aria-label="Pages" hidden>
<button type="button">Previous</button><span aria-live="polite"></span><button type="button">Next</button>
</nav>`;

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
      (spike) => `<li class="spike" data-created="${spike.started ?? ''}" data-modified="${spike.lastActivityAt}">
<div class="spike-head"><h2><a href="${spike.name}/index.html">${esc(spike.name)}</a></h2>${badge(spike)}</div>
${spike.summary ? `<p class="summary">${esc(spike.summary)}</p>` : ''}
${registryNote(spike)}
<ul class="meta">${metaItems(spike)
        .map((item) => `<li>${item}</li>`)
        .join('')}</ul>
${docLinks(spike, options, { local: (to) => `${spike.name}/${outPath(to)}` })}
</li>`,
    )
    .join('\n');

  const body = `<header class="top">
<h1><a href="index.html">Spikes</a></h1>
<p class="lede">Things that seemed curious, on their way to getting built.</p>
<ul class="tally">${tally}</ul>
</header>
${spikes.length ? `${SORTER}\n<ol class="spikes">\n${rows}\n</ol>\n${PAGER}` : '<p>No spikes yet.</p>'}`;
  return layout({ title: 'Spikes: status', rootPath: '', body, now: options.now });
}

function renderSpikePage(spike, docPath, options) {
  const source = spike.docs.get(docPath);
  const isNotes = docPath === 'SPIKE.md';
  const isNotebook = /\.ipynb$/i.test(docPath);
  const context = { ...options, spike, docPath };
  const rootPath = '../'.repeat(outPath(docPath).split('/').length);
  const meta = metaItems(spike, readMinutes(isNotebook ? notebookProse(source) : source));
  let content;
  if (isNotebook) {
    const onRepo = options.repoUrl
      ? `<p class="note">Saved outputs of <code>${esc(docPath)}</code>. <a href="${options.repoUrl}/blob/${options.ref}/${spike.name}/${docPath}">Open the notebook in the repository</a> to run it.</p>\n`
      : '';
    content = onRepo + renderNotebook(source, context);
  } else {
    content = renderMarkdown(stripHeader(source, { fields: isNotes }), context);
  }
  const body = `<nav class="crumbs"><a href="${rootPath}index.html">All spikes</a></nav>
<header class="top">
<div class="spike-head"><h1>${esc(spike.name)}</h1>${badge(spike)}</div>
${registryNote(spike)}
<ul class="meta">${meta.map((item) => `<li>${item}</li>`).join('')}</ul>
${docLinks(spike, options, { local: (to) => relativeHref(docPath, to), current: docPath })}
</header>
<article class="doc">
${content}
</article>`;
  return layout({ title: `${spike.name}: ${isNotes ? 'notes' : docPath}`, rootPath, body, now: options.now });
}

// ------------------------------------------------------------------ build

export function build({ root, out, now = new Date(), repoUrl = null, ref = 'main', git = gitDates }) {
  const result = collect({ root, now, git });
  if (result.errors.length) return result;

  const options = { now, repoUrl, ref };
  const here = path.dirname(fileURLToPath(import.meta.url));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const asset of ['style.css', 'favicon.svg']) fs.copyFileSync(path.join(here, asset), path.join(out, asset));
  fs.writeFileSync(path.join(out, 'index.html'), renderIndex(result.spikes, options));
  fs.writeFileSync(
    path.join(out, 'status.json'),
    `${JSON.stringify(
      {
        generated: now.toISOString(),
        spikes: result.spikes.map(({ docs, ...rest }) => rest),
      },
      null,
      2,
    )}\n`,
  );

  for (const spike of result.spikes) {
    const write = (relative, action) => {
      const file = path.join(out, spike.name, relative);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      action(file);
    };
    // Copied files first, so a rendered page wins if two sources share an output path.
    for (const ref of spike.refs.filter((item) => item.kind === 'html' || item.kind === 'asset')) {
      write(ref.path, (file) => fs.copyFileSync(path.join(root, spike.name, ref.path), file));
    }
    for (const docPath of [...spike.docs.keys()].reverse()) {
      write(outPath(docPath), (file) => fs.writeFileSync(file, renderSpikePage(spike, docPath, options)));
    }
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

function gitOutput(root, ...args) {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch {
    return null;
  }
}

/** Browsable https URL for a git remote, with any credentials dropped. Null if it is not recognisable. */
export function normalizeRemote(remote) {
  const match = remote?.match(/^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?([^/:]+)(?::\d+)?[/:](.+?)(?:\.git)?\/?$/i);
  return match ? `https://${match[1]}/${match[2]}` : null;
}

function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const { GITHUB_ACTIONS, GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_SHA, CF_PAGES_COMMIT_SHA } = process.env;

  const root = path.resolve(option('--root') ?? path.join(here, '..'));
  unshallow(root);

  const result = build({
    root,
    out: path.resolve(option('--out') ?? path.join(here, 'dist')),
    now: option('--now') ? new Date(option('--now')) : new Date(),
    // GitHub Actions says where the repo is; other builders (Cloudflare Pages) do not, so ask git.
    repoUrl: GITHUB_REPOSITORY
      ? `${GITHUB_SERVER_URL ?? 'https://github.com'}/${GITHUB_REPOSITORY}`
      : normalizeRemote(gitOutput(root, 'remote', 'get-url', 'origin')),
    ref: GITHUB_SHA ?? CF_PAGES_COMMIT_SHA ?? gitOutput(root, 'rev-parse', 'HEAD') ?? 'live',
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
