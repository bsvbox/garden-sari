// Sari's Garden — entrypoint (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html and its ES
// modules, no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed, only its contents: the
// grader mounts /output, and deleting it fails the run.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear only the contents of the output directory, never the directory.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps for this bounty: 4 screenshots at most 256 KiB,
// game/ at most 993 files and 48 MiB, paths at most 1000 bytes, and the
// dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(localRefusals(out, caps).join('\n'));
  process.exitCode = 1;
}

// A short local report of what buildDossier would refuse, so a local run
// names the problem before the entry is submitted. It only reads directory
// listings and each screenshot's first bytes.
function localRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    found.push('dossier: game/ is missing or not a directory');
    return found;
  }
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    for (const e of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
        found.push(`dossier cap: game/${path} is over 1000 bytes as a path`);
      }
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${path} is not a plain file`);
    }
  }
  if (entries > (caps.game_max_files ?? 993)) found.push(`dossier cap: game/ has ${n(entries)} entries (max 993)`);
  if (bytes > (caps.game_max_bytes ?? 50331648)) found.push(`dossier cap: game/ is ${n(bytes)} bytes (max 48 MiB)`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) found.push('dossier: game/index.html is missing');
  else if (statSync(index).size > 1024 * 1024) found.push('dossier cap: game/index.html is over 1 MiB');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
    return found;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max 4)`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max 256 KiB)`);
    const head = Buffer.alloc(8);
    readFileHead(join(shotsDir, name), head);
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

// Read the first 8 bytes of a file, synchronously.
function readFileHead(path: string, head: Buffer): void {
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
}
