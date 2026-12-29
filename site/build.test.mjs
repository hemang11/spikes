import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build, deriveStatus, normalizeRemote, parseDoc, parseOrphans, readMinutes, stripHeader, summarize } from './build.mjs';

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

test('parseOrphans reads shelved and graduated entries', () => {
  const registry = parseOrphans(`# Orphans

## old-idea

- **Summary:** An idea
- **Shelved:** 2026-03-01
- **Why:** Too costly
- **Revive if:** n/a

## shipped-thing (graduated)

- **Graduated:** 2026-02-01
- **New repo:** shipped-thing
`);
  assert.equal(registry.get('old-idea').state, 'shelved');
  assert.equal(registry.get('old-idea').fields.why, 'Too costly');
  assert.equal(registry.get('shipped-thing').state, 'graduated');
  assert.equal(registry.get('shipped-thing').fields['new repo'], 'shipped-thing');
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
  assert.equal(status(366), 'presumed-orphan');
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

test('build writes a page per spike and every local link on the index resolves', () => {
  const root = fixture({
    'ORPHANS.md': '# Orphans\n\n## dropped\n\n- **Shelved:** 2026-06-01\n- **Why:** Not worth it\n',
    'fresh/SPIKE.md': SPIKE(
      'fresh',
      [
        '',
        'See [the plan](PLAN.md), [data](research/data.csv) and ![chart](research/chart.png).',
        '',
        '- [Throwaway code](prototype/)',
        '- [Worked examples](prototype/demo.ipynb)',
        '- [the shareable write-up](report.html)',
        '',
      ].join('\n'),
    ),
    'fresh/PLAN.md': '# fresh: plan\n\n- **Decision:** pursue\n\n## Decision\n\nGo. See [deep dive](research/deep.md).\n',
    'fresh/research/deep.md': '# Deep dive\n\nBack to [notes](../SPIKE.md#idea) and [plan](../PLAN.md).\n',
    'fresh/research/data.csv': 'a,b\n',
    'fresh/research/chart.png': 'png',
    'fresh/report.html': '<!DOCTYPE html><title>report</title>',
    'fresh/prototype/main.py': 'print(1)\n',
    'fresh/prototype/demo.ipynb': JSON.stringify({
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
    'quiet/SPIKE.md': SPIKE('quiet'),
    'ancient/SPIKE.md': SPIKE('ancient'),
    'dropped/SPIKE.md': SPIKE('dropped').replace('active', 'shelved'),
    'site/ignored.txt': 'tooling folders are not spikes',
  });
  const out = path.join(root, 'site', 'dist');
  const ages = { fresh: [3, 20], quiet: [100], ancient: [400], dropped: [5] };
  const result = build({
    root,
    out,
    now: NOW,
    repoUrl: 'https://example.test/me/spikes',
    ref: 'abc123',
    git: (_root, name) => ages[name].map(daysAgo),
  });

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.spikes.map((spike) => [spike.name, spike.status]),
    [
      ['fresh', 'active'],
      ['quiet', 'idle'],
      ['ancient', 'presumed-orphan'],
      ['dropped', 'shelved'],
    ],
  );
  const fresh = result.spikes[0];
  assert.equal(fresh.commits, 2);
  assert.equal(fresh.daysSinceActivity, 3);
  assert.equal(fresh.openQuestions, 2);
  assert.equal(fresh.planDecision, 'pursue');

  const index = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const hrefs = [...index.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  const local = hrefs.filter((href) => !/^https?:/.test(href));
  assert.ok(local.includes('fresh/PLAN.html') && local.includes('fresh/report.html'));
  // The report is the highlighted entry, labelled "Report" whatever the link text says.
  assert.match(index, /<a class="primary" href="fresh\/report\.html">Report<\/a>/);
  assert.equal((index.match(/class="primary"/g) ?? []).length, 1);
  // Folders point at the repository; inline images get no entry of their own.
  assert.match(index, /href="https:\/\/example\.test\/me\/spikes\/tree\/abc123\/fresh\/prototype">Throwaway code</);
  assert.doesNotMatch(index, />chart</);
  for (const href of local) {
    const target = path.join(out, href.endsWith('/') ? `${href}index.html` : href);
    assert.ok(fs.existsSync(target), `broken link on index: ${href}`);
  }
  assert.match(index, /Not worth it/);
  assert.match(index, /<link rel="icon" type="image\/svg\+xml" href="favicon\.svg">/);
  assert.ok(fs.existsSync(path.join(out, 'favicon.svg')));
  assert.match(index, /<nav class="pager" aria-label="Pages" hidden>/);
  assert.match(index, /<div class="sorter" hidden>/);
  assert.match(index, /<li class="spike" data-created="2026-01-10" data-modified="2026-12-26T12:00:00\.000Z">/);
  // Live spikes carry a timestamp for the browser to recompute from; shelved ones do not.
  assert.equal((index.match(/class="badge s-[a-z-]+" data-last="/g) ?? []).length, 3);
  assert.match(index, /class="badge s-shelved"><span/);
  assert.match(index, /Last worked on <span data-ago="2026-12-26T12:00:00\.000Z" title="2026-12-26">3 days ago<\/span><\/li>/);
  assert.match(index, /data-tally="graduated" hidden/);

  const page = fs.readFileSync(path.join(out, 'fresh', 'index.html'), 'utf8');
  assert.match(page, /href="PLAN\.html"/);
  assert.match(page, /<img src="research\/chart\.png"/);
  assert.ok(fs.existsSync(path.join(out, 'fresh', 'research', 'chart.png')));

  // Markdown reached only through PLAN.md is rendered too, with links relative to its own folder.
  const deep = fs.readFileSync(path.join(out, 'fresh', 'research', 'deep.html'), 'utf8');
  assert.match(deep, /href="\.\.\/index\.html#idea"/);
  assert.match(deep, /href="\.\.\/PLAN\.html"/);
  assert.match(deep, /href="\.\.\/\.\.\/style\.css"/);
  assert.match(deep, /href="\.\.\/\.\.\/index\.html">All spikes/);
  assert.equal(fresh.refs.find((ref) => ref.path === 'research/deep.md').direct, false);
  assert.match(page, /min read/);
  assert.doesNotMatch(page, /\d commits?<|<strong>Started:/);
  assert.equal((page.match(/<h1/g) ?? []).length, 1);
  assert.match(page, /href="https:\/\/example\.test\/me\/spikes\/blob\/abc123\/fresh\/research\/data\.csv"/);

  // A linked notebook becomes a page: prose rendered, code and saved outputs escaped.
  assert.match(index, /href="fresh\/prototype\/demo\.html">Worked examples</);
  const notebook = fs.readFileSync(path.join(out, 'fresh', 'prototype', 'demo.html'), 'utf8');
  assert.match(notebook, /<h2>Setup<\/h2>/);
  assert.match(notebook, /<pre><code>x = 1 &lt; 2\nprint\(x\)<\/code><\/pre>/);
  assert.match(notebook, /<pre class="out">True\n<\/pre>/);
  assert.match(notebook, /<pre class="out">&lt;sat&gt;<\/pre>/);
  assert.match(notebook, /blob\/abc123\/fresh\/prototype\/demo\.ipynb">Open the notebook in the repository/);

  const status = JSON.parse(fs.readFileSync(path.join(out, 'status.json'), 'utf8'));
  assert.equal(status.spikes.length, 4);
  assert.equal(status.spikes[0].docs, undefined);
  assert.equal(status.spikes[0].hasReport, true);
});

test('a folder without SPIKE.md is an error and nothing is written', () => {
  const root = fixture({ 'broken/notes.txt': 'no spike file', 'fine/SPIKE.md': SPIKE('fine') });
  const out = path.join(root, 'site', 'dist');
  const result = build({ root, out, now: NOW, git: () => [] });
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /broken\/: missing SPIKE\.md/);
  assert.equal(fs.existsSync(out), false);
});

test('without git history the SPIKE.md header date is used, and layout drift is warned', () => {
  const root = fixture({
    'loose/SPIKE.md': SPIKE('loose').replace('- **Status:** active\n', ''),
    'loose/scratch.txt': 'stray',
  });
  const result = build({ root, out: path.join(root, 'out'), now: NOW, git: () => [] });
  assert.equal(result.spikes[0].lastActivity, '2026-01-12');
  assert.equal(result.spikes[0].lastActivitySource, 'header');
  assert.equal(result.spikes[0].status, 'idle');
  assert.equal(result.warnings.length, 2);
});

test('files nobody links, broken links and links out of the folder are warned', () => {
  const root = fixture({
    'messy/SPIKE.md': SPIKE('messy', '\n[gone](missing.md) [up](../other/SPIKE.md) [ok](notes.md)\n'),
    'messy/notes.md': '# notes\n',
    'messy/PLAN.md': '# messy: plan\n',
    'messy/prototype/run.sh': 'true\n',
  });
  const result = build({ root, out: path.join(root, 'out'), now: NOW, git: () => [] });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings.sort(), [
    'messy/PLAN.md: not linked from SPIKE.md (link it, or remove it)',
    'messy/SPIKE.md: broken link "missing.md"',
    'messy/SPIKE.md: link "../other/SPIKE.md" points outside the spike folder',
    'messy/prototype: not linked from SPIKE.md (link it, or remove it)',
  ]);
  assert.equal(result.spikes[0].planDecision, null);
  assert.equal(result.spikes[0].hasReport, false);
});

test('normalizeRemote turns git remotes into browsable URLs without credentials', () => {
  assert.equal(normalizeRemote('https://github.com/me/spikes.git'), 'https://github.com/me/spikes');
  assert.equal(normalizeRemote('https://github.com/me/spikes'), 'https://github.com/me/spikes');
  assert.equal(normalizeRemote('git@github.com:me/spikes.git'), 'https://github.com/me/spikes');
  assert.equal(normalizeRemote('ssh://git@github.com/me/spikes.git'), 'https://github.com/me/spikes');
  assert.equal(normalizeRemote('https://user:tok3n@github.com/me/spikes.git'), 'https://github.com/me/spikes');
  assert.equal(normalizeRemote(null), null);
});
