// Parametry środowiskowe: LIVE_DIR (katalog roboczy poza repo, z mock.mjs/main-entry.mjs/stub-newgame.mjs),
// WT_ROOT (korzeń worktree tematu). Brak wartości domyślnych z lokalnej ścieżki.
const need = (name) => { if (!process.env[name]) throw new Error(`brak zmiennej środowiskowej ${name}`); return process.env[name]; };
const { bundle } = await import(`${need('WT_ROOT')}/src-tauri/frontend-v2/tools/dom-harness/build.mjs`);
import { rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const D = need('LIVE_DIR');
const FE = `${need('WT_ROOT')}/src-tauri/frontend-v2`;
rmSync(`${D}/dist`, { recursive: true, force: true }); mkdirSync(`${D}/dist`, { recursive: true });
await bundle([`${D}/mock.mjs`, `${D}/main-entry.mjs`], `${D}/dist`, { language: null, alias: [{ from: `${FE}/src/ui/newGameFlow`, to: `${D}/stub-newgame.mjs` }] });
const { readdirSync } = await import('node:fs');
const entry = readdirSync(`${D}/dist`).find((f) => /^main-entry\.js$/.test(f));
const mockF = readdirSync(`${D}/dist`).find((f) => /^mock\.js$/.test(f));
const html = readFileSync(`${FE}/index.html`, 'utf8').replace('<script type="module" src="/src/main.ts"></script>', `<script type="module" src="./${mockF}"></script><script type="module" src="./${entry}"></script>`);
writeFileSync(`${D}/dist/index.html`, html);
console.log('built');
