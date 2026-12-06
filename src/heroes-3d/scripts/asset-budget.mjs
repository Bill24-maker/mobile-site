import { readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.env.HEROES_OUT_DIR || '../../games/heroes-preview';
const target = path.resolve(rootDir, outDir);

if (!existsSync(target)) {
  console.error(`Out directory does not exist: ${target}`);
  process.exit(1);
}

let totalBytes = 0;
let initialBytes = 0;
let fileCount = 0;
const initialExtensions = /\.(js|mjs|cjs|css|html)$/i;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
    } else if (entry.isFile()) {
      const info = await stat(full);
      totalBytes += info.size;
      fileCount += 1;
      if (initialExtensions.test(entry.name)) {
        initialBytes += info.size;
      }
    }
  }
}

await walk(target);

const totalMB = totalBytes / (1024 * 1024);
const initialMB = initialBytes / (1024 * 1024);

console.log(
  JSON.stringify(
    {
      outputDir: target,
      fileCount,
      totalBytes,
      totalMB: Number(totalMB.toFixed(2)),
      initialBytes,
      initialMB: Number(initialMB.toFixed(2)),
      limits: {
        totalMB: 15,
        initialMB: 5,
      },
    },
    null,
    2,
  ),
);

if (totalMB > 15) {
  console.error(`Budget failed: total ${totalMB.toFixed(2)} MB exceeds 15 MB`);
  process.exit(1);
}

if (initialMB > 5) {
  console.error(
    `Budget failed: initial JS/CSS/HTML ${initialMB.toFixed(2)} MB exceeds 5 MB`,
  );
  process.exit(1);
}

console.log('Asset budget check passed.');
