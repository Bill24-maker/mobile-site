import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.env.HEROES_OUT_DIR || '../../games/heroes-preview';
const distRoot = path.resolve(rootDir, outDir);

let indexFile;
let manifestFile;
let swFile;
let baseLabel;

if (existsSync(path.join(distRoot, 'index.html'))) {
  indexFile = path.join(distRoot, 'index.html');
  manifestFile = path.join(distRoot, 'manifest.webmanifest');
  swFile = path.join(distRoot, 'sw.js');
  baseLabel = `build output ${distRoot}`;
} else {
  indexFile = path.join(rootDir, 'index.html');
  manifestFile = path.join(rootDir, 'public', 'manifest.webmanifest');
  swFile = path.join(rootDir, 'public', 'sw.js');
  baseLabel = `source ${rootDir}`;
}

const errors = [];

for (const file of [indexFile, manifestFile, swFile]) {
  if (!existsSync(file)) {
    errors.push(`Missing expected file: ${file}`);
  }
}

if (errors.length === 0) {
  const indexHtml = readFileSync(indexFile, 'utf8');
  const manifestText = readFileSync(manifestFile, 'utf8');
  const sw = readFileSync(swFile, 'utf8');

  if (/['"]\/assets\//.test(indexHtml)) {
    errors.push('index.html contains absolute /assets paths');
  }
  if (/https?:\/\//i.test(indexHtml)) {
    errors.push('index.html should not reference remote http assets');
  }

  try {
    const manifest = JSON.parse(manifestText);
    if (manifest.scope !== './') {
      errors.push(`manifest.scope must be './', got ${manifest.scope}`);
    }
    if (manifest.start_url !== './') {
      errors.push(`manifest.start_url must be './', got ${manifest.start_url}`);
    }
    if (!Array.isArray(manifest.icons)) {
      errors.push('manifest.icons must be an array');
    } else {
      for (const icon of manifest.icons) {
        if (!icon.src || !icon.src.startsWith('./')) {
          errors.push(`manifest icon src must start with './': ${icon.src}`);
        }
      }
    }
  } catch (error) {
    errors.push(`manifest.webmanifest is invalid JSON: ${error.message}`);
  }

  if (!sw.includes('heroes-3d-preview-v1')) {
    errors.push(
      'Service worker cache name must include heroes-3d-preview-v1',
    );
  }
}

if (errors.length > 0) {
  console.error(`Path verification failed for ${baseLabel}:`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`PASS path verification for ${baseLabel}`);
