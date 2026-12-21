// R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221: aktualizacja sekcji `applyCompleted` wektora p6_8b_vectors/helpers.json
// do pinu 07d2fbd72. Wejscia przypadkow (built, completed) i dane budynkow (`dane.buildings`) zostaja bez zmian;
// `out` jest liczone PRAWDZIWYM `applyCompletedBuildingIds` z `production.ts` @07d2fbd72 (poziomy muru:
// mury_kamienne / mury / palisada). Pozostale sekcje wektora nie sa dotykane (generator wycinajacy blok
// `production.ts` 694-905 nie dziala na nowym pinie -- zakres zmienil sie, patrz raport).
// Uruchomienie (Node 22, z katalogu tego runu):
//   node --experimental-transform-types --no-warnings --import ./repin-b-loader-register.mjs \
//        ./patch-helpers-apply-completed.mjs <WEB_ROOT (git archive 07d2fbd72 gra/src gra/data)> <helpers.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve as presolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const webRoot = presolve(process.argv[2]);
const file = presolve(process.argv[3]);
const W = await import(pathToFileURL(join(webRoot, 'gra/src/game/production.ts')).href);
const raw = readFileSync(file, 'utf8');
const d = JSON.parse(raw);
const trailing = raw.endsWith('\n') ? '\n' : '';
if (JSON.stringify(d) + trailing !== raw) throw new Error('format pliku nie jest JSON.stringify bez wciec -- przerwano');
let changed = 0;
for (const c of d.applyCompleted) {
  const out = W.applyCompletedBuildingIds(c.built, c.completed, d.dane.buildings);
  if (JSON.stringify(out) !== JSON.stringify(c.out)) {
    changed++;
    console.log('zmiana', JSON.stringify(c.built), '+', c.completed, ':', JSON.stringify(c.out), '->', JSON.stringify(out));
    c.out = out;
  }
}
writeFileSync(file, JSON.stringify(d) + trailing);
console.log(`applyCompleted: ${d.applyCompleted.length} przypadkow, zmienionych: ${changed}`);
