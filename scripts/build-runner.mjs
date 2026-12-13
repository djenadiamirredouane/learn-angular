// Bundles the exercise sandbox runtime (runner/runtime.ts) and copies the TypeScript compiler
// next to it, so exercises run fully offline with the same Angular version as the app.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/runner', { recursive: true });

await build({
  entryPoints: ['runner/runtime.ts'],
  outfile: 'public/runner/runtime.js',
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  legalComments: 'none',
  logLevel: 'info',
});

copyFileSync('node_modules/typescript/lib/typescript.js', 'public/runner/typescript.js');
console.log('runner: typescript.js copied');
