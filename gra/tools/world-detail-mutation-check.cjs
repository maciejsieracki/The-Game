'use strict';
/**
 * world-detail-mutation-check.cjs -- artefakt mutacyjny R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 (obrona r3).
 * Dla kazdej mutacji: kopia gra/{src,data,tools} w katalogu tymczasowym (node_modules -- dowiazanie),
 * podmiana JEDNEGO fragmentu kodu, uruchomienie world-detail-save-wizard-test.cjs.
 * Mutacja WYKRYTA = test konczy sie kodem != 0. Linia BASE = kopia bez mutacji musi przejsc (exit 0).
 * Uzycie (z katalogu gra/): node tools/world-detail-mutation-check.cjs [ID ...]   (bez argumentow = wszystkie)
 * Czas: ~4,5 min na jeden przebieg testu; calosc ~40 min (uruchamiac przez nohup).
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');

const GRA = path.resolve(__dirname, '..');
const TEST = 'tools/world-detail-save-wizard-test.cjs';

function replaceOnce(text, from, to, what) {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error('mutacja ' + what + ': fragment wystepuje ' + n + 'x (oczekiwano 1)');
  return text.replace(from, to);
}
function findRow(node, key) {
  if (node && typeof node === 'object') {
    if (node.key === key) return node;
    for (const v of Object.values(node)) { const r = findRow(v, key); if (r) return r; }
  }
  return null;
}

const MUTACJE = [
  {
    id: 'MA', opis: 'domyslny kreatora Szczegolowosci = Niska (indeks 0 zamiast Sredniej)',
    plik: 'data/ui-params.json',
    fn: (t) => {
      const j = JSON.parse(t);
      const row = findRow(j, 'world_detail');
      if (!row) throw new Error('brak world_detail');
      row.domyslny = 0;
      return JSON.stringify(j, null, 2);
    },
  },
  {
    id: 'MB', opis: 'zapis: worldDetail wczytywany zawsze jako medium (utrata wyboru)',
    plik: 'src/game/save.ts',
    fn: (t) => replaceOnce(t,
      "obj2.worldDetail === 'low' || obj2.worldDetail === 'high' ? obj2.worldDetail : 'medium'",
      "'medium'", 'MB'),
  },
  {
    id: 'MC', opis: 'generator czyta mapQuality==high i podmienia szerokosc pasa (grafika zmienia mape)',
    plik: 'src/map/generator.ts',
    fn: (t) => replaceOnce(t,
      'const map = generateMap(w, h, effectiveSeed, typ, genOpts, onProgress);',
      "const map = generateMap(w, h, effectiveSeed, typ, (genOpts as any)?.mapQuality === 'high' ? { ...(genOpts as any), worldDetail: 'high' } : genOpts, onProgress);",
      'MC'),
  },
  {
    id: 'MD', opis: 'normalizacja etykiety: nieznana/pusta -> low zamiast medium',
    plik: 'src/map/newGameMapDefaults.ts',
    fn: (t) => replaceOnce(t,
      "if (n === 'wysoka' || n === 'high') return 'high';\n  return 'medium';",
      "if (n === 'wysoka' || n === 'high') return 'high';\n  return 'low';", 'MD'),
  },
  {
    id: 'ME', opis: 'wczytanie zapisu bez pola -> low (main.ts, sciezka wczytania)',
    plik: 'src/main.ts',
    fn: (t) => replaceOnce(t,
      "_menuWorldDetail = saved.worldDetail ?? 'medium';",
      "_menuWorldDetail = saved.worldDetail ?? 'low';", 'ME'),
  },
  {
    id: 'MF', opis: 'genOpts nowej gry niesie pole grafiki (mapQuality z renderu)',
    plik: 'src/main.ts',
    fn: (t) => replaceOnce(t,
      '          worldDetail: _menuWorldDetail,\n          mapSizeMenuLabel: _menuMapSize,\n          landFraction: (params.landFractionPercent ?? 30) / 100,',
      '          worldDetail: _menuWorldDetail,\n          mapQuality: _currentRenderOptions.renderQuality,\n          mapSizeMenuLabel: _menuMapSize,\n          landFraction: (params.landFractionPercent ?? 30) / 100,', 'MF'),
  },
  {
    id: 'MH', opis: 'budowniczy zapisu gubi worldDetail (main.ts, SaveGame) -- brak pola w zapisie',
    plik: 'src/main.ts',
    fn: (t) => replaceOnce(t,
      '        mapDetailQuality: _currentRenderOptions.mapDetailQuality,\n        worldDetail: _menuWorldDetail,\n',
      '        mapDetailQuality: _currentRenderOptions.mapDetailQuality,\n', 'MH'),
  },
  {
    id: 'MG', opis: 'kreator: worldDetail czytany z ustawienia grafiki (map_quality) zamiast world_detail',
    plik: 'src/ui/newGameFlow.ts',
    fn: (t) => replaceOnce(t,
      "worldDetail: qualityTierFromLabel(settingValue('world_detail') || 'Średnia'),",
      "worldDetail: qualityTierFromLabel(settingValue('map_quality') || 'Średnia'),", 'MG'),
  },
  {
    id: 'MW', opis: 'Worker gubi worldDetail przed generowaniem (genWorker.ts)',
    plik: 'src/map/genWorker.ts',
    fn: (t) => replaceOnce(t,
      'msg.typ, msg.genOpts, (faza',
      'msg.typ, msg.genOpts ? { ...msg.genOpts, worldDetail: undefined } : undefined, (faza', 'MW'),
  },
];

function copyTree(dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const d of ['src', 'data', 'tools']) fs.cpSync(path.join(GRA, d), path.join(dst, d), { recursive: true });
  fs.symlinkSync(path.join(GRA, 'node_modules'), path.join(dst, 'node_modules'), 'dir');
}

function runTest(copyDir) {
  const r = spawnSync(process.execPath, [TEST], { cwd: copyDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  // Linie postepu [civ] bywaja bez znaku konca linii, wiec szukamy wzorcow w calym wyjsciu, nie linia po linii.
  const fails = [...out.matchAll(/  FAIL ([^\n]*)/g)].map((m) => m[1].trim());
  const wynikAll = [...out.matchAll(/WYNIK: [^\n]*/g)].map((m) => m[0].trim());
  const wynik = wynikAll.length ? wynikAll[wynikAll.length - 1] : 'WYNIK: brak';
  return { code: r.status, fails, wynik };
}

function main() {
  const wanted = process.argv.slice(2);
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-mut-'));
  const results = [];
  const runList = [{ id: 'BASE', opis: 'kopia bez mutacji (musi przejsc)', plik: null }]
    .concat(MUTACJE.filter((m) => wanted.length === 0 || wanted.includes(m.id)));
  try {
    for (const m of runList) {
      const dst = path.join(base, m.id);
      copyTree(dst);
      if (m.plik) {
        const fp = path.join(dst, m.plik);
        fs.writeFileSync(fp, m.fn(fs.readFileSync(fp, 'utf8')), 'utf8');
      }
      const r = runTest(dst);
      const status = m.id === 'BASE'
        ? (r.code === 0 ? 'OK (przechodzi)' : 'BLAD BASE (test pada bez mutacji)')
        : (r.code !== 0 ? 'WYKRYTA' : 'NIE WYKRYTA (test przeszedl)');
      results.push({ id: m.id, opis: m.opis, status, wynik: r.wynik, fails: r.fails });
      console.log(m.id + ' | ' + m.opis + ' | ' + status + ' | ' + r.wynik);
      for (const f of r.fails) console.log('    ' + f);
      fs.rmSync(path.join(dst, 'node_modules'), { force: true });
      fs.rmSync(dst, { recursive: true, force: true });
    }
  } finally {
    try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) { /* sprzatanie */ }
  }
  const ok = results.every((r) => r.id === 'BASE' ? r.status.startsWith('OK') : r.status === 'WYKRYTA');
  console.log('PODSUMOWANIE: ' + (ok ? 'WSZYSTKIE MUTACJE WYKRYTE, BASE ZIELONY' : 'UWAGA: patrz wiersze powyżej'));
  process.exit(ok ? 0 : 1);
}

main();
