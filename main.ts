// Kindlewild's hand-in (Node 22, standard library only). It copies the game (game/) and its screenshots
// (screenshots/) from beside this file into the output directory and writes dossier.json there with the
// make.fun library in vendor/. The grader's output directory is /output; MAKEFUN_OUTPUT_DIR overrides it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: serve game/ with any static server (python -m http.server, from inside game/).

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: the dossier text is held to 160 KiB, at most 4 screenshots of 256 KiB each, and game/ to
// 993 entries, 48 MiB and 1000-byte paths (it shares /output's 1000 entries with screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copies one directory from the repository into the output, failing loudly when it is missing. */
function copyInto(name: string, required: boolean): void {
  const from = join(here, name);
  const to = join(out, name);
  // Start clean, so a file left by an earlier local run never reaches the dossier.
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
  else if (required) throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
}

mkdirSync(out, { recursive: true });
copyInto('game', true);
copyInto('screenshots', false);

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output to itself, so say plainly what buildDossier refused.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
