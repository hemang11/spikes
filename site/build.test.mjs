import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build, withToc, deriveStatus, stripRepeatedHeader, parseDoc, parseOrphans, readMinutes, stripHeader, summarize } from './build.mjs';

const NOW = new Date('2026-12-29T12:00:00Z');
const daysAgo = (days) => new Date(NOW.getTime() - days * 86_400_000);

const SPIKE = (name, extra = '') => `# ${name}

- **Started:** 2026-01-10
- **Last updated:** 2026-01-12
- **Status:** active

## Idea

A [linked](https://example.com) idea with \`code\`.

Second paragraph.

## Open questions

1. First?
2. Second?
${extra}`;

function fixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spikes-status-'));
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  }
  return root;
}

test('parseOrphans reads shelved entries', () => {
  const registry = parseOrphans(`# Orphans

## old-idea

- **Summary:** An idea
- **Shelved:** 2026-03-01
- **Why:** Too costly
- **Revive if:** n/a
`);
  assert.equal(registry.get('old-idea').state, 'shelved');
  assert.equal(registry.get('old-idea').fields.why, 'Too costly');
  assert.equal(registry.size, 1);
});

test('parseDoc reads header fields and ignores headings inside code fences', () => {
  const doc = parseDoc(`${SPIKE('demo')}\n## Sources\n\n\`\`\`md\n## not a section\n- **Status:** fake\n\`\`\`\n`);
  assert.equal(doc.title, 'demo');
  assert.equal(doc.fields.status, 'active');
  assert.equal(doc.fields['last updated'], '2026-01-12');
  assert.deepEqual([...doc.sections.keys()], ['idea', 'open questions', 'sources']);
  assert.equal(summarize(doc), 'A linked idea with code.');
});

test('deriveStatus: thresholds are 30 and 365 days, registry wins', () => {
  const status = (days, registryState) => deriveStatus({ registryState, lastActivity: daysAgo(days), now: NOW });
  assert.equal(status(0), 'active');
  assert.equal(status(30), 'active');
  assert.equal(status(31), 'idle');
  assert.equal(status(365), 'idle');
  assert.equal(status(366), 'dormant');
  assert.equal(status(2, 'shelved'), 'shelved');
  assert.equal(status(900, 'graduated'), 'graduated');
});

test('stripHeader drops the title and header fields but keeps the body', () => {
  const body = stripHeader(SPIKE('demo'));
  assert.ok(body.startsWith('## Idea'));
  assert.doesNotMatch(body, /Started|\*\*Status/);
  assert.match(body, /1\. First\?/);
  const plan = stripHeader('# demo: plan\n\n- **Decision:** pursue\n\n## Decision\n', { fields: false });
  assert.ok(plan.startsWith('- **Decision:** pursue'));
});

test('readMinutes counts prose at 220 words per minute and skips code', () => {
  assert.equal(readMinutes('one two'), 1);
  assert.equal(readMinutes('word '.repeat(221)), 2);
  assert.equal(readMinutes(`intro\n\`\`\`\n${'code '.repeat(900)}\n\`\`\`\n`), 1);
});

test('build writes a page per spike and a browsable view of research/', async () => {
  const root = fixture({
    'ORPHANS.md': '# Orphans\n\n## dropped\n\n- **Shelved:** 2026-06-01\n- **Why:** Not worth it\n',
    'fresh/SPIKE.md': SPIKE(
      'fresh',
      '\nSee [the plan](research/PLAN.md), [data](research/data.csv), [all research](research/) and ![chart](research/chart.png).\n',
    ).replace('2026-01-12', '2026-12-26'),
    'fresh/research/PLAN.md': '# fresh: plan\n\n- **Decision:** pursue\n\n## Decision\n\nGo. See [deep dive](deep.md).\n',
    'fresh/research/report.html': '<!DOCTYPE html><title>report</title>',
    'fresh/research/deep.md': '# Deep dive\n\nBack to [notes](../SPIKE.md#idea) and [plan](PLAN.md).\n',
    'fresh/research/data.csv': 'a,b\n1,<2>\n',
    'fresh/research/chart.png': 'png',
    'fresh/research/model.bin': Buffer.from([0, 1, 2, 3]),
    'fresh/research/my notes/only one.md': '# Alone\n\nJust [data](../data.csv).\n',
    'fresh/research/prototype/main.py': 'print(1 < 2)\n',
    'fresh/research/prototype/.venv/bin/python': 'not published',
    'fresh/research/prototype/__pycache__/main.pyc': 'not published',
    'fresh/research/prototype/.env': 'SECRET=1',
    'fresh/research/prototype/server.pem': 'not published',
    'fresh/research/prototype/node_modules/x/index.js': 'not published',
    'fresh/research/_private/draft.md': 'not published',
    'fresh/research/prototype/demo.ipynb': JSON.stringify({
      cells: [
        { cell_type: 'markdown', source: ['## Setup\n', 'Some *prose*.'] },
        {
          cell_type: 'code',
          source: ['x = 1 < 2\n', 'print(x)'],
          outputs: [
            { output_type: 'stream', text: ['True\n'] },
            { output_type: 'execute_result', data: { 'text/plain': ['<sat>'] } },
          ],
        },
      ],
    }),
    'quiet/SPIKE.md': SPIKE('quiet').replace('2026-01-12', '2026-09-20'),
    'ancient/SPIKE.md': SPIKE('ancient').replace('2026-01-12', '2025-11-24'),
    'dropped/SPIKE.md': SPIKE('dropped').replace('active', 'shelved').replace('2026-01-12', '2026-12-24'),
    'site/ignored.txt': 'tooling folders are not spikes',
  });
  const out = path.join(root, 'site', 'dist');
  // The header's Last updated line sets the age (3, 100, 400 and 5 days). The
  // commit dates differ on purpose: a commit alone does not move a spike.
  const ages = { fresh: [1, 20], quiet: [2], ancient: [2], dropped: [2] };
  const result = await build({ root, out, now: NOW, git: (_root, name) => ages[name].map(daysAgo) });

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.spikes.map((spike) => [spike.name, spike.status]),
    [
      ['fresh', 'active'],
      ['dropped', 'shelved'],
      ['quiet', 'idle'],
      ['ancient', 'dormant'],
    ],
  );
  const fresh = result.spikes[0];
  assert.equal(fresh.commits, 2);
  assert.equal(fresh.daysSinceActivity, 3);
  assert.equal(fresh.lastActivitySource, 'header');
  assert.equal(fresh.openQuestions, 2);
  assert.equal(fresh.planDecision, 'pursue');
  assert.equal(fresh.files, 9);

  const exists = (...parts) => fs.existsSync(path.join(out, ...parts));
  const read = (...parts) => fs.readFileSync(path.join(out, ...parts), 'utf8');

  // The index shows Notes and Research, and nothing else. No link leaves the site.
  const index = read('index.html');
  assert.match(index, /<ul class="docs"><li><a href="fresh\/index\.html">Notes<\/a><\/li><li><a href="fresh\/research\/index\.html">Research<\/a><\/li><\/ul>/);
  assert.match(index, /<ul class="docs"><li><a href="quiet\/index\.html">Notes<\/a><\/li><\/ul>/);
  const hrefs = [...index.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(hrefs.filter((href) => /^https?:/.test(href)), []);
  for (const href of hrefs) assert.ok(exists(href), `broken link on index: ${href}`);
  assert.match(index, /Not worth it/);
  assert.match(index, /<li><a href="fresh\/research\/PLAN\.md\.html">Read the plan<\/a><\/li>/);
  assert.match(index, /<link rel="icon" type="image\/svg\+xml" href="favicon\.svg">/);
  assert.match(index, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.doesNotMatch(index, /class="actions"/);
  assert.match(index, /serviceWorker\.register\('sw\.js'\)/);
  const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(out, icon.src)), icon.src);
  assert.ok(fs.existsSync(path.join(out, 'sw.js')));
  assert.ok(fs.existsSync(path.join(out, 'icons/apple-touch-icon.png')));
  assert.match(index, /<nav class="pager" aria-label="Pages" hidden>/);
  assert.match(index, /<div class="sorter" hidden>/);
  assert.match(index, /<li class="spike" data-created="2026-01-10" data-modified="2026-12-26T00:00:00\.000Z">/);
  // Live spikes carry a timestamp for the browser to recompute from; shelved ones do not.
  assert.equal((index.match(/class="badge s-[a-z-]+" data-last="/g) ?? []).length, 3);
  assert.match(index, /class="badge s-shelved"><span/);
  assert.match(index, /Last worked on <span data-ago="2026-12-26T00:00:00\.000Z" title="2026-12-26">3 days ago<\/span><\/li>/);
  assert.match(index, /data-tally="graduated" hidden/);

  // Links in SPIKE.md go to the rendered page, the folder view, or the file itself.
  const page = read('fresh', 'index.html');
  assert.match(page, /<nav class="crumbs"><a href="\.\.\/index\.html">All spikes<\/a><span class="actions">/);
  assert.equal(page.match(/<button class="action"/g).length, 1);
  assert.match(page, /<button class="action" type="button" aria-label="Share this page" title="Share" hidden>/);
  assert.match(page, /navigator\.share\(\{ title: document\.title, url: location\.href \}\)/);
  assert.match(page, /href="research\/PLAN\.md\.html"/);
  assert.match(page, /href="research\/data\.csv\.html"/);
  assert.match(page, /href="research\/index\.html">all research</);
  assert.match(page, /<img src="research\/chart\.png"/);
  assert.match(page, /<span aria-current="page">Notes<\/span>/);
  assert.match(page, /min read/);
  assert.doesNotMatch(page, /\d commits?<|<strong>Started:/);
  assert.equal((page.match(/<h1/g) ?? []).length, 1);

  // The research view lists the files: report and plan first, then folders, then files. The report opens on click, never embedded.
  // (Assertions on `research` are below.)
  const research = read('fresh', 'research', 'index.html');
  assert.match(research, /<span aria-current="page">Research<\/span>/);
  assert.match(research, /<nav class="path" aria-label="Location"><span>research<\/span><\/nav>/);
  assert.match(research, /<tr class="report"><td><a href="report\.html\.html">report\.html<\/a><\/td><td>Report<\/td>/);
  assert.doesNotMatch(research, /<iframe|<section/);
  const order = ['>report.html</a>', '>PLAN.md</a>', 'my%20notes/index.html', 'prototype/index.html', 'chart.png', 'deep.md'].map((part) => research.indexOf(part));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(order[0] > 0);
  // A web page opens under the site header and footer, with a way back, and no scrollbar of its own.
  const framed = read('fresh', 'research', 'report.html.html');
  assert.match(framed, /<body>\n<main>/);
  assert.match(framed, /href="\.\.\/\.\.\/index\.html">All spikes/);
  assert.match(framed, /<a href="\.\.\/index\.html">Notes<\/a><\/li><li><a href="index\.html">Research<\/a>/);
  assert.match(framed, /<a href="index\.html">research<\/a> \/ <span>report\.html<\/span>/);
  assert.match(framed, /<iframe class="embed" src="report\.html" title="report\.html" scrolling="no"><\/iframe>/);
  assert.match(framed, /<footer>/);
  assert.match(read('fresh', 'research', 'report.html'), /^<!DOCTYPE html><title>report<\/title><script>.*spikeFrameHeight.*<\/script>$/);
  assert.match(research, /<a href="prototype\/index\.html">prototype\/<\/a><\/td><td>Folder<\/td><td>2 items/);
  assert.match(research, /<a href="deep\.md\.html">deep\.md<\/a><\/td><td>Markdown/);
  assert.match(research, /<a href="data\.csv\.html">data\.csv<\/a><\/td><td>Text/);
  assert.match(research, /<a href="chart\.png">chart\.png<\/a><\/td><td>Image/);
  assert.match(research, /<a href="model\.bin">model\.bin<\/a><\/td><td>File<\/td><td>4 B/);
  assert.doesNotMatch(research, /class="preview"|_private/);
  assert.ok(exists('fresh', 'research', 'chart.png') && exists('fresh', 'research', 'model.bin'));

  // Dependencies, caches, dotfiles, keys and underscore folders are never published.
  const prototype = read('fresh', 'research', 'prototype', 'index.html');
  assert.doesNotMatch(prototype, /venv|pycache|\.env|\.pem|node_modules/);
  for (const hidden of ['.venv', '__pycache__', '.env', 'server.pem', 'node_modules']) {
    assert.equal(exists('fresh', 'research', 'prototype', hidden), false, `${hidden} was published`);
  }
  assert.equal(exists('fresh', 'research', '_private'), false);
  assert.match(prototype, /<a href="\.\.\/index\.html">research<\/a> \/ <span>prototype<\/span>/);

  // Rendered pages keep links relative to their own folder.
  const deep = read('fresh', 'research', 'deep.md.html');
  assert.match(deep, /href="\.\.\/index\.html#idea"/);
  assert.match(deep, /href="PLAN\.md\.html"/);
  assert.match(deep, /href="\.\.\/\.\.\/style\.css"/);
  assert.match(deep, /href="\.\.\/\.\.\/index\.html">All spikes/);
  assert.match(deep, /<a href="index\.html">Research<\/a>/);

  // Code and data are shown as escaped source, with the raw file beside them.
  const code = read('fresh', 'research', 'prototype', 'main.py.html');
  assert.match(code, /<pre class="source"><code>print\(1 &lt; 2\)\n<\/code><\/pre>/);
  assert.equal(read('fresh', 'research', 'prototype', 'main.py'), 'print(1 < 2)\n');

  // A notebook becomes a page: prose rendered, code and saved outputs escaped.
  const notebook = read('fresh', 'research', 'prototype', 'demo.ipynb.html');
  assert.match(notebook, /<h2>Setup<\/h2>/);
  assert.match(notebook, /<pre><code>x = 1 &lt; 2\nprint\(x\)<\/code><\/pre>/);
  assert.match(notebook, /<pre class="out">True\n<\/pre>/);
  assert.match(notebook, /<pre class="out">&lt;sat&gt;<\/pre>/);
  assert.match(notebook, /<a href="demo\.ipynb" download>Download the notebook<\/a>/);

  // A folder holding a single file shows that file under its listing.
  const alone = read('fresh', 'research', 'my notes', 'index.html');
  assert.match(alone, /<a href="only%20one\.md\.html">only one\.md<\/a>/);
  assert.match(alone, /<section class="preview">\n<h1>Alone<\/h1>/);
  assert.match(alone, /href="\.\.\/data\.csv\.html"/);

  const status = JSON.parse(read('status.json'));
  assert.equal(status.spikes.length, 4);
  assert.equal(status.spikes[0].docs, undefined);
  assert.equal(status.spikes[0].folders, undefined);
  assert.equal(status.spikes[0].hasReport, true);
});

test('diagram fences render in notes, research documents, and folder previews', async (t) => {
  const graph = 'flowchart LR\n  A[Receive] --> B[Render]';
  const mermaid = ['```mermaid', graph, '```'].join('\n');
  const flowchart = ['```flowchart', graph, '```'].join('\n');
  const legacyFlowchart = ['```flowchart', 'st=>start: Start', 'e=>end: End', 'st->e', '```'].join('\n');
  const invalid = ['```mermaid', 'unknown syntax 1 < 2', '```'].join('\n');
  const ordinaryCode = ['```js', 'const mermaid = a < b;', '```'].join('\n');
  const root = fixture({
    'demo/SPIKE.md': SPIKE('demo', [mermaid, mermaid, ordinaryCode].join('\n\n')),
    'demo/research/charts/steps.md': flowchart,
    'demo/research/workbooks/steps.ipynb': JSON.stringify({
      cells: [{ cell_type: 'markdown', source: mermaid }],
    }),
    'demo/research/plain.md': ordinaryCode,
    'demo/research/bad.md': invalid,
    'demo/research/legacy/chart.md': legacyFlowchart,
    'demo/research/code.ipynb': JSON.stringify({
      cells: [{ cell_type: 'code', source: mermaid, outputs: [] }],
    }),
  });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const out = path.join(root, 'out');
  const result = await build({ root, out, now: NOW, git: () => [] });
  assert.deepEqual(result.errors, []);
  assert.ok(result.warnings.some((warning) => warning.includes('bad.md')), 'missing warning for invalid diagram');
  const read = (file) => fs.readFileSync(path.join(out, file), 'utf8');
  const loader = /<script\b[^>]*\bsrc="([^"]*\bdiagrams\.js)"[^>]*>/g;
  for (const [file, count] of [
    ['demo/index.html', 2],
    ['demo/research/charts/steps.md.html', 1],
    ['demo/research/charts/index.html', 1],
    ['demo/research/workbooks/steps.ipynb.html', 1],
    ['demo/research/workbooks/index.html', 1],
  ]) {
    const page = read(file);
    const images = [...page.matchAll(/<img\b[^>]*\bsrc="data:image\/svg\+xml([^,]*),([^"]+)"[^>]*>/g)];
    assert.equal(images.length, count, file);
    for (const [, encoding, data] of images) {
      const svg = encoding.includes(';base64') ? Buffer.from(data, 'base64').toString('utf8') : decodeURIComponent(data);
      assert.match(svg, /<svg\b/, file);
      assert.match(svg, />Receive<\/text>/, file);
      assert.match(svg, />Render<\/text>/, file);
      assert.match(svg, /class="edge [^"]*flowchart-link[^"]*"[^>]*>\s*<path\b/, file);
    }
    const sources = [...page.matchAll(/<details class="diagram-source">\s*<summary>Diagram source<\/summary>\s*<pre><code class="language-(?:mermaid|flowchart)">[\s\S]*?<\/code><\/pre>\s*<\/details>/g)];
    assert.equal(sources.length, count, file);
    assert.doesNotMatch(page, loader, file);
  }
  for (const file of ['demo/research/legacy/chart.md.html', 'demo/research/legacy/index.html']) {
    const page = read(file);
    assert.match(page, /<pre><code class="language-flowchart">st=&gt;start: Start/, file);
    const scripts = [...page.matchAll(loader)];
    assert.equal(scripts.length, 1, file);
    const [, src] = scripts[0];
    assert.doesNotMatch(src, /^(?:\/|[a-z]+:)/i, file);
    assert.ok(fs.statSync(path.resolve(out, path.dirname(file), src)).isFile(), file);
  }

  for (const file of ['index.html', 'demo/research/index.html', 'demo/research/plain.md.html', 'demo/research/code.ipynb.html', 'demo/research/bad.md.html']) {
    const page = read(file);
    assert.doesNotMatch(page, loader, file);
    assert.doesNotMatch(page, /<img\b[^>]*\bsrc="data:image\/svg\+xml/, file);
  }
  assert.match(read('demo/research/bad.md.html'), /<pre><code class="language-mermaid">unknown syntax 1 &lt; 2/);
  assert.match(read('demo/index.html'), /<pre><code class="language-js">const mermaid = a &lt; b;/);
});

test('a markdown report is the first row of the research view and opens as its own page', async () => {
  const root = fixture({
    'solo/SPIKE.md': SPIKE('solo'),
    'solo/research/REPORT.md': '# The answer\n\nSee [notes](notes/a.md).\n',
    'solo/research/notes/a.md': '# A\n',
    'solo/research/notes/REPORT.md': '# Not the report: only research/REPORT.md is pinned\n',
  });
  const out = path.join(root, 'out');
  const result = await build({ root, out, now: NOW, git: () => [] });
  assert.deepEqual(result.warnings, []);
  const research = fs.readFileSync(path.join(out, 'solo', 'research', 'index.html'), 'utf8');
  assert.match(research, /<tbody>\n<tr class="report"><td><a href="REPORT\.md\.html">REPORT\.md<\/a><\/td><td>Report<\/td>/);
  assert.doesNotMatch(research, /<section/);
  assert.match(fs.readFileSync(path.join(out, 'solo', 'research', 'REPORT.md.html'), 'utf8'), /<h1>The answer<\/h1>\n<p>See <a href="notes\/a\.md\.html">notes<\/a>\.<\/p>/);
  assert.equal(result.spikes[0].hasReport, true);
  const notes = fs.readFileSync(path.join(out, 'solo', 'research', 'notes', 'index.html'), 'utf8');
  assert.doesNotMatch(notes, /class="report"|>Report</);
  assert.doesNotMatch(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), />Report</);
});

test('a folder without SPIKE.md is an error and nothing is written', async () => {
  const root = fixture({ 'broken/notes.txt': 'no spike file', 'fine/SPIKE.md': SPIKE('fine') });
  const out = path.join(root, 'site', 'dist');
  const result = await build({ root, out, now: NOW, git: () => [] });
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /broken\/: missing SPIKE\.md/);
  assert.equal(fs.existsSync(out), false);
});

test('without git history the SPIKE.md header date is used, and layout drift is warned', async () => {
  const root = fixture({
    'loose/SPIKE.md': SPIKE('loose').replace('- **Status:** active\n', ''),
    'loose/scratch.txt': 'stray',
  });
  const result = await build({ root, out: path.join(root, 'out'), now: NOW, git: () => [] });
  assert.equal(result.spikes[0].lastActivity, '2026-01-12');
  assert.equal(result.spikes[0].lastActivitySource, 'header');
  assert.equal(result.spikes[0].status, 'idle');
  assert.equal(result.warnings.length, 2);
});

test('stray root files, broken links, links out of the folder and page clashes are warned', async () => {
  const root = fixture({
    'messy/SPIKE.md': SPIKE('messy', '\n[gone](research/missing.md) [up](../other/SPIKE.md) [ok](research/notes.md)\n'),
    'messy/PLAN.md': '# messy: plan\n\n- **Decision:** pursue\n',
    'messy/prototype/run.sh': 'true\n',
    'messy/research/notes.md': '# notes\n\n[nowhere](nope.md)\n',
    'messy/research/index.html': '<p>would be overwritten</p>',
    'messy/research/notes.md.html': '<p>would be overwritten</p>',
  });
  const out = path.join(root, 'out');
  const result = await build({ root, out, now: NOW, git: () => [] });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings.sort(), [
    'messy/PLAN.md: only SPIKE.md and research/ belong at the spike root (move it into research/)',
    'messy/SPIKE.md: broken link "research/missing.md"',
    'messy/SPIKE.md: link "../other/SPIKE.md" points outside the spike folder',
    'messy/prototype: only SPIKE.md and research/ belong at the spike root (move it into research/)',
    'messy/research/index.html: clashes with a page the site generates, not published (rename it)',
    'messy/research/notes.md.html: clashes with a page the site generates, not published (rename it)',
    'messy/research/notes.md: broken link "nope.md"',
  ]);
  // A plan outside research/ is not read, and stray root files are not published.
  assert.equal(result.spikes[0].planDecision, null);
  assert.equal(result.spikes[0].hasReport, false);
  assert.equal(fs.existsSync(path.join(out, 'messy', 'PLAN.md')), false);
  assert.match(fs.readFileSync(path.join(out, 'messy', 'research', 'index.html'), 'utf8'), /class="listing"/);
});

test('a document that repeats the spike header loses it, other titles and fields stay', () => {
  const spike = { name: 'demo', title: 'demo' };
  const draft = stripRepeatedHeader(SPIKE('demo'), spike);
  assert.ok(draft.startsWith('## Idea'));
  const plan = stripRepeatedHeader('# demo: plan\n\n- **Decision:** pursue\n- **Status:** x\n\n## Decision\n\n- **Status:** kept\n', spike);
  assert.ok(plan.startsWith('# demo: plan\n\n- **Decision:** pursue\n\n## Decision'));
  assert.match(plan, /- \*\*Status:\*\* kept/);
});

test('withToc adds ids and a collapsible contents list', () => {
  const html = '<h2>Idea</h2><p>a</p><h2>Findings</h2><h3>1. Genre &amp; money</h3><h2>Idea</h2>';
  const { body, toc } = withToc(html);
  assert.match(body, /<h2 id="idea">Idea<\/h2>/);
  assert.match(body, /<h3 id="1-genre-money">/);
  assert.match(body, /<h2 id="idea-2">Idea<\/h2>/);
  assert.match(toc, /<details open>\n<summary>On this page<\/summary>/);
  assert.match(toc, /<li class="l3"><a href="#1-genre-money">1\. Genre &amp; money<\/a><\/li>/);
});

test('withToc leaves short pages alone', () => {
  const html = '<h2>One</h2><h2>Two</h2>';
  assert.deepEqual(withToc(html), { body: html, toc: '' });
});

test('graduation is read from the SPIKE.md header, not from ORPHANS.md', async () => {
  const header = (extra) => SPIKE('shipped').replace('- **Status:** active\n', `- **Status:** graduated\n${extra}`);
  const plan = '# shipped: plan\n\n- **Decision:** pursue\n\n## Decision\n\nGo.\n';
  const root = fixture({
    'shipped/SPIKE.md': header('- **Graduated:** 2026-02-01\n- **New repo:** https://example.com/shipped\n'),
    'shipped/research/PLAN.md': plan,
  });
  const out = path.join(root, 'out');
  const result = await build({ root, out, now: NOW, git: () => [daysAgo(900)] });
  assert.deepEqual(result.warnings, []);
  assert.equal(result.spikes[0].status, 'graduated');
  const index = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(index, /class="badge s-graduated"><span/);
  assert.match(index, /Graduated 2026-02-01 · New repo: <a href="https:\/\/example\.com\/shipped">https:\/\/example\.com\/shipped<\/a>/);

  // A graduated spike needs the date, the new repo and the plan.
  const bare = fixture({ 'shipped/SPIKE.md': header('') });
  const warned = await build({ root: bare, out: path.join(bare, 'out'), now: NOW, git: () => [] });
  assert.equal(warned.spikes[0].status, 'graduated');
  assert.deepEqual(warned.warnings.sort(), [
    'shipped/: graduated, but research/PLAN.md is missing',
    'shipped/SPIKE.md: graduated, but header field "graduated" is missing',
    'shipped/SPIKE.md: graduated, but header field "new repo" is missing',
  ]);
});
