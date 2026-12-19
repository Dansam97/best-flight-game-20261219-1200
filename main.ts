// Saffron Sky Courier hand-in program (Node 22, standard library only).
//
// The game lives beside this file as plain static files under game/, with
// its maker's screenshots under screenshots/. This program copies both
// folders to the output directory and writes dossier.json there using the
// kit's vendored buildDossier, so the judge reads exactly what was built.
// In the grader the output is /output; locally MAKEFUN_OUTPUT_DIR stands in:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/* Caps mirror the scorer's: the dossier text budget, at most four
   screenshots of 256 KiB, and the game tree's file/byte/path limits. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
