// Checks every section of src/content:
//   - the markdown parses (lesson, quiz, exercise)
//   - the SOLUTION passes all tests
//   - the STARTER fails at least one test (otherwise the exercise is pointless)
// Runs the real sandbox (public/runner) in headless Edge/Chrome through playwright-core.
//
// usage: npm run check:exercises [-- filtre]
import http from 'node:http';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { chromium } from 'playwright-core';
import { parseSection } from '../src/app/content/parse.ts';

const filter = process.argv[2] ?? '';
const root = 'src/content';

const files = readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith('.md'))
  .map((f) => join(root, f))
  .filter((f) => f.replace(/\\/g, '/').includes(filter))
  .sort();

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
if (!browser) throw new Error('Ni Edge ni Chrome trouvés');

const page = await browser.newPage();
await page.goto(`http://localhost:${server.address().port}/host`);
await page.evaluate(() => window.ready);

let problems = 0;
const fail = (msg) => {
  problems++;
  console.log('  ✗ ' + msg);
};

for (const file of files) {
  const id = file.split(/[\\/]/).pop().replace(/^\d+-/, '').replace(/\.md$/, '');
  console.log(relative('.', file));
  let section;
  try {
    section = parseSection(id, readFileSync(file, 'utf8'));
  } catch (e) {
    fail('parse : ' + e.message);
    continue;
  }
  if (section.quiz.length === 0) fail('pas de QCM');
  const ex = section.exercise;
  if (!ex) {
    fail("pas d'exercice");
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
    });
    const passed = r.results.filter((t) => t.ok).length;
    const total = r.results.length;
    if (what === 'solution') {
      if (r.fatal || total === 0 || passed !== total) {
        fail(`solution : ${r.fatal ?? `${passed}/${total}`}`);
        for (const t of r.results.filter((t) => !t.ok)) console.log(`      - ${t.name} — ${t.error}`);
        for (const l of r.logs.filter((l) => l.level !== 'log')) console.log(`      [${l.level}] ${l.text.slice(0, 300)}`);
      } else {
        console.log(`  ✓ solution ${passed}/${total}${r.hasPreview || !ex.preview ? '' : ' (aperçu KO)'}`);
        if (ex.preview && !r.hasPreview) fail('aperçu non affiché');
      }
    } else if (!r.fatal && passed === total) {
      fail('le code de départ passe déjà tous les tests');
    } else {
      console.log(`  ✓ départ ${r.fatal ? 'ne compile pas' : `${passed}/${total}`}`);
    }
  }
}

await browser.close();
server.close();
console.log(problems ? `\n${problems} problème(s)` : `\n${files.length} section(s) OK`);
process.exit(problems ? 1 : 0);
