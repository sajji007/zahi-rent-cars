import { build } from 'esbuild'; import fs from 'node:fs';
fs.rmSync('dist', { recursive: true, force: true }); fs.cpSync('static', 'dist', { recursive: true });
await build({ entryPoints: ['web/app.js'], bundle: true, format: 'esm', target: 'chrome90', minify: true, legalComments: 'none', outfile: 'dist/app.js', logLevel: 'warning' });
