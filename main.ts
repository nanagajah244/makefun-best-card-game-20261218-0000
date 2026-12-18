// EMBERFALL DUELS — hand-in program (Node 22+, standard library only, no network).
// Copies game/ and screenshots/ beside this file into $MAKEFUN_OUTPUT_DIR (or /output)
// and writes dossier.json there with the vendored make.fun library, so the judge's
// rebuilt dossier matches byte for byte. Running it twice produces identical output.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed localhost address.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the competition gate: dossier text budget, screenshot count/size,
// and the game/ tree limits that keep /output inside its entry cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyEntry();
writeDossier();
if (process.exitCode !== 1) {
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
    : [];
  console.log(`emberfall-duels: game/ + ${shots.length} screenshot(s) [${shots.join(', ')}] + dossier.json -> ${out}`);
}
