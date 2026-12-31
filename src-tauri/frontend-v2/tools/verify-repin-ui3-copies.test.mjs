// R-CLAUDE-D5-I18N-MANIFEST-2-20261223 (K4): bramka wzrostu wyłączeń `verify-repin-ui3-copies.mjs` ma test uruchamiany
// przez `node --test`. Każde psucie działa na KOPII drzewa w katalogu tymczasowym (repo nie jest zmieniane); po każdym
// wariancie kopia wraca do stanu wyjściowego. Test sprawdza, że bramka czerwieni się z nazwą pliku i liczbami dla:
//   - linii dopisanej bez uzasadnienia (overlayDomPorts),
//   - zmienionego polskiego tekstu w locales/pl (zmiana postaci po odwróceniu nakładki),
//   - obcego kodu ukrytego za znacznikiem `// i18n-overlay`,
//   - podniesionego onlyPortCount (portDomUI3B i overlayDomPorts),
//   - uzasadnienia, którego klasy nie sumują się do onlyPortCount, oraz braku uzasadnienia,
//   - (R-CLAUDE-D5-I18N-MANIFEST-2 r5, ustalenie 1) linii portDomUI3B spoza onlyPort i odziedziczone (dopisana linia portu,
//     brak wpisu, rozjazd liczby, klasa bez uzasadnienia, etykieta „pozostałość”).
// Każdy wariant ma SHA przeliczone w kopii manifestu (poza wariantem SHA), więc czerwień pochodzi z badanej bramki.
// Źródła weba (`gra/src/**` przy pinie manifestu) są pobierane z git. Brak obiektu pina albo node_modules NIE pomija testu:
// test jest czerwony (nie SKIP), bo bramka bez źródła weba nie jest bramką (ustalenie 4 Final Control r4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinnedBytes } from './i18n-overlay.mjs';
import { badSigns, signedSum } from './port-web-diff.mjs';

const FE = fileURLToPath(new URL('../', import.meta.url)); // src-tauri/frontend-v2/
const REPO = join(FE, '..', '..'); // korzeń repozytorium (locales/ leży obok src-tauri/)
const man = JSON.parse(readFileSync(new URL('./repin-ui3-manifest.json', import.meta.url), 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Kopia drzewa potrzebna weryfikatorowi: src/, tools/ (bez harnessów), locales/ w tym samym układzie + web z git. */
function makeCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'verify-ui3-'));
  const fe = join(dir, 'src-tauri', 'frontend-v2');
  mkdirSync(fe, { recursive: true });
  cpSync(join(FE, 'src'), join(fe, 'src'), { recursive: true });
  cpSync(join(FE, 'tools'), join(fe, 'tools'), {
    recursive: true,
    filter: (p) => !/[\\/](dom-harness|native-harness)([\\/]|$)/.test(p),
  });
  cpSync(join(REPO, 'locales'), join(dir, 'locales'), { recursive: true });
  if (existsSync(join(FE, 'node_modules'))) symlinkSync(join(FE, 'node_modules'), join(fe, 'node_modules'), 'dir');
  const srcs = [...man.overlayDomPorts.files, ...man.portDomUI3B].map((f) => f.src);
  for (const rel of new Set(srcs)) {
    const out = join(dir, 'web', rel);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, execFileSync('git', ['-C', FE, 'show', `${man.pin}:${rel}`], { maxBuffer: 64 * 1024 * 1024 }));
  }
  return { dir, fe, saved: [] };
}

/** Zapisuje plik kopii (oryginał odkładany do przywrócenia). */
function writeCopy(ctx, abs, buf) {
  ctx.saved.push([abs, readFileSync(abs)]);
  writeFileSync(abs, buf);
}

/** Zmienia manifest kopii (JSON) i przywraca go po teście. */
function editManifest(ctx, fn) {
  const abs = join(ctx.fe, 'tools', 'repin-ui3-manifest.json');
  const o = JSON.parse(readFileSync(abs, 'utf8'));
  fn(o);
  writeCopy(ctx, abs, Buffer.from(JSON.stringify(o, null, 2) + '\n', 'utf8'));
}

/** Zmienia plik portu w kopii i przelicza jego SHA/bytes w manifeście, żeby czerwieniła się tylko badana bramka.
 *  `section`: `overlayDomPorts` (domyślnie) albo `portDomUI3B` (lista plików). */
function editOverlayPort(ctx, rel, textFn, section = 'overlayDomPorts') {
  const abs = join(ctx.fe, rel);
  const buf = Buffer.from(textFn(readFileSync(abs, 'utf8')), 'utf8');
  writeCopy(ctx, abs, buf);
  const pinned = pinnedBytes(buf);
  editManifest(ctx, (o) => {
    const list = section === 'portDomUI3B' ? o.portDomUI3B : o.overlayDomPorts.files;
    const entry = list.find((f) => f.path === rel);
    entry.sha256 = sha256(pinned);
    entry.bytes = pinned.length;
  });
}

function runVerifier(ctx) {
  const r = spawnSync(process.execPath, ['tools/verify-repin-ui3-copies.mjs', '--no-git', '--web-dir', join(ctx.dir, 'web')], {
    cwd: ctx.fe,
    encoding: 'utf8',
  });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

function restore(ctx) {
  while (ctx.saved.length) {
    const [abs, buf] = ctx.saved.pop();
    writeFileSync(abs, buf);
  }
}

const opts = {};

test('kopia bez zmian przechodzi bramkę (kontrola poprawności kopii)', opts, () => {
  const ctx = makeCopy();
  try {
    const r = runVerifier(ctx);
    assert.equal(r.code, 0, r.out);
    // The number of exclusions is not pinned here (it changes with every new panel); the gate is niezgodnych=0 below.
    assert.match(r.out, /overlayDomPorts plików=18 web_sprawdzone=18 wyłączeń=\d+/); // i18n-allow: regex matches the verifier output, which is in Polish by design
    assert.match(r.out, /niezgodnych=0/);
  } finally {
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M1: linia dopisana bez uzasadnienia czerwieni WYŁĄCZENIA-DIFF z nazwą pliku i liczbami', opts, () => {
  const ctx = makeCopy();
  try {
    editOverlayPort(ctx, 'src/ui/orderPanel.ts', (t) => t + 'const zbedne = 1;\n');
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /WYŁĄCZENIA-DIFF src\/ui\/orderPanel\.ts \(overlayDomPorts\): port−web 26 linii, zapisano 25; bez wpisu 1/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M2: zmieniony polski tekst w locales/pl/newgame.ftl czerwieni SHA newGameFlow.ts', opts, () => {
  const ctx = makeCopy();
  try {
    const abs = join(ctx.dir, 'locales', 'pl', 'newgame.ftl');
    const before = readFileSync(abs, 'utf8');
    const after = before.replace('% morze\n', '% morza\n');
    assert.notEqual(after, before, 'wzorzec ng-land-share-opt nie występuje w kopii');
    writeCopy(ctx, abs, Buffer.from(after, 'utf8'));
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /SHA src\/ui\/newGameFlow\.ts \(portDomUI3B\) oczekiwano/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M3: obcy kod ukryty za znacznikiem // i18n-overlay czerwieni WYŁĄCZENIA-DIFF', opts, () => {
  const ctx = makeCopy();
  try {
    editOverlayPort(ctx, 'src/ui/unitPanelHud.ts', (t) => "fetch('https://example.invalid/x'); // i18n-overlay\n" + t);
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /WYŁĄCZENIA-DIFF src\/ui\/unitPanelHud\.ts \(overlayDomPorts\): port−web 5 linii, zapisano 4; bez wpisu 1/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M4: onlyPortCount portDomUI3B podniesiony o 1 czerwieni WYŁĄCZENIA z nazwą pliku', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      f.onlyPortCount += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /WYŁĄCZENIA src\/ui\/newGameFlow\.ts \(portDomUI3B\): onlyPortCount=589 ≠ wpisów onlyPort 588/); // i18n-allow: regex matches the verifier output, which is in Polish by design
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M5: onlyPortCount overlayDomPorts podniesiony o 1 czerwieni WYŁĄCZENIA z nazwą pliku', opts, () => {
  // The expected numbers are read from the committed manifest (no pinned count: it changes with every panel).
  const committed = JSON.parse(readFileSync(join(FE, 'tools', 'repin-ui3-manifest.json'), 'utf8'));
  const n = committed.overlayDomPorts.files.find((x) => x.path === 'src/ui/armyListHud.ts').onlyPort.length;
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      o.overlayDomPorts.files.find((x) => x.path === 'src/ui/armyListHud.ts').onlyPortCount += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, new RegExp(`WYŁĄCZENIA src/ui/armyListHud\\.ts \\(overlayDomPorts\\): onlyPortCount=${n + 1} ≠ wpisów onlyPort ${n}`));
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M6: klasa uzasadnienia zawyżona o 1 czerwieni UZASADNIENIE (suma klas ≠ onlyPortCount)', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const k = o.overlayDomPorts.files.find((x) => x.path === 'src/ui/orderPanel.ts').reason.klasy;
      k.importy_dto_uslugi += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/orderPanel\.ts \(overlayDomPorts\): suma klas 26 ≠ onlyPortCount 25/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M7: plik overlayDomPorts bez uzasadnienia czerwieni UZASADNIENIE z nazwą pliku', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      delete o.overlayDomPorts.files.find((x) => x.path === 'src/ui/cityAttackChoice.ts').reason;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/cityAttackChoice\.ts \(overlayDomPorts\): brak reason\.tekst albo reason\.klasy/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M8: linia onlyPort bez klasy (skrócona onlyPortKlasa) czerwieni UZASADNIENIE z nazwą pliku i liczbami', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts').onlyPortKlasa.pop();
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/newGameFlow\.ts \(portDomUI3B\): onlyPortKlasa ma 587 wpisów, onlyPort 588/); // i18n-allow: regex matches the verifier output, which is in Polish by design
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M9: uzasadnienie klasy zastąpione ogólną „pozostałością” czerwieni UZASADNIENIE z nazwą klasy', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      f.onlyPortUzasadnienia['ADAPT-async-flow-port'] = 'POZOSTAŁOŚĆ: logika portu bez odpowiednika linia po linii, bez dodatkowego opisu.';
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/newGameFlow\.ts \(portDomUI3B\): klasa ADAPT-async-flow-port ma etykietę „pozostałość” zamiast powodu/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M10: klasa overlayDomPorts z etykietą „pozostałość” czerwieni UZASADNIENIE z nazwą pliku i klasy', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.overlayDomPorts.files.find((x) => x.path === 'src/ui/saveLoadDialog.ts');
      f.reason.uzasadnienia['logika-zapisy-przez-usluge-slotow'] = 'POZOSTAŁOŚĆ: jawna pozostałość logiki zapisów, bez opisu konkretnej funkcji web.';
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/saveLoadDialog\.ts \(overlayDomPorts\): klasa logika-zapisy-przez-usluge-slotow ma etykietę „pozostałość” zamiast powodu/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M11: klasa overlayDomPorts bez uzasadnienia czerwieni UZASADNIENIE z nazwą pliku i klasy', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.overlayDomPorts.files.find((x) => x.path === 'src/ui/orderPanel.ts');
      delete f.reason.uzasadnienia['logika-poziom-statusu-z-rust'];
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/orderPanel\.ts \(overlayDomPorts\): klasa logika-poziom-statusu-z-rust bez uzasadnienia/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M12: etykieta „pozostałość” w reason.tekst overlayDomPorts czerwieni UZASADNIENIE z nazwą pliku', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.overlayDomPorts.files.find((x) => x.path === 'src/ui/victoryScreen.ts');
      f.reason.tekst = 'Port DOM: jawna pozostałość, bez powodu.';
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/victoryScreen\.ts \(overlayDomPorts\): reason\.tekst ma etykietę „pozostałość” zamiast powodu/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M13: linia dopisana do portu portDomUI3B bez wpisu czerwieni WYŁĄCZENIA-DIFF z nazwą pliku i liczbami', opts, () => {
  const ctx = makeCopy();
  try {
    editOverlayPort(ctx, 'src/ui/armyStackHud.ts', (t) => t + 'const zbedne = 1;\n', 'portDomUI3B');
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /WYŁĄCZENIA-DIFF src\/ui\/armyStackHud\.ts \(portDomUI3B\): port−web 8 linii, zapisano 7 \(onlyPort 2 \+ odziedziczone 5\); rozbieżnych linii 1/); // i18n-allow: regex matches the verifier output, which is in Polish by design
    assert.match(r.out, /bez wpisu \+1 "const zbedne = 1;"/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M14: odziedziczona linia usunięta z listy (licznik zostaje) czerwieni WYŁĄCZENIA z nazwą pliku i liczbami', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/empireDetailTypes.ts');
      f.odziedziczone.pop();
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /WYŁĄCZENIA src\/ui\/empireDetailTypes\.ts \(portDomUI3B\): odziedziczoneCount=72 ≠ wpisów odziedziczone 71/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M15: klasa odziedziczona zawyżona w odziedziczoneKlasy czerwieni UZASADNIENIE z nazwą pliku i liczbami', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/armyStackHud.ts');
      f.odziedziczoneKlasy['KOMENT-komentarz-portu'] += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/armyStackHud\.ts \(portDomUI3B\): suma klas odziedziczonych 6 ≠ odziedziczoneCount 5/);
    assert.match(r.out, /UZASADNIENIE src\/ui\/armyStackHud\.ts \(portDomUI3B\): klasa odziedziczona KOMENT-komentarz-portu: wpisów 1, odziedziczoneKlasy 2/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M16: uzasadnienie klasy odziedziczonej z etykietą „pozostałość” czerwieni UZASADNIENIE z nazwą pliku i klasy', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/armyStackHud.ts');
      f.odziedziczoneUzasadnienia['IMP-dto-zamiast-game'] = 'POZOSTAŁOŚĆ: importy portu bez opisu powodu, tylko etykieta.';
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /UZASADNIENIE src\/ui\/armyStackHud\.ts \(portDomUI3B\): klasa odziedziczona IMP-dto-zamiast-game ma etykietę „pozostałość” zamiast powodu/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

// R-CLAUDE-D5-I18N-MANIFEST-2 obrona r5 (zarzuty 1 i 2 Evaluatora r5): treść linii zgodna z klasą, znak wpisu „+” albo „−”.
/** Pierwszy wpis odziedziczony newGameFlow.ts o podanej klasie (indeks w tablicy `odziedziczone`). */
const ngfIndex = (o, klasa, sign = '+') => {
  const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
  return f.odziedziczone.findIndex(([s, , k]) => k === klasa && s === sign);
};

test('M17: linia kodu oznaczona klasą IMP-dto-zamiast-game czerwieni KLASA-TREŚĆ z nazwą pliku i linii', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = ngfIndex(o, 'PORT-kod-lokalny');
      assert.ok(i >= 0, 'brak wpisu PORT-kod-lokalny w newGameFlow.ts');
      f.odziedziczone[i][2] = 'IMP-dto-zamiast-game';
      f.odziedziczoneKlasy['PORT-kod-lokalny'] -= 1;
      f.odziedziczoneKlasy['IMP-dto-zamiast-game'] += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(
      r.out,
      /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B, odziedziczone\): wpis \+"const DEFAULT_PLAYER_CIV_ID.*w klasie IMP-dto-zamiast-game nie jest linią importu/,
    );
    // Liczby klas są spójne, więc czerwień pochodzi wyłącznie z kontroli treści.
    assert.doesNotMatch(r.out, /UZASADNIENIE src\/ui\/newGameFlow\.ts/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M18: linia kodu oznaczona klasą KOMENT-komentarz-portu czerwieni KLASA-TREŚĆ z nazwą pliku', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = ngfIndex(o, 'PORT-kod-lokalny');
      assert.ok(i >= 0, 'brak wpisu PORT-kod-lokalny w newGameFlow.ts');
      f.odziedziczone[i][2] = 'KOMENT-komentarz-portu';
      f.odziedziczoneKlasy['PORT-kod-lokalny'] -= 1;
      f.odziedziczoneKlasy['KOMENT-komentarz-portu'] += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B, odziedziczone\): wpis \+"const DEFAULT_PLAYER_CIV_ID.*w klasie KOMENT-komentarz-portu nie jest linią komentarza/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M19: znak wpisu ASCII „-” zamiast „−” (U+2212) czerwieni ZNAK z nazwą pliku', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const i = ngfIndex(o, 'IMP-dto-zamiast-game', '−');
      assert.ok(i >= 0, 'brak wpisu „−” w newGameFlow.ts');
      o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts').odziedziczone[i][0] = '-';
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /ZNAK src\/ui\/newGameFlow\.ts: znak "-" ≠ "\+" ani "−" \(U\+2212\)/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M20: port-web-diff: znak inny niż „+” i „−” nie liczy się jako −1 (signedSum) i jest zgłaszany (badSigns)', opts, () => {
  const wpisy = [['+', 'a'], ['−', 'b'], ['x', 'c'], ['-', 'd']];
  assert.deepEqual([...signedSum(wpisy)].sort(), [['a', 1], ['b', -1]].sort());
  const bledy = badSigns(wpisy, 'src/ui/przyklad.ts');
  assert.equal(bledy.length, 2);
  assert.match(bledy[0], /^ZNAK src\/ui\/przyklad\.ts: znak "x"/);
  assert.match(bledy[1], /^ZNAK src\/ui\/przyklad\.ts: znak "-"/);
});

// D5-33 N3 (K5): gołe „Nazwa,” oznaczone klasą IMP poza blokiem import { … } from w źródle = czerwień z nazwą pliku.
test('M21 (N3): gołe „Nazwa,” w klasie IMP bez bloku importu w źródle czerwieni KLASA-TREŚĆ', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = ngfIndex(o, 'PORT-kod-lokalny');
      assert.ok(i >= 0, 'brak wpisu PORT-kod-lokalny w newGameFlow.ts');
      f.odziedziczone[i][1] = '  NazwaBezImportuD533,';
      f.odziedziczone[i][2] = 'IMP-test-n3';
      f.odziedziczoneKlasy['PORT-kod-lokalny'] -= 1;
      f.odziedziczoneKlasy['IMP-test-n3'] = 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B, odziedziczone\): wpis \+"  NazwaBezImportuD533,".*w klasie IMP-test-n3 nie jest linią importu.*brak bloku import/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

// D5-33 obrona r2 (zarzut 1 Evaluatora r2): kontekst importu sprawdza TYLKO źródło strony wpisu. Wpis „+” (linia z portu)
// nie może zostać zaliczony, bo ta sama gołą nazwa stoi w bloku importu weba; symetrycznie wpis „−” nie może zostać
// zaliczony przez blok importu portu.
test('M22: gołe „Nazwa,” ze znakiem „+” poza blokiem importu portu, nazwa w bloku importu weba, czerwieni KLASA-TREŚĆ', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = ngfIndex(o, 'PORT-kod-lokalny');
      assert.ok(i >= 0, 'brak wpisu PORT-kod-lokalny w newGameFlow.ts');
      // DEFAULT_PLAYER_CIV_ID jest w bloku import { … } weba (linia 28 pinu), w porcie to stała, nie import.
      f.odziedziczone[i][1] = '  DEFAULT_PLAYER_CIV_ID,';
      f.odziedziczone[i][2] = 'IMP-test-m22';
      f.odziedziczoneKlasy['PORT-kod-lokalny'] -= 1;
      f.odziedziczoneKlasy['IMP-test-m22'] = 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B, odziedziczone\): wpis \+"  DEFAULT_PLAYER_CIV_ID,".*w klasie IMP-test-m22 nie jest linią importu.*brak bloku import/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

test('M23: gołe „Nazwa,” ze znakiem „−” w bloku importu portu, brak w bloku importu weba, czerwieni KLASA-TREŚĆ', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = f.odziedziczone.findIndex(([s]) => s === '−');
      assert.ok(i >= 0, 'brak wpisu „−” w newGameFlow.ts');
      const stara = f.odziedziczone[i][2];
      // CivsCatalogDto, jest w bloku import { … } portu, w bloku importu weba go nie ma.
      f.odziedziczone[i][1] = '  CivsCatalogDto,';
      f.odziedziczone[i][2] = 'IMP-test-m23';
      f.odziedziczoneKlasy[stara] -= 1;
      f.odziedziczoneKlasy['IMP-test-m23'] = 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B, odziedziczone\): wpis −"  CivsCatalogDto,".*w klasie IMP-test-m23 nie jest linią importu.*brak bloku import/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});

// Obrona r3 (zarzut 1 Evaluatora r3): linia ciała zdublowana jako import PO OBU STRONACH. `aiCivSelectionCap,` stoi raz
// w bloku import { … } portu i raz w bloku weba (pin 9b019a7d8), więc sama obecność w bloku przepuszcza wpis „+”.
// Liczność (nadmiar portu nad web = 0) musi go odrzucić. Wpis jest w klasie IMP-, więc przechodzi kontrolę znaku i liczby klas.
test('M24: gołe „Nazwa,” ze znakiem „+” w klasie IMP, zdublowane w blokach importu portu i weba, czerwieni liczność KLASA-TREŚĆ', opts, () => {
  const ctx = makeCopy();
  try {
    editManifest(ctx, (o) => {
      const f = o.portDomUI3B.find((x) => x.path === 'src/ui/newGameFlow.ts');
      const i = ngfIndex(o, 'PORT-kod-lokalny');
      assert.ok(i >= 0, 'brak wpisu PORT-kod-lokalny w newGameFlow.ts');
      // Klasa IMP-dto-zamiast-game ma już uzasadnienie, więc czerwień pochodzi wyłącznie z kontroli treści/liczności.
      f.odziedziczone[i][1] = '  aiCivSelectionCap,';
      f.odziedziczone[i][2] = 'IMP-dto-zamiast-game';
      f.odziedziczoneKlasy['PORT-kod-lokalny'] -= 1;
      f.odziedziczoneKlasy['IMP-dto-zamiast-game'] += 1;
    });
    const r = runVerifier(ctx);
    assert.notEqual(r.code, 0);
    // Kontrola obecności przepuszcza wpis (linia jest w bloku importu portu) …
    assert.doesNotMatch(r.out, /w klasie IMP-dto-zamiast-game nie jest linią importu/);
    // … a liczność go wychwytuje: nadmiar w blokach importu portu nad web wynosi 0.
    assert.match(r.out, /KLASA-TREŚĆ src\/ui\/newGameFlow\.ts \(portDomUI3B\): specyfikator „aiCivSelectionCap,” \(\+\) wpisany 1 raz\(y\) w klasie IMP-, a nadmiarowych wystąpień w blokach import \{ … \} jest 0/);
    assert.doesNotMatch(r.out, /UZASADNIENIE src\/ui\/newGameFlow\.ts/);
  } finally {
    restore(ctx);
    rmSync(ctx.dir, { recursive: true, force: true });
  }
});
