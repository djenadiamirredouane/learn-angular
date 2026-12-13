// Checks every section of src/content/<lang>/:
//   - the markdown parses (lesson, quiz, exercise)
//   - the SOLUTION passes all tests
//   - the STARTER fails at least one test (otherwise the exercise is pointless)
//   - every language has the same sections, with the same quiz structure and answers
//     (progress is shared between languages, so they must stay aligned)
// Runs the real sandbox (public/runner) in headless Edge/Chrome through playwright-core.
//
// usage: npm run check:exercises [-- filter]      e.g. -- en/   or   -- signals
import http from 'node:http';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { chromium } from 'playwright-core';
import { parseSection } from '../src/app/content/parse.ts';

const filter = process.argv[2] ?? '';
const root = 'src/content';
const LANGS = ['en', 'fr'];

let problems = 0;
const fail = (msg) => {
  problems++;
  console.log('  ✗ ' + msg);
};

const all = readdirSync(root, { recursive: true })
  .map((f) => String(f).replace(/\\/g, '/'))
  .filter((f) => f.endsWith('.md'))
  .sort();

// --- cross-language consistency (always on the full set) ---------------------------------------
const byLang = Object.fromEntries(LANGS.map((l) => [l, all.filter((f) => f.startsWith(l + '/')).map((f) => f.slice(3))]));
const idOf = (file) => file.split('/').pop().replace(/^\d+-/, '').replace(/\.md$/, '');
console.log('Languages');
for (const lang of LANGS.slice(1)) {
  const missing = byLang.en.filter((f) => !byLang[lang].includes(f));
  const extra = byLang[lang].filter((f) => !byLang.en.includes(f));
  for (const f of missing) fail(`${lang}/${f} is missing`);
  for (const f of extra) fail(`${lang}/${f} has no en/ counterpart`);
  for (const f of byLang.en.filter((f) => byLang[lang].includes(f))) {
    try {
      const a = parseSection(idOf(f), readFileSync(join(root, 'en', f), 'utf8'));
      const b = parseSection(idOf(f), readFileSync(join(root, lang, f), 'utf8'));
      if (a.quiz.length !== b.quiz.length) fail(`${f}: ${a.quiz.length} questions in en, ${b.quiz.length} in ${lang}`);
      a.quiz.forEach((q, i) => {
        const r = b.quiz[i];
        if (r && (q.options.length !== r.options.length || q.answers.join() !== r.answers.join()))
          fail(`${f}: question ${i + 1} differs between en and ${lang} (options or answers)`);
      });
      if (!!a.exercise !== !!b.exercise) fail(`${f}: exercise present in only one language`);
      if (a.exercise?.preview !== b.exercise?.preview) fail(`${f}: different preview component`);
    } catch (e) {
      fail(`${f}: ${e.message}`);
    }
  }
}
console.log(problems ? '' : `  ✓ ${LANGS.join(' / ')} aligned (${byLang.en.length} sections)`);

// --- run every exercise -------------------------------------------------------------------------
const files = all.filter((f) => f.includes(filter)).map((f) => join(root, f));

const host = `<!doctype html><html><body><iframe id="f" src="/runner/index.html"></iframe><script>
let id = 0; const pending = {};
window.ready = new Promise((r) => addEventListener('message', (e) => {
  if (e.data.type === 'ready') r();
  if (e.data.type === 'result') pending[e.data.id](e.data);
}));
window.runCase = (c) => new Promise((r) => { const i = ++id; pending[i] = r;
  document.getElementById('f').contentWindow.postMessage({ type: 'run', id: i, ...c }, '*'); });
</script></body></html>`;

const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http
  .createServer((req, res) => {
    if (req.url === '/host') return res.end(host);
    const p = join('public', decodeURIComponent(req.url.split('?')[0]));
    if (!existsSync(p)) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader('content-type', types[extname(p)] ?? 'application/octet-stream');
    res.end(readFileSync(p));
  })
  .listen(0);

let browser;
for (const channel of ['msedge', 'chrome']) {
  try {
    browser = await chromium.launch({ channel, headless: true });
    break;
  } catch {
    /* try next */
  }
}
if (!browser) throw new Error('Neither Edge nor Chrome found');

const page = await browser.newPage();
await page.goto(`http://localhost:${server.address().port}/host`);
await page.evaluate(() => window.ready);

for (const file of files) {
  const lang = relative(root, file).split(/[\\/]/)[0];
  console.log(relative('.', file));
  let section;
  try {
    section = parseSection(idOf(file.replace(/\\/g, '/')), readFileSync(file, 'utf8'));
  } catch (e) {
    fail('parse: ' + e.message);
    continue;
  }
  if (section.quiz.length === 0) fail('no quiz');
  const ex = section.exercise;
  if (!ex) {
    fail('no exercise');
    continue;
  }
  for (const [what, code] of [
    ['solution', ex.solution],
    ['starter', ex.starter],
  ]) {
    const r = await page.evaluate((c) => window.runCase(c), {
      code,
      tests: ex.tests,
      preview: ex.preview,
      previewInputs: ex.previewInputs,
      lang,
    });
    const passed = r.results.filter((t) => t.ok).length;
    const total = r.results.length;
    if (what === 'solution') {
      if (r.fatal || total === 0 || passed !== total) {
        fail(`solution: ${r.fatal ?? `${passed}/${total}`}`);
        for (const t of r.results.filter((t) => !t.ok)) console.log(`      - ${t.name} — ${t.error}`);
        for (const l of r.logs.filter((l) => l.level !== 'log')) console.log(`      [${l.level}] ${l.text.slice(0, 300)}`);
      } else {
        console.log(`  ✓ solution ${passed}/${total}`);
        if (ex.preview && !r.hasPreview) fail('preview not rendered');
      }
    } else if (!r.fatal && passed === total) {
      fail('the starter code already passes every test');
    } else {
      console.log(`  ✓ starter ${r.fatal ? 'does not compile' : `${passed}/${total}`}`);
    }
  }
}

await browser.close();
server.close();
console.log(problems ? `\n${problems} problem(s)` : `\n${files.length} section(s) OK`);
process.exit(problems ? 1 : 0);
