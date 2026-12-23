#!/usr/bin/env node
/**
 * verify-pin-copies.mjs — sprawdza, że pliki skopiowane z pinu `edb8fb56` są bajtowo
 * identyczne z manifestem `tools/pin-manifest.json` (sha256 wyliczone z `git show <pin>:<ścieżka>`
 * w chwili kopiowania). Bez gita w czasie działania — porównuje drzewo z manifestem.
 * Niezależne porównanie z gitem: tabela w `dyspozycje/rust-port/p5/P5-1-UI-SHELL-SKELETON.md`.
 *
 * Pliki z tekstami przeniesionymi do Fluent są najpierw rozwijane (`i18n-overlay.mjs`): sha liczone z tekstu weba.
 *
 * Użycie: node tools/verify-pin-copies.mjs   → EXIT 0 gdy wszystkie zgodne, 1 w p.p.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { pinnedBytes } from './i18n-overlay.mjs';

const manifest = JSON.parse(readFileSync(new URL('./pin-manifest.json', import.meta.url), 'utf8'));
const root = new URL('../', import.meta.url);
let bad = 0;
for (const f of manifest.files) {
  const url = new URL(f.path, root);
  if (!existsSync(url)) {
    bad++;
    console.error(`BRAK ${f.path}`);
    continue;
  }
  let pinned;
  try {
    pinned = pinnedBytes(readFileSync(url));
  } catch (e) {
    // Zepsute odwrócenie nakładki = nazwana czerwień z plikiem (nie niezłapany wyjątek; ustalenie 2 Final Control r4).
    bad++;
    console.error(`NAKŁADKA ${f.path}: nakładka i18n nie odwraca się (${e.message})`);
    continue;
  }
  const sha = createHash('sha256').update(pinned).digest('hex');
  if (sha !== f.sha256) {
    bad++;
    console.error(`RÓŻNY ${f.path} oczekiwano ${f.sha256} jest ${sha}`);
  }
}
console.log(`verify-pin-copies: pin=${manifest.pin} plików=${manifest.files.length} niezgodnych=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
