// Bundles the sources into plain static files that GitHub Pages can serve as they are.
//   cd src && npm install && npm run build
// three.js is split into one shared file, so a visitor who opened the home page already has it when a game starts.
import { build } from 'esbuild'; import { readdirSync, rmSync } from 'node:fs';
const watch = process.argv[2] === 'dev', dir = '../assets/js';
for (const f of readdirSync(dir)) if (/^shared-[A-Z0-9]+\.js$/.test(f)) rmSync(`${dir}/${f}`);
const r = await build({ entryPoints: { 'assets/js/line3d': 'home/line3d.js', 'assets/js/intro': 'intro/main.js', 'assets/js/sonic': 'sonic/main.js', 'assets/js/bread': 'bread/main.js', 'games/microbe-go/assets/microbe': 'microbe/main.js', 'games/mode-c/assets/line': 'line/main.js', 'games/heroes/assets/heroes': 'heroes/main.js' }, outdir: '..', bundle: true, splitting: true, chunkNames: 'assets/js/shared-[hash]', minify: !watch, format: 'esm', target: 'es2020', legalComments: 'none', logLevel: 'warning', metafile: true, banner: { js: '/* built from src/, see src/README.md (three.js r188, MIT) */' } });
for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(f.replace('../', '').padEnd(44), (o.bytes / 1024).toFixed(0) + ' KB');
