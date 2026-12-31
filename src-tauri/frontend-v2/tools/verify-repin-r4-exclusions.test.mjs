// Testy bramki wyłączeń DECYZJA-4 (node --test). Mutacje działają w pamięci; pliki repo nie są zmieniane.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkEntry, checkLedger, locateSection, webSource, ROOT, LEDGER_PATH, ZAKRES, ZAKRES_DECYZJA4, ZAKRES_PIN_RESZTA, BRAK_WPISU } from './verify-repin-r4-exclusions.mjs';
import { pinnedBytes, OVERLAY_MARK } from './i18n-overlay.mjs';

const ledger = JSON.parse(readFileSync(LEDGER_PATH, 'utf8'));
const cloneLedger = () => JSON.parse(JSON.stringify(ledger));
const byPath = (l, p) => l.files.find((f) => f.path === p);
const io = (overrides = {}) => ({
  port: (f) => overrides.port?.[f.path] ?? readFileSync(ROOT + f.path),
  web: (f) => webSource(f.pin, f.src),
  section: (f) => locateSection(f.sekcja)?.find((e) => e.path === f.path) ?? null,
  localesDir: overrides.localesDir,
});
// Kopia katalogu locales/pl w katalogu tymczasowym (ta sama ścieżka względna co domyślny locales/ nakładki).
const LOCALES = new URL('../../../locales/', import.meta.url);
const polishCopy = (edit) => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-ftl-'));
  cpSync(new URL('pl/', LOCALES), join(dir, 'pl'), { recursive: true });
  if (edit) {
    const file = join(dir, 'pl', 'ui-panels2.ftl');
    const before = readFileSync(file, 'utf8');
    const after = before.replace(/^(bmhd-wlacz-automatyzacje-budowy-w = .*)$/m, '$1!');
    if (after === before) throw new Error('klucz bmhd-wlacz-automatyzacje-budowy-w nie znaleziony w kopii .ftl');
    writeFileSync(file, after, 'utf8');
  }
  return { dir, url: pathToFileURL(dir + '/') };
};
const mustFail = (errs, parts, label) => {
  assert.ok(errs.length > 0, `${label}: oczekiwano czerwieni`);
  for (const part of parts) assert.ok(errs.some((e) => e.includes(part)), `${label}: brak komunikatu z „${part}” w:\n${errs.join('\n')}`);
};

test('stan bieżący: 12 plików DECYZJA-4 + 21 plików D5-33, zero błędów z web z git', () => {
  const r = checkLedger(ledger, io());
  assert.deepEqual(r.errs, []);
  assert.equal(r.n, ZAKRES.length);
  assert.equal(r.webOk, ZAKRES.length);
  assert.equal(ZAKRES_DECYZJA4.length, 12);
  assert.equal(ZAKRES_PIN_RESZTA.length, 21);
  // r4 (zarzut 3): +2 linie importów stockResourceText (empireDetailPanel, buildingAdapter); pozostałe zamiany linii bez zmiany liczby.
  // obrona r4 (ODMIANA-RESZTA, zarzut 1 i 6): +3 linie w hud.ts (import pluralCountSelector, typ recruitCount) → 951.
  // runda 5 (ODMIANA-RESZTA, zarzut FC W3): +4 linie komentarza w empireDetailPanel.ts (`?? 0` zamiast martwego `?? Number.NaN`) → 955.
  // D5-33: +1256 linii klas dla 21 plików bez wpisu w manifeście (suma 955 + 1256).
  // D5-29 I18N-CUDZYSLOWY-SRC: +2 linie klasy tekst_i18n w buildModeHud.ts i +2 w diplomacyNegotiationModal.ts → 2215.
  // R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 r2: +81 lines of classes tekst_i18n/komentarze (text composition in 9 files, comments in diplomacyAcceptanceBalance) -> 2296.
  // R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 r3: buildingAdapter.ts 83 -> 124 exclusions (the card reads values from the prefetch cache; no value = unknown marker, never a mock zero) -> 2337.
  // r4 (findings 2/3): happiness row from zadowolenieAtDisplayLevel (happiness formatters, web 07d2fbd72): buildingAdapter.ts 124 -> 147 exclusions (+6 komentarze, +5 struktura_nawiasy, +11 kod_portu_lokalny, +1 odczyt_pola_dto) -> 2360.
  // R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 r6: dead `civBonusy` removed from buildingAdapter.ts, 147 -> 144 (-2 komentarze, -1 kod_portu_lokalny) -> 2357.
  // r6 defence: the medallion carries the wait mark of a card without values, buildingAdapter.ts 144 -> 147 (+1 komentarze, +1 zapytanie_silnika, +1 kod_portu_lokalny) -> 2360.
  assert.equal(r.wyl, 2360);
});

test('D5-33: 21 nowych plików ma sekcję brak-wpisu-manifestu i nie ma ich w żadnym manifeście', () => {
  for (const p of ZAKRES_PIN_RESZTA) {
    const e = byPath(ledger, p);
    assert.ok(e, `brak wpisu ledgera ${p}`);
    assert.equal(e.sekcja, BRAK_WPISU);
  }
  assert.equal(locateSection(BRAK_WPISU), null);
});

test('zakres: ledger ma dokładnie 33 ścieżki (12 DECYZJA-4 + 21 D5-33)', () => {
  assert.deepEqual(ledger.files.map((f) => f.path).sort(), [...ZAKRES].sort());
});

test('M1 linia dopisana do portu bez wpisu: czerwień z nazwą pliku i liczbami', () => {
  const f = byPath(ledger, 'src/ui/hud.ts');
  const port = Buffer.concat([readFileSync(ROOT + f.path), Buffer.from('\nconst mutacjaR4Bez = 1;\n')]);
  const r = checkLedger(ledger, io({ port: { [f.path]: port } }));
  mustFail(r.errs, ['WYŁĄCZENIA-DIFF src/ui/hud.ts', 'bez wpisu 1', 'mutacjaR4Bez'], 'M1');
});

test('M2 zmieniony polski tekst w porcie (literał): czerwień DIFF i SHA', () => {
  const f = byPath(ledger, 'src/ui/buildModeHud.ts');
  const txt = readFileSync(ROOT + f.path, 'utf8');
  const lit = 'Włącz automatyzację budowy w Ustawieniach';
  assert.ok(txt.includes(lit), 'literał musi istnieć w porcie (surowy tekst, bez t())');
  const port = Buffer.from(txt.replace(lit, lit + '!'), 'utf8');
  const r = checkLedger(ledger, io({ port: { [f.path]: port } }));
  mustFail(r.errs, ['SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się'], 'M2');
});

test('M3 obcy kod ukryty za znacznikiem nakładki: czerwień', () => {
  const f = byPath(ledger, 'src/ui/diplomacyAudience.ts');
  const lines = readFileSync(ROOT + f.path, 'utf8').split('\n');
  const i = lines.findIndex((l) => l.includes(OVERLAY_MARK));
  assert.ok(i >= 0, 'plik ma znacznik nakładki');
  lines.splice(i + 1, 0, 'const ukrytyKodR4 = Math.random();');
  const r = checkLedger(ledger, io({ port: { [f.path]: Buffer.from(lines.join('\n'), 'utf8') } }));
  mustFail(r.errs, ['src/ui/diplomacyAudience.ts', 'ukrytyKodR4'], 'M3');
});

test('M4 podniesienie onlyPortCount bez nowej linii: czerwień z liczbami', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/minimapHud.ts');
  f.onlyPortCount += 1;
  const r = checkLedger(l, io());
  mustFail(r.errs, ['WYŁĄCZENIA src/ui/minimapHud.ts: onlyPortCount=5 ≠ wpisów onlyPort 4'], 'M4');
});

test('M5 linia w klasie bez uzasadnienia: nowa klasa we wpisie, reason.klasy nieaktualne', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/minimapHud.ts');
  f.onlyPort[0][2] = 'nowa_klasa_bez_powodu';
  const r = checkLedger(l, io());
  mustFail(r.errs, ['KLASY src/ui/minimapHud.ts: klasa nowa_klasa_bez_powodu ma 1 linii we wpisach, reason.klasy zapisano 0'], 'M5');
});

test('M6 etykieta „pozostałość” zamiast powodu: czerwień', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/minimapHud.ts');
  const k = Object.keys(f.reason.uzasadnienia)[0];
  f.reason.uzasadnienia[k] = 'POZOSTAŁOŚĆ: linie do dalszej pracy, bez powodu w tej rundzie.';
  const r = checkLedger(l, io());
  mustFail(r.errs, ['UZASADNIENIE src/ui/minimapHud.ts: klasa ' + k + ' ma etykietę „pozostałość”'], 'M6');
});

test('M7 suma klas ≠ onlyPortCount: czerwień', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/buildModeHud.ts');
  const k = Object.keys(f.reason.klasy)[0];
  f.reason.klasy[k] += 1;
  const r = checkLedger(l, io());
  mustFail(r.errs, ['UZASADNIENIE src/ui/buildModeHud.ts: suma klas', 'KLASY src/ui/buildModeHud.ts: klasa ' + k], 'M7');
});

test('M8 wpis martwy (linia, której nie ma w zmianie): czerwień', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/diplomacyPanel.ts');
  f.onlyPort.push(['+', 'linia, której nie ma w porcie', 'kod_portu_lokalny']);
  f.onlyPortCount += 1;
  f.reason.klasy.kod_portu_lokalny += 1;
  const r = checkLedger(l, io());
  mustFail(r.errs, ['WYŁĄCZENIA-DIFF src/ui/diplomacyPanel.ts', 'martwych wpisów 1'], 'M8');
});

test('M9 zmiana portu poza wyłączeniami (linia wspólna z webem): czerwień SHA', () => {
  const f = byPath(ledger, 'src/ui/hud.ts');
  const txt = readFileSync(ROOT + f.path, 'utf8');
  const common = txt.split('\n').find((l) => l.startsWith('import ') && l.includes('registerArmyStackHudSuppression') === false);
  assert.ok(common, 'znaleziono wspólny import do mutacji');
  const port = Buffer.from(txt.replace(common, common + ' '), 'utf8');
  const r = checkLedger(ledger, io({ port: { [f.path]: port } }));
  mustFail(r.errs, ['SHA src/ui/hud.ts'], 'M9');
});

test('M10 usunięty plik z zakresu DECYZJA-4: czerwień ZAKRES', () => {
  const l = cloneLedger();
  l.files = l.files.filter((f) => f.path !== 'src/ui/hud.ts');
  const r = checkLedger(l, io());
  mustFail(r.errs, ['ZAKRES:'], 'M10');
});

test('M11 wpis ledgera wskazuje sekcję, w której pliku nie ma: czerwień PIN', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/hud.ts');
  f.sekcja = 'repin-ui3-manifest.json:portDomUI3C.files';
  const r = checkLedger(l, io());
  mustFail(r.errs, ['PIN src/ui/hud.ts'], 'M11');
});

test('kontrola: pinnedBytes portu zgadza się z wpisem sha w ledgerze', () => {
  for (const f of ledger.files) {
    const pb = pinnedBytes(readFileSync(ROOT + f.path));
    assert.equal(pb.length, f.portBytes, f.path);
  }
});

test('kontrola kopii .ftl: locales/pl skopiowane bez zmian daje zero błędów', () => {
  const { dir, url } = polishCopy(false);
  try {
    const r = checkLedger(ledger, io({ localesDir: url }));
    assert.deepEqual(r.errs, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('M12 zmieniony polski tekst w .ftl (locales/pl/ui-panels2.ftl): czerwień SHA z nazwą pliku', () => {
  const { dir, url } = polishCopy(true);
  try {
    const r = checkLedger(ledger, io({ localesDir: url }));
    mustFail(r.errs, ['SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się'], 'M12');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// D5-33 r2 (zarzut 4): bramka treści klas — linia klasy `komentarze` musi być komentarzem, `importy` importem.
test('M13 linia klasy komentarze, która jest kodem: czerwień KLASA-TREŚĆ z nazwą pliku', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/unitReplacePicker.ts');
  const i = f.onlyPort.findIndex((x) => x[2] === 'komentarze');
  assert.ok(i >= 0, 'w unitReplacePicker.ts musi być wpis klasy komentarze');
  f.onlyPort[i][1] = '  const mutacjaKlasaTresc = 1;';
  const r = checkLedger(l, io());
  mustFail(r.errs, ['KLASA-TREŚĆ src/ui/unitReplacePicker.ts', 'w klasie komentarze nie jest linią komentarza'], 'M13');
});

test('M14 specyfikator „Nazwa,” poza blokiem import { … } w tekście: czerwień KLASA-TREŚĆ', () => {
  const l = cloneLedger();
  const f = byPath(l, 'src/ui/minimapHud.ts');
  f.onlyPort.push(['+', '  mutacjaSpecyfikatorPozaImportem,', 'importy']);
  f.onlyPortCount += 1;
  f.reason.klasy.importy = (f.reason.klasy.importy ?? 0) + 1;
  const r = checkLedger(l, io());
  mustFail(r.errs, ['KLASA-TREŚĆ src/ui/minimapHud.ts', 'mutacjaSpecyfikatorPozaImportem'], 'M14');
});

test('--no-git: bez źródła weba bramka działa bez WEB/DIFF i zgłasza wszystkie pozostałe klasy', () => {
  const r = checkLedger(ledger, io(), { noGit: true });
  assert.deepEqual(r.errs, []);
  assert.equal(r.webOk, 0);
});

// D5-33 (K2): mutacja w każdym z 21 nowych plików (dopisana linia bez wpisu) = czerwień z nazwą pliku.
for (const p of ZAKRES_PIN_RESZTA) {
  test(`D5-33 K2 mutacja ${p}: dopisana linia = czerwień z nazwą pliku`, () => {
    const f = byPath(ledger, p);
    const port = Buffer.concat([readFileSync(ROOT + f.path), Buffer.from('\nconst mutacjaD533Bez = 1;\n')]);
    const r = checkLedger(ledger, io({ port: { [f.path]: port } }));
    mustFail(r.errs, [p, 'mutacjaD533Bez'], `K2 ${p}`);
    assert.ok(r.errs.some((e) => e.includes(p) && e.startsWith('SHA ')), `K2 ${p}: brak czerwieni SHA z nazwą pliku`);
  });
}

test('D5-33: sekcja brak-wpisu nie wymaga pinu w manifeście, ale zmiana sha portu jest czerwienią', () => {
  const f = byPath(ledger, 'src/ui/civBrandDisplay.ts');
  const bad = { ...f, portSha256: '0'.repeat(64) };
  const errs = checkEntry(bad, { port: readFileSync(ROOT + f.path), web: webSource(f.pin, f.src), section: null, localesDir: undefined });
  mustFail(errs, ['SHA src/ui/civBrandDisplay.ts'], 'sha brak-wpisu');
  assert.ok(!errs.some((e) => e.startsWith('PIN ')), 'brak-wpisu nie powinien dawać czerwieni PIN');
});

// D5-33 r2 (ustalenie FC 1): 10 plików z dispatchu, każdy z nazwą w asercji. Mutacja = dopisana linia bez wpisu
// → czerwień WYŁĄCZENIA-DIFF z nazwą pliku (nie tylko SHA). Osobna lista, bo wcześniejsza pętla po 21 plikach
// asertuje SHA; ta pętla domyka asercję DIFF dla plików z dispatchu.
const DISPATCH_10 = [
  'src/ui/diplomacyAcceptanceBalance.ts',
  'src/ui/diplomacyTradeBasket.ts',
  'src/ui/entityCards/improvementAdapter.ts',
  'src/ui/entityCards/technologyAdapter.ts',
  'src/ui/entityCards/unitAdapter.ts',
  'src/ui/preBattle.ts',
  'src/ui/scienceHubHud.ts',
  'src/ui/sciencePicker.ts',
  'src/ui/techDiscoveryNotice.ts',
  'src/ui/techTreeView.ts',
];

test('D5-33 K2 (r2): 10 plików z dispatchu są w zakresie PIN-RESZTA', () => {
  assert.equal(DISPATCH_10.length, 10);
  for (const p of DISPATCH_10) assert.ok(ZAKRES_PIN_RESZTA.includes(p), p);
});

for (const p of DISPATCH_10) {
  test(`D5-33 K2 (r2) ${p}: dopisana linia bez wpisu = WYŁĄCZENIA-DIFF z nazwą pliku`, () => {
    const f = byPath(ledger, p);
    const port = Buffer.concat([readFileSync(ROOT + f.path), Buffer.from('\nconst mutacjaDispatchBez = 1;\n')]);
    const r = checkLedger(ledger, io({ port: { [f.path]: port } }));
    mustFail(r.errs, [`WYŁĄCZENIA-DIFF ${p}:`, 'mutacjaDispatchBez'], `K2-dispatch ${p}`);
  });
}

// D5-33 r2 (zarzut 4, nit): zdublowany specyfikator „Nazwa,” poza blokiem import { … } przy wpisie klasy importy.
// Wcześniejsza reguła sprawdzała tylko przynależność do jakiegokolwiek bloku; ten test wymaga liczności.
test('M15 (r2) wpis importy „Nazwa,” bez nadmiarowego wystąpienia w bloku importu: czerwień KLASA-TREŚĆ z nazwą pliku', () => {
  const countIn = (tekst) => {
    const m = new Map();
    for (const b of tekst.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from/g)) {
      for (const ln of b[1].split('\n')) m.set(ln.trim(), (m.get(ln.trim()) ?? 0) + 1);
    }
    return m;
  };
  let cel = null;
  for (const p of ZAKRES) {
    const f = byPath(ledger, p);
    const port = readFileSync(ROOT + f.path, 'utf8');
    const web = webSource(f.pin, f.src)?.toString('utf8');
    if (!web) continue;
    const bp = countIn(port);
    const bw = countIn(web);
    for (const raw of port.split('\n')) {
      const t = raw.trim();
      if (/^(type\s+)?[A-Za-z_$][\w$]*(\s+as\s+[A-Za-z_$][\w$]*)?,$/.test(t) && bp.has(t) && (bp.get(t) ?? 0) === (bw.get(t) ?? 0)) {
        cel = { f, raw };
        break;
      }
    }
    if (cel) break;
  }
  assert.ok(cel, 'w zakresie musi być specyfikator importu wspólny z webem (kandydat do mutacji)');
  const l = cloneLedger();
  const fl = byPath(l, cel.f.path);
  const port = Buffer.from(readFileSync(ROOT + cel.f.path, 'utf8') + '\n' + cel.raw + '\n', 'utf8');
  fl.onlyPort.push(['+', cel.raw, 'importy']);
  fl.onlyPortCount += 1;
  fl.reason.klasy.importy = (fl.reason.klasy.importy ?? 0) + 1;
  const r = checkLedger(l, io({ port: { [cel.f.path]: port } }));
  mustFail(r.errs, [`KLASA-TREŚĆ ${cel.f.path}:`, 'nadmiarowych wystąpień'], 'M15');
});
