#!/usr/bin/env node
// Builds the static status site for this repo: one index page listing every
// spike with a derived status, a page for each spike's SPIKE.md, and a
// browsable view of each spike's research/ folder. See AGENTS.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Marked, Renderer } from 'marked';
import { build as bundle } from 'esbuild';
import { diagramRenderer } from './diagrams.mjs';

export const IDLE_DAYS = 30;
export const DORMANT_DAYS = 365;
export const PAGE_SIZE = 7;

const DAY_MS = 86_400_000;
const FIELD = /^- \*\*(.+?):\*\*\s*(.*)$/;
// Root folders that are tooling, not spikes (this generator lives in site/).
const NOT_SPIKES = new Set(['site', 'node_modules']);

// The statuses a spike can show, in the order of the tally on the index page.
export const STATUSES = {
  active: 'Active',
  idle: 'Idle',
  dormant: 'Dormant',
  graduated: 'Graduated',
  shelved: 'Shelved',
};

// ---------------------------------------------------------------- parsing

/** ORPHANS.md -> Map(name -> { state: 'shelved', fields }). Only shelved spikes are listed there. */
export function parseOrphans(text) {
  const registry = new Map();
  let current = null;
  for (const line of text.split('\n')) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      current = { state: 'shelved', fields: {} };
      registry.set(heading[1], current);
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
 * Shelved comes from ORPHANS.md and graduated from the SPIKE.md header (both a
 * human decision).
 * Everything else is derived from how long ago the spike was last worked on.
 */
export function deriveStatus({ registryState, lastActivity, now }) {
  if (registryState) return registryState;
  const days = daysBetween(lastActivity, now);
  if (days > DORMANT_DAYS) return 'dormant';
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

// ------------------------------------------------------------------ files
//
// A spike is SPIKE.md plus one optional folder, research/, holding everything
// else: notes, data, code, and the finished write-up (REPORT.md or
// report.html) and PLAN.md. Everything inside it is published and browsable.
// Nothing has to be linked.

/** The folders a spike may have, in display order, with their button labels. */
export const FOLDERS = { research: 'Research' };
/** The finished write-up: listed first in the research view, and opened by clicking it. */
const isReportFile = (node) => node.type === 'file' && /^research\/report\.(md|html?)$/i.test(node.path);
const isPlanFile = (node) => node.type === 'file' && /^research\/plan\.md$/i.test(node.path);
/** The report, then the plan, then folders, then the other files. */
const pinRank = (node) => (isReportFile(node) ? 0 : isPlanFile(node) ? 1 : 2);
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024;
const SKIPPED_NAMES = new Set(['node_modules', 'venv']);
const SECRET_NAME = /(^id_rsa|\.pem$|\.key$|\.p12$|\.pfx$)/i;
const IMAGE_NAME = /\.(png|jpe?g|gif|svg|webp|avif)$/i;
const KIND_LABELS = {
  md: 'Markdown',
  notebook: 'Notebook',
  html: 'Web page',
  image: 'Image',
  text: 'Text',
  binary: 'File',
};

const isExternal = (href) => /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href);

/**
 * Never published: dotfiles (.env, .venv, .git), anything starting with an
 * underscore (__pycache__, or a folder the author wants kept off the site),
 * dependency folders, and key material.
 */
const isSkipped = (name) =>
  name.startsWith('.') || name.startsWith('_') || SKIPPED_NAMES.has(name) || SECRET_NAME.test(name);

function fileKind(file, name, size) {
  if (/\.md$/i.test(name)) return 'md';
  if (/\.ipynb$/i.test(name)) return 'notebook';
  if (/\.html?$/i.test(name)) return 'html';
  if (IMAGE_NAME.test(name)) return 'image';
  if (size > MAX_TEXT_BYTES) return 'binary';
  const buffer = Buffer.alloc(Math.min(size, 8000));
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, buffer, 0, buffer.length, 0);
  fs.closeSync(fd);
  return buffer.includes(0) ? 'binary' : 'text';
}

/**
 * Files shown on a generated page of their own, under the site header and
 * footer, so there is always a way back. Images and downloads open as the file itself.
 */
const hasPage = (node) => node.type === 'file' && ['md', 'notebook', 'text', 'html'].includes(node.kind);

// A web page is shown inside the site page in a frame with no border and no
// scrollbar of its own, at the same width as every other page. The copy of
// the page tells its host how tall it is, sends link clicks to the whole
// window instead of the frame, and marks itself with a `framed` class on
// <html> so its own styles can drop outer padding and line up with the header.
const FRAME_CHILD = `<script>(()=>{if(parent===window)return;document.documentElement.classList.add('framed');const send=()=>parent.postMessage({spikeFrameHeight:document.documentElement.scrollHeight},'*');new ResizeObserver(send).observe(document.documentElement);addEventListener('load',send);addEventListener('click',(e)=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.target&&!a.getAttribute('href').startsWith('#'))a.target='_top';},true);send();})();</script>`;
const FRAME_HOST = `<script>addEventListener('message',(e)=>{const f=document.querySelector('iframe.embed');if(f&&e.source===f.contentWindow&&e.data&&e.data.spikeFrameHeight)f.style.height=e.data.spikeFrameHeight+'px';});</script>`;

/** The published copy of a web page: the original plus the script that lets it sit in the site page. */
function framedCopy(html) {
  const at = html.toLowerCase().lastIndexOf('</body>');
  return at < 0 ? html + FRAME_CHILD : html.slice(0, at) + FRAME_CHILD + html.slice(at);
}

function extractLinks(markdown) {
  const links = [];
  new Marked({
    gfm: true,
    walkTokens(token) {
      if (token.type === 'link' || token.type === 'image') links.push({ href: token.href });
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

/** One folder as a tree: sub-folders first, then files, both by name. Empty folders are dropped. */
function walk(spikeDir, rel, name, warnings) {
  const dirs = [];
  const files = [];
  const listed = fs
    .readdirSync(path.join(spikeDir, rel), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of listed) {
    if (isSkipped(entry.name)) continue;
    const entryPath = `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      const child = walk(spikeDir, entryPath, name, warnings);
      if (child.entries.length) dirs.push(child);
      continue;
    }
    if (!entry.isFile()) continue;
    const file = path.join(spikeDir, entryPath);
    const { size } = fs.statSync(file);
    if (size > MAX_FILE_BYTES) {
      warnings.push(`${name}/${entryPath}: larger than 5 MB, not published`);
      continue;
    }
    files.push({ type: 'file', path: entryPath, name: entry.name, size, kind: fileKind(file, entry.name, size) });
  }
  // The site writes index.html into every folder and <file>.html beside every rendered file.
  const generated = new Set(['index.html', ...files.filter(hasPage).map((file) => `${file.name}.html`)]);
  const kept = files.filter((file) => {
    if (!generated.has(file.name)) return true;
    warnings.push(`${name}/${file.path}: clashes with a page the site generates, not published (rename it)`);
    return false;
  });
  const entries = [...dirs, ...kept];
  // Stable sort: only the report and the plan move, to the front.
  entries.sort((a, b) => pinRank(a) - pinRank(b));
  return { type: 'dir', path: rel, name: path.posix.basename(rel), entries };
}

export function collectFiles({ dir, name, spikeText }) {
  const warnings = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'SPIKE.md') continue;
    if (Object.hasOwn(FOLDERS, entry.name) && entry.isDirectory()) continue;
    warnings.push(`${name}/${entry.name}: only SPIKE.md and research/ belong at the spike root (move it into research/)`);
  }

  const folders = {};
  const byPath = new Map();
  const docs = new Map([['SPIKE.md', spikeText]]);
  const index = (node) => {
    byPath.set(node.path, node);
    if (node.type === 'dir') node.entries.forEach(index);
    else if (hasPage(node)) docs.set(node.path, fs.readFileSync(path.join(dir, node.path), 'utf8'));
  };
  for (const folder of Object.keys(FOLDERS)) {
    const abs = path.join(dir, folder);
    const tree = fs.existsSync(abs) && fs.statSync(abs).isDirectory() ? walk(dir, folder, name, warnings) : null;
    folders[folder] = tree?.entries.length ? tree : null;
    if (folders[folder]) index(folders[folder]);
  }

  for (const [from, text] of docs) {
    if (from !== 'SPIKE.md' && byPath.get(from).kind !== 'md') continue;
    for (const link of extractLinks(text)) {
      if (isExternal(link.href)) continue;
      const target = resolveRef(from, link.href);
      if (!target || target === '.' || target === 'SPIKE.md' || byPath.has(target)) continue;
      if (target.startsWith('..')) warnings.push(`${name}/${from}: link "${link.href}" points outside the spike folder`);
      else if (!fs.existsSync(path.join(dir, target))) warnings.push(`${name}/${from}: broken link "${link.href}"`);
    }
  }
  return { folders, byPath, docs, warnings: [...new Set(warnings)] };
}

const countFiles = (node) =>
  !node ? 0 : node.type === 'file' ? 1 : node.entries.reduce((total, entry) => total + countFiles(entry), 0);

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
    const { folders, byPath, docs, warnings: fileWarnings } = collectFiles({ dir, name, spikeText });
    const planFile = folders.research?.entries.find(isPlanFile);
    const plan = planFile ? parseDoc(docs.get(planFile.path)) : null;
    const entry = registry.get(name) ?? null;

    for (const key of ['started', 'last updated', 'status']) {
      if (!doc.fields[key]) warnings.push(`${name}/SPIKE.md: header field "${key}" is missing`);
    }
    warnings.push(...fileWarnings);
    const headerStatus = (doc.fields.status ?? '').toLowerCase();
    if (entry && headerStatus && !headerStatus.startsWith(entry.state)) {
      warnings.push(`${name}/SPIKE.md: Status is "${doc.fields.status}" but ORPHANS.md says ${entry.state}`);
    }
    if (!entry && headerStatus.startsWith('shelved')) {
      warnings.push(`${name}/SPIKE.md: Status is "${doc.fields.status}" but ORPHANS.md has no entry`);
    }
    // Graduation is recorded in the spike's own header, with the plan as the handoff.
    const graduated = !entry && headerStatus.startsWith('graduated');
    if (graduated) {
      for (const key of ['graduated', 'new repo']) {
        if (!doc.fields[key]) warnings.push(`${name}/SPIKE.md: graduated, but header field "${key}" is missing`);
      }
      if (!plan) warnings.push(`${name}/: graduated, but research/PLAN.md is missing`);
    }

    const commits = git(root, name);
    // The header's Last updated line comes first: it is set when the spike is
    // really edited, while any commit touching the folder moves the git date.
    const updated = parseDate(doc.fields['last updated']);
    const startedDate = parseDate(doc.fields.started);
    let lastActivity;
    let lastActivitySource;
    if (updated) {
      lastActivity = updated;
      lastActivitySource = 'header';
    } else if (commits.length) {
      lastActivity = new Date(Math.max(...commits.map((date) => date.getTime())));
      lastActivitySource = 'git';
    } else if (startedDate) {
      lastActivity = startedDate;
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
      status: deriveStatus({ registryState: entry?.state ?? (graduated ? 'graduated' : undefined), lastActivity, now }),
      started: started ? isoDate(started) : null,
      lastActivity: isoDate(lastActivity),
      lastActivityAt: lastActivity.toISOString(),
      lastActivitySource,
      daysSinceActivity: daysBetween(lastActivity, now),
      commits: commits.length,
      readMinutes: readMinutes(spikeText),
      openQuestions: (doc.sections.get('open questions') ?? []).filter((line) => /^\d+\.\s/.test(line)).length,
      planDecision: plan ? (plan.fields.decision ?? 'pending') : null,
      planPath: plan ? planFile.path : null,
      files: countFiles(folders.research),
      hasReport: Boolean(folders.research?.entries.some(isReportFile)),
      registry:
        entry?.fields ??
        (graduated ? { graduated: doc.fields.graduated, 'new repo': doc.fields['new repo'] } : null),
      folders,
      byPath,
      docs,
    });
  }

  for (const name of registry.keys()) {
    if (!fs.existsSync(path.join(root, name))) warnings.push(`ORPHANS.md: "${name}" has no folder`);
  }

  // Last worked on first, whatever the status.
  spikes.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt) || a.name.localeCompare(b.name));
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

/**
 * A document in research/ or report/ that repeats the spike's own header (the
 * spike name as its title, and the Started, Last updated and Status fields)
 * gets those lines dropped: the page header already shows them.
 */
export function stripRepeatedHeader(markdown, spike) {
  const repeated = new Set(['started', 'last updated', 'status']);
  const kept = [];
  let inHeader = true;
  for (const line of markdown.split('\n')) {
    if (inHeader) {
      const title = line.match(/^#\s+(.+)$/);
      if (title && [spike.name, spike.title].includes(title[1].trim())) continue;
      if (/^##\s+/.test(line) || line.trim().startsWith('```')) inHeader = false;
      else if (repeated.has(line.match(FIELD)?.[1].toLowerCase())) continue;
    }
    kept.push(line);
  }
  return kept.join('\n').replace(/^\n+/, '');
}

/** Where a spike file or folder is opened in the built site, relative to the spike's folder. */
function pagePath(node) {
  if (node.type === 'dir') return `${node.path}/index.html`;
  return hasPage(node) ? `${node.path}.html` : node.path;
}

/** The page a document's own links are relative to. A folder view sits beside its files, so this holds there too. */
const docOut = (docPath) => (docPath === 'SPIKE.md' ? 'index.html' : `${docPath}.html`);

/** Relative, URL-encoded link from one built page to another output path of the same spike. */
function hrefFrom(fromOut, toOut) {
  const relative = path.posix.relative(path.posix.dirname(fromOut), toOut);
  return relative
    .split('/')
    .map((part) => (part === '..' ? part : encodeURIComponent(part)))
    .join('/');
}

function renderMarkdown(markdown, { spike, docPath, renderDiagram }) {
  const from = docOut(docPath);
  const marked = new Marked({
    gfm: true,
    async: true,
    renderer: {
      code(token) {
        const source = Renderer.prototype.code.call(this, token);
        if (token.legacyFlowchart) return `<div data-flowchart>${source}</div>\n`;
        if (token.diagramError) return `<p class="note">Could not render this diagram.</p>\n${source}`;
        if (!token.diagram) return source;
        const { src, width, height, alt } = token.diagram;
        return `<div class="diagram-view">
<label class="diagram-fit" hidden><input type="checkbox"> Fit to width</label>
<div class="diagram-frame" tabindex="0" role="region" aria-label="Diagram"><img class="diagram" width="${width}" height="${height}" alt="${esc(alt)}" src="${src}"></div>
<details class="diagram-source"><summary>Diagram source</summary>${source}</details>
</div>\n`;
      },
    },
    walkTokens(token) {
      if (token.type === 'code') return renderDiagram(token, `${spike.name}/${docPath}`);
      if (token.type !== 'link' && token.type !== 'image') return;
      if (isExternal(token.href)) return;
      const target = resolveRef(docPath, token.href);
      const fragment = token.href.includes('#') ? token.href.slice(token.href.indexOf('#')) : '';
      if (target === 'SPIKE.md') {
        token.href = hrefFrom(from, 'index.html') + fragment;
        return;
      }
      const node = spike.byPath.get(target);
      if (node) token.href = hrefFrom(from, pagePath(node)) + fragment;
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
async function renderNotebook(text, context) {
  const cells = parseNotebook(text);
  if (!cells) return '<p class="note">This notebook could not be read.</p>';
  const fragments = await Promise.all(
    cells.map((cell) => {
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
    }),
  );
  return fragments.join('\n');
}

// The build bakes in ages as of build time. This recomputes them from the
// current time on page load, so the site stays correct between deploys.
const LIVE_SCRIPT = `<script>
(() => {
  for (const view of document.querySelectorAll('.diagram-view')) {
    const frame = view.querySelector('.diagram-frame');
    const image = frame.querySelector('img');
    const fit = view.querySelector('.diagram-fit');
    new ResizeObserver(([entry]) => {
      fit.hidden = Number(image.getAttribute('width')) <= entry.contentRect.width;
    }).observe(frame);
  }
  const DAY = 86400000;
  const LABELS = ${JSON.stringify(STATUSES)};
  const days = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
  const ago = (d) =>
    d === 0 ? 'today' : d === 1 ? '1 day ago' : d < 60 ? d + ' days ago'
    : d < 365 ? Math.floor(d / 30) + ' months ago' : (d / 365).toFixed(1) + ' years ago';
  for (const el of document.querySelectorAll('[data-ago]')) el.textContent = ago(days(el.dataset.ago));
  for (const el of document.querySelectorAll('.badge[data-last]')) {
    const d = days(el.dataset.last);
    const status = d > ${DORMANT_DAYS} ? 'dormant' : d > ${IDLE_DAYS} ? 'idle' : 'active';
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
    const rows = Array.from(list.children);
    const pages = Math.ceil(rows.length / SIZE);
    const sorter = document.querySelector('.sorter');
    const select = sorter.querySelector('select');
    const pager = document.querySelector('.pager');
    const [prev, label, next] = pager.children;
    const toggle = sorter.querySelector('button');
    // d is 1 for the default direction (newest first), -1 for reversed.
    // A spike with no date always sorts last.
    const byDate = (key) => (a, b, d) => {
      const x = a.dataset[key] || '';
      const y = b.dataset[key] || '';
      if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
      return d * y.localeCompare(x);
    };
    const SORTS = {
      modified: byDate('modified'),
      created: byDate('created'),
    };
    const DIRECTIONS = {
      modified: ['Newest first', 'Oldest first'],
      created: ['Newest first', 'Oldest first'],
    };
    let reversed = false;
    let page = 1;
    const clamp = (value) => Math.min(pages, Math.max(1, value || 1));
    const render = () => {
      const d = reversed ? -1 : 1;
      rows.sort((a, b) => SORTS[select.value](a, b, d)).forEach((row, i) => {
        list.appendChild(row);
        row.hidden = Math.floor(i / SIZE) + 1 !== page;
      });
      const direction = DIRECTIONS[select.value][reversed ? 1 : 0];
      toggle.textContent = reversed ? '\\u2191' : '\\u2193';
      toggle.title = direction;
      toggle.setAttribute('aria-label', 'Order: ' + direction + '. Click to reverse.');
      toggle.setAttribute('aria-pressed', String(reversed));
      label.textContent = 'Page ' + page + ' of ' + pages;
      prev.disabled = page === 1;
      next.disabled = page === pages;
    };
    const read = () => {
      const params = new URLSearchParams(location.search);
      select.value = SORTS[params.get('sort')] ? params.get('sort') : 'modified';
      reversed = params.get('dir') === 'asc';
      page = clamp(Number(params.get('page')));
      render();
    };
    const go = (target) => {
      page = clamp(target);
      const url = new URL(location.href);
      if (select.value === 'modified') url.searchParams.delete('sort');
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
<link rel="manifest" href="${rootPath}manifest.webmanifest">
<link rel="apple-touch-icon" href="${rootPath}icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Spikes">
<meta name="theme-color" content="#faf9f6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#151412" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="${rootPath}style.css">
</head>
<body>
<main>
${body}
</main>
<footer>
<p>Built ${isoDate(now)}. A spike is <strong>idle</strong> after ${IDLE_DAYS} days without an edit and a
<strong>dormant</strong> after ${DORMANT_DAYS}, counted from today each time this page is opened.
<strong>Shelved</strong> is recorded by hand in <code>ORPHANS.md</code>, <strong>graduated</strong> in the spike's own <code>SPIKE.md</code>.</p>
</footer>
${LIVE_SCRIPT}
${body.includes('<div data-flowchart>') ? `<script defer src="${rootPath}_assets/diagrams.js"></script>` : ''}
${body.includes('class="actions"') ? SHARE_SCRIPT : ''}
<script>
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('${rootPath}sw.js');
</script>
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

/** Returns HTML fragments. Pass `minutes: null` for pages with no prose to time. */
/** `base` is the path from the page being written to the spike's own folder. */
function metaItems(spike, base, minutes = spike.readMinutes) {
  const items = [];
  if (spike.started) items.push(`Started ${spike.started}`);
  items.push(
    `Last worked on <span data-ago="${spike.lastActivityAt}" title="${spike.lastActivity}">${ago(spike.daysSinceActivity)}</span>`,
  );
  if (minutes) items.push(`${minutes} min read`);
  if (spike.openQuestions) items.push(`${spike.openQuestions} open question${spike.openQuestions === 1 ? '' : 's'}`);
  if (spike.planDecision) {
    // The plan is the handoff, so the card links straight to it.
    const text = spike.planDecision.toLowerCase() === 'pursue' ? 'Read the plan' : `Plan: ${esc(spike.planDecision)}`;
    items.push(`<a href="${base}${encodeURI(docOut(spike.planPath))}">${text}</a>`);
  }
  return items;
}

function registryNote(spike) {
  const fields = spike.registry;
  if (!fields) {
    return spike.status === 'dormant'
      ? `<p class="note">Not worked on for over a year. Shelve it in <code>ORPHANS.md</code> or pick it back up.</p>`
      : '';
  }
  const parts = [];
  if (fields.shelved) parts.push(`Shelved ${esc(fields.shelved)}`);
  if (fields.graduated) parts.push(`Graduated ${esc(fields.graduated)}`);
  if (fields.why) parts.push(esc(fields.why));
  if (fields['new repo']) {
    const repo = fields['new repo'];
    // A web address is shown as a link; a bare name stays text.
    parts.push(`New repo: ${/^https?:\/\/\S+$/.test(repo) ? `<a href="${esc(repo)}">${esc(repo)}</a>` : esc(repo)}`);
  }
  if (fields['revive if'] && fields['revive if'].toLowerCase() !== 'n/a') {
    parts.push(`Revive if: ${esc(fields['revive if'])}`);
  }
  return parts.length ? `<p class="note">${parts.join(' · ')}</p>` : '';
}

/**
 * The only navigation a spike has: Notes, then one button per folder that
 * exists and has something to show. `local` maps an output path inside the
 * spike to an href; `current` is 'SPIKE.md' or a folder name.
 */
function docLinks(spike, { local, current = null }) {
  const item = (key, out, label) =>
    key === current
      ? `<li><span aria-current="page">${label}</span></li>`
      : `<li><a href="${esc(local(out))}">${label}</a></li>`;
  const links = [item('SPIKE.md', 'index.html', 'Notes')];
  for (const [folder, label] of Object.entries(FOLDERS)) {
    if (spike.folders[folder]) links.push(item(folder, `${folder}/index.html`, label));
  }
  return `<ul class="docs">${links.join('')}</ul>`;
}

// Both controls are revealed by the page script: the sorter when there is more
// than one spike, the pager when there are more than PAGE_SIZE. Without
// JavaScript the whole list stays visible in build order (last worked on first).
const SORTER = `<div class="sorter" hidden>
<label>Sort by <select>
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
<ul class="meta">${metaItems(spike, `${spike.name}/`)
        .map((item) => `<li>${item}</li>`)
        .join('')}</ul>
${docLinks(spike, { local: (out) => hrefFrom('index.html', `${spike.name}/${out}`) })}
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

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "research / calendar / notes.md", every folder but the last part linked to its view. */
function trail(nodePath, out) {
  const parts = nodePath.split('/');
  return parts
    .map((part, i) =>
      i === parts.length - 1
        ? `<span>${esc(part)}</span>`
        : `<a href="${esc(hrefFrom(out, `${parts.slice(0, i + 1).join('/')}/index.html`))}">${esc(part)}</a>`,
    )
    .join(' / ');
}

/** A file shown in place: rendered, embedded, or offered as a download, by kind. */
async function fileContent(spike, file, out, renderDiagram) {
  const raw = esc(hrefFrom(out, file.path));
  const name = esc(file.name);
  const context = { spike, docPath: file.path, renderDiagram };
  switch (file.kind) {
    case 'md':
      return renderMarkdown(stripRepeatedHeader(spike.docs.get(file.path), spike), context);
    case 'notebook':
      return `<p class="note">Saved outputs of <code>${name}</code>. <a href="${raw}" download>Download the notebook</a> to run it.</p>\n${await renderNotebook(spike.docs.get(file.path), context)}`;
    case 'text':
      return `<p class="note"><a href="${raw}">Open the raw file</a></p>\n<pre class="source"><code>${esc(spike.docs.get(file.path))}</code></pre>`;
    case 'html':
      return `<iframe class="embed" src="${raw}" title="${name}" scrolling="no"></iframe>\n${FRAME_HOST}`;
    case 'image':
      return `<img src="${raw}" alt="${name}">`;
    default:
      return `<p><a href="${raw}" download>Download ${name}</a> (${formatSize(file.size)})</p>`;
  }
}

/**
 * The file a folder view shows in place: its only file, when it has just one.
 * A web page is not shown in a listing; it opens from it on a page of its own.
 */
function shownFile(dir) {
  const only = dir.entries.length === 1 && dir.entries[0].type === 'file' ? dir.entries[0] : null;
  return only && only.kind !== 'html' ? only : null;
}

/**
 * A folder view: the listing, and when the folder holds a single file, that
 * file shown under it. The report is the first row, marked so it stands out.
 */
async function dirContent(spike, dir, out, renderDiagram) {
  const rows = dir.entries
    .map((entry) => {
      const href = esc(hrefFrom(out, pagePath(entry)));
      if (entry.type === 'dir') {
        const count = entry.entries.length;
        return `<tr><td><a href="${href}">${esc(entry.name)}/</a></td><td>Folder</td><td>${count} item${count === 1 ? '' : 's'}</td></tr>`;
      }
      const kind = isReportFile(entry) ? 'Report' : KIND_LABELS[entry.kind];
      return `<tr${isReportFile(entry) ? ' class="report"' : ''}><td><a href="${href}">${esc(entry.name)}</a></td><td>${kind}</td><td>${formatSize(entry.size)}</td></tr>`;
    })
    .join('\n');
  const listing = `<table class="listing">
<thead><tr><th>Name</th><th>Type</th><th>Size</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>`;
  const shown = shownFile(dir);
  if (!shown) return listing;
  return `${listing}\n<section class="preview">\n${await fileContent(spike, shown, out, renderDiagram)}\n</section>`;
}

// One page action beside "All spikes": open the device's share sheet (WhatsApp,
// copy link and the rest). Where the browser has no share sheet the button
// copies the link instead. It stays hidden until the script has run.
const SHARE_BUTTON = `<span class="actions"><span class="action-note" aria-live="polite"></span><button class="action" type="button" aria-label="Share this page" title="Share" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button></span>`;

const SHARE_SCRIPT = `<script>
(() => {
  const box = document.querySelector('.actions');
  if (!box || !(navigator.share || navigator.clipboard)) return;
  const note = box.querySelector('.action-note');
  const button = box.querySelector('.action');
  const say = (text) => {
    note.textContent = text;
    setTimeout(() => (note.textContent = ''), 2000);
  };
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url: location.href });
      await navigator.clipboard.writeText(location.href);
      say('Link copied');
    } catch (error) {
      if (error.name !== 'AbortError') say('Could not share');
    }
  });
})();
</script>`;

const TOC_MIN = 3;

/**
 * Gives every h2 and h3 in a rendered page an id and returns the page with a
 * contents list for the right-hand margin. Pages with fewer than TOC_MIN
 * headings get no list.
 */
export function withToc(html) {
  const seen = new Map();
  const entries = [];
  const body = html.replace(/<h([23])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g, (whole, level, attrs, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    if (!text) return whole;
    let id = /\sid="([^"]+)"/.exec(attrs)?.[1];
    if (!id) {
      const base =
        text
          .toLowerCase()
          .replace(/&[a-z0-9#]+;/g, '')
          .replace(/[^\p{L}\p{N}]+/gu, '-')
          .replace(/^-+|-+$/g, '') || 'section';
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      id = count ? `${base}-${count + 1}` : base;
    }
    entries.push({ level, id, text });
    return /\sid="/.test(attrs) ? whole : `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
  if (entries.length < TOC_MIN) return { body: html, toc: '' };
  const items = entries
    .map((entry) => `<li class="l${entry.level}"><a href="#${entry.id}">${entry.text}</a></li>`)
    .join('\n');
  return { body, toc: `<nav class="toc" aria-label="On this page">\n<details open>\n<summary>On this page</summary>\n<ul>\n${items}\n</ul>\n</details>\n</nav>\n` };
}

function renderPage(spike, { out, title, minutes = null, current = null, location = '', content }, options) {
  const rootPath = '../'.repeat(out.split('/').length);
  const page = withToc(content);
  const body = `<nav class="crumbs"><a href="${rootPath}index.html">All spikes</a>${SHARE_BUTTON}</nav>
<header class="top">
<div class="spike-head"><h1>${esc(spike.name)}</h1>${badge(spike)}</div>
${registryNote(spike)}
<ul class="meta">${metaItems(spike, `${rootPath}${spike.name}/`, minutes)
    .map((item) => `<li>${item}</li>`)
    .join('')}</ul>
${docLinks(spike, { local: (to) => hrefFrom(out, to), current })}
</header>
${location ? `<nav class="path" aria-label="Location">${location}</nav>\n` : ''}<article class="doc">
${page.body}
</article>
${page.toc}`;
  return layout({ title, rootPath, body, now: options.now });
}

function fileMinutes(spike, file) {
  if (file.kind === 'md') return readMinutes(spike.docs.get(file.path));
  if (file.kind === 'notebook') return readMinutes(notebookProse(spike.docs.get(file.path)));
  return null;
}

// ------------------------------------------------------------------ build

export async function build({ root, out, now = new Date(), git = gitDates }) {
  const result = collect({ root, now, git });
  if (result.errors.length) return result;

  const options = { now };
  const renderDiagram = diagramRenderer(result.warnings);
  let hasLegacyFlowchart = false;
  const here = path.dirname(fileURLToPath(import.meta.url));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const asset of ['style.css', 'favicon.svg', 'manifest.webmanifest', 'sw.js'])
    fs.copyFileSync(path.join(here, asset), path.join(out, asset));
  fs.cpSync(path.join(here, 'icons'), path.join(out, 'icons'), { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), renderIndex(result.spikes, options));
  fs.writeFileSync(
    path.join(out, 'status.json'),
    `${JSON.stringify(
      {
        generated: now.toISOString(),
        spikes: result.spikes.map(({ docs, byPath, folders, ...rest }) => rest),
      },
      null,
      2,
    )}\n`,
  );

  for (const spike of result.spikes) {
    const target = (relative) => {
      const file = path.join(out, spike.name, relative);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      return file;
    };
    const page = (spec) => {
      if (spec.content.includes('<div data-flowchart>')) hasLegacyFlowchart = true;
      fs.writeFileSync(target(spec.out), renderPage(spike, spec, options));
    };

    page({
      out: 'index.html',
      title: `${spike.name}: notes`,
      minutes: spike.readMinutes,
      current: 'SPIKE.md',
      content: await renderMarkdown(stripHeader(spike.docs.get('SPIKE.md')), { spike, docPath: 'SPIKE.md', renderDiagram }),
    });

    for (const node of spike.byPath.values()) {
      const pageOut = pagePath(node);
      if (node.type === 'dir') {
        const shown = shownFile(node);
        page({
          out: pageOut,
          title: `${spike.name}: ${node.path}/`,
          minutes: shown ? fileMinutes(spike, shown) : null,
          current: Object.hasOwn(FOLDERS, node.path) ? node.path : null,
          location: trail(node.path, pageOut),
          content: await dirContent(spike, node, pageOut, renderDiagram),
        });
        continue;
      }
      // Every published file is also copied, so it can be opened raw or downloaded.
      if (node.kind === 'html') fs.writeFileSync(target(node.path), framedCopy(spike.docs.get(node.path)));
      else fs.copyFileSync(path.join(root, spike.name, node.path), target(node.path));
      if (hasPage(node)) {
        page({
          out: pageOut,
          title: `${spike.name}: ${node.path}`,
          minutes: fileMinutes(spike, node),
          location: trail(node.path, pageOut),
          content: await fileContent(spike, node, pageOut, renderDiagram),
        });
      }
    }
  }
  if (hasLegacyFlowchart) {
    await bundle({
      entryPoints: [path.join(here, 'flowchart-renderer.js')],
      outfile: path.join(out, '_assets', 'diagrams.js'),
      bundle: true,
      minify: true,
      platform: 'browser',
    });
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

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const { GITHUB_ACTIONS } = process.env;

  const root = path.resolve(option('--root') ?? path.join(here, '..'));
  unshallow(root);

  const out = path.resolve(option('--out') ?? path.join(here, 'dist'));
  const result = await build({
    root,
    out,
    now: option('--now') ? new Date(option('--now')) : new Date(),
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
  if (!GITHUB_ACTIONS) console.log(`Open ${pathToFileURL(path.join(out, 'index.html')).href}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
