/**
 * braz-rydwany-orientacja-test.cjs — R-WEB-GRAFIKA-BRAZ-G4.
 *
 * Kontrakt: w bitwie KAZDA jednostka konna (units.json Typ = Mount: rydwany
 * i jezdzcy) stoi koniem/zaprzegiem ku wrogowi.
 *
 * Kierunek jest mierzony z samej bryly, nie z pol rotation: os symetrii
 * lustrzanej modelu w poziomie (kon/zaprzeg jest symetryczny wzgledem osi
 * marszu), a zwrot osi — po tym, ktory koniec siega dalej od srodka zetonu
 * (leb, szyja i zaprzeg wystaja dalej niz zad i tyl wozu).
 *
 * (A) kazda jednostka z units.json: korzen z buildUnitModel bez obrotu,
 * (B) prawdziwy BattleScene: rozstawienie (_placeUnits, obie strony), reset
 *     (_placeUnitsOneSide, obie strony) i obrona oblezenia
 *     (_placeSiegeDefenders) — wszystkie jednostki konne przodem do wroga;
 *     plus: kazde buildUnitModel w battleScene.ts prosi o widok 'bitwa'
 *     (czwarta sciezka, mur oblezenia, nie dostaje jednostek konnych),
 * (C) mutacje: (C1) model w ustawieniu mapowym (pivot 3/4) pod kursem bitwy
 *     i (C2) bryla odwrocona o PI — pomiar musi je wykryc,
 * (D) mapa i miniatury (bez widoku 'bitwa') zachowuja ustawienie 3/4, takze
 *     po zbudowaniu zetonu bitewnego (wspolne geometrie zostaja nietkniete).
 *
 * Usage (z gra/): node tools/braz-rydwany-orientacja-test.cjs
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require('esbuild');

const GRA = path.resolve(__dirname, '..');
/** Jednostki z ustawieniem 3/4 (wezel `pivot34` albo `userData.yaw34`) — na mapie stoja skosem celowo. */
const SKOSNE = ['Konnica', 'Konnica lancowa asyryjska', 'Konnica łucznicza asyryjska', 'Jeździec z oszczepami'];
const TOLERANCJA_DEG = 5;
/** Kurs ustawienia 3/4 na mapie: 1,02 rad. */
const SKOS_DEG = 1.02 * 180 / Math.PI;

// Ikony/portrety/muzyka: import.meta.glob Vite, do geometrii niepotrzebne.
const STUBY = {
  brandAssets: 'export const civIconSvg = () => ""; export const brandIconSvg = () => "";',
  leaderPortraits: 'export const leaderPortraitUrl = () => ""; export const leaderName = () => ""; export const civIconIdFromCivLabel = () => "";',
  'muzyka-antyczna': 'export const startVictoryMusic = () => {}; export const startDefeatMusic = () => {}; export const startBattleMusic = () => {};',
};

let pass = 0, fail = 0;
const check = (name, ok, detail) => {
  if (ok) { pass++; console.log('PASS: ' + name); } else { fail++; console.log('FAIL: ' + name + ' — ' + JSON.stringify(detail)); }
};

async function load() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'braz-orient-'));
  const out = path.join(dir, 'bundle.cjs');
  await esbuild.build({
    stdin: {
      contents: [
        "export * as THREE from 'three';",
        "export { buildUnitModel } from './src/render/units.ts';",
        "export { BattleScene } from './src/battle/battleScene.ts';",
        "export { categoryOf } from './src/units/setup.ts';",
      ].join('\n'),
      resolveDir: GRA, loader: 'ts',
    },
    bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error',
    loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'dataurl', '.webp': 'dataurl' },
    plugins: [require('./lib/esbuild-raw-plugin.cjs'), {
      name: 'stuby-bitwy',
      setup(b) {
        for (const [klucz, contents] of Object.entries(STUBY)) {
          b.onResolve({ filter: new RegExp(klucz) }, () => ({ path: klucz, namespace: 'stub-' + klucz }));
          b.onLoad({ filter: /.*/, namespace: 'stub-' + klucz }, () => ({ contents, loader: 'js' }));
        }
      },
    }],
  });
  const mod = require(out);
  fs.rmSync(dir, { recursive: true, force: true });
  return mod;
}

async function main() {
  const { THREE, buildUnitModel, BattleScene, categoryOf } = await load();
  const units = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'units.json'), 'utf8'));
  const catOf = (u) => categoryOf(u['Jednostka'], u['Rola (linia)'] || '', u['Super-jednostka'] === 'TAK', u['Typ']);
  const build = (u, widok) => buildUnitModel(catOf(u), 0xd23b2e, u['Jednostka'], widok);
  const konne = units.filter((u) => u['Typ'] === 'Mount');

  // ── pomiar kierunku z bryly ────────────────────────────────────────────────
  /** Probki powierzchni (proporcjonalne do pola) wzgledem srodka zetonu. */
  const probki = (g, n) => {
    let seed = 12345;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    g.updateMatrixWorld(true);
    const tris = [];
    let pole = 0;
    g.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index;
      const cnt = ix ? ix.count : p.count;
      for (let i = 0; i < cnt; i += 3) {
        const [a, b, c] = [0, 1, 2].map((j) => new THREE.Vector3()
          .fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld).sub(g.position));
        const s = new THREE.Triangle(a, b, c).getArea();
        if (s > 0) { pole += s; tris.push([pole, a, b, c]); }
      }
    });
    const pts = [];
    for (let i = 0; i < n; i++) {
      const r = rnd() * pole;
      let lo = 0, hi = tris.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][0] < r) lo = m + 1; else hi = m; }
      let u = rnd(), v = rnd();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      pts.push(tris[lo][1].clone().multiplyScalar(1 - u - v).addScaledVector(tris[lo][2], u).addScaledVector(tris[lo][3], v));
    }
    return pts;
  };

  /** Kurs przodu modelu w stopniach (0 = +Z swiata, 90 = +X swiata). */
  const kurs = (g) => {
    const pts = probki(g, 12000);
    let R = 0;
    for (const p of pts) R = Math.max(R, Math.hypot(p.x, p.z));
    const cell = R / 22;
    const klucz = (x, y, z) => Math.round(x / cell) + ',' + Math.round(y / cell) + ',' + Math.round(z / cell);
    const zajete = new Set(pts.map((p) => klucz(p.x, p.y, p.z)));
    let osSym = 0, najlepszy = -1;
    for (let deg = 0; deg < 180; deg++) {
      const fx = Math.sin(deg * Math.PI / 180), fz = Math.cos(deg * Math.PI / 180);
      let traf = 0;
      for (let i = 0; i < pts.length; i += 2) {
        const p = pts[i];
        const f = p.x * fx + p.z * fz, bok = p.x * fz - p.z * fx;
        if (zajete.has(klucz(f * fx - bok * fz, p.y, f * fz + bok * fx))) traf++;
      }
      if (traf > najlepszy) { najlepszy = traf; osSym = deg; }
    }
    const fx = Math.sin(osSym * Math.PI / 180), fz = Math.cos(osSym * Math.PI / 180);
    let fMax = 0, fMin = 0;
    for (const p of pts) { const f = p.x * fx + p.z * fz; fMax = Math.max(fMax, f); fMin = Math.min(fMin, f); }
    return fMax >= -fMin ? osSym : osSym + 180;
  };
  const blad = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

  // ── (A) korzen bez obrotu ──────────────────────────────────────────────────
  const identity = (g) => Math.abs(g.quaternion.w) > 0.999999;
  const obrocone = units.filter((u) => !identity(build(u)) || !identity(build(u, 'bitwa'))).map((u) => u['Jednostka']);
  check('(A) korzen modelu bez obrotu dla wszystkich ' + units.length + ' jednostek z units.json', obrocone.length === 0, obrocone);
  check('(A) jednostki konne: co najmniej 13, w tym cztery z ustawieniem 3/4',
    konne.length >= 13 && SKOSNE.every((n) => konne.some((u) => u['Jednostka'] === n)), konne.length);

  // ── (B) prawdziwy BattleScene ──────────────────────────────────────────────
  const bus = (prefix) => konne.map((row, i) => ({
    id: prefix + i, nazwa: row['Jednostka'], kategoria: catOf(row), ownerColor: '#4488cc',
    hp: 100, maxHp: 100, morale: 100, stats: row,
  }));
  const scena = () => {
    const s = Object.create(BattleScene.prototype);
    Object.assign(s, {
      scene: { add() {} }, terrainMap: { passable: () => true, at: () => 'plains' }, occByKey: new Map(),
      ownedGeos: [], ownedMats: [], _deployMode: false, deployPhase: false, siegeWallCol: -1,
      _deployMeleeLines: 1, _deployArcherLines: 1, _savedAtkBUs: bus('a'), _savedDefBUs: bus('d'),
      _playerControlSide: () => 'atk',
    });
    for (const k of ['_updateHpBar', '_updateMoraleBar', '_updateAmmoBar', '_debugRecordSiegeColumns', '_repositionSiegeAttackers']) s[k] = () => {};
    return s;
  };

  const start = scena();
  start._placeSiegeDefenders = () => [];
  BattleScene.prototype._placeUnits.call(start, bus('a'), bus('d'));

  const reset = scena();
  BattleScene.prototype._placeUnitsOneSide.call(reset, 'atk', false);
  BattleScene.prototype._placeUnitsOneSide.call(reset, 'def', false);

  const obl = scena();
  Object.assign(obl, { siegeWallCol: 40, siegeWallRowLo: 30, siegeWallRowHi: 80, siegeGateRow: 55 });
  const obroncy = BattleScene.prototype._placeSiegeDefenders.call(obl, bus('d'));

  // Kierunek na wroga z samych pozycji armii (atakujacy → obroncy i odwrotnie).
  const sredniaX = (l) => l.reduce((a, ru) => a + ru.group.position.x, 0) / l.length;
  const naObronce = Math.sign(sredniaX(start.def) - sredniaX(start.atk)) * 90;
  check('(B) armie stoja naprzeciw siebie wzdluz osi X', Math.abs(naObronce) === 90, naObronce);

  for (const [sciezka, lista, cel] of [
    ['rozstawienie, atakujacy', start.atk, naObronce], ['rozstawienie, obronca', start.def, -naObronce],
    ['reset, atakujacy', reset.atk, naObronce], ['reset, obronca', reset.def, -naObronce],
    ['oblezenie, obronca', obroncy, -naObronce],
  ]) {
    check('(B) ' + sciezka + ': rozstawione wszystkie ' + konne.length + ' jednostki konne', lista.length === konne.length, lista.length);
    for (const ru of lista) {
      const k = kurs(ru.group);
      check('(B) ' + sciezka + ': „' + ru.bu.nazwa + '" przodem do wroga', blad(k, cel) <= TOLERANCJA_DEG,
        { kurs: k, cel: (cel + 360) % 360, blad: blad(k, cel) });
    }
  }

  const zrodlo = fs.readFileSync(path.join(GRA, 'src', 'battle', 'battleScene.ts'), 'utf8');
  const wywolania = zrodlo.split('\n').filter((l) => /\bbuildUnitModel\(/.test(l) && !/^\s*(\/\/|\*)/.test(l));
  check('(B) kazde buildUnitModel w battleScene.ts prosi o widok bitwy',
    wywolania.length >= 4 && wywolania.every((l) => /'bitwa'\);/.test(l)), wywolania.map((l) => l.trim()));

  // ── (C) mutacje: pomiar wykrywa oba znane bledy ────────────────────────────
  for (const name of SKOSNE) {
    const g = build(konne.find((u) => u['Jednostka'] === name)); // ustawienie mapowe = stan sprzed poprawki
    g.rotation.y = Math.PI / 2;
    const e = blad(kurs(g), 90);
    check('(C1) „' + name + '": ustawienie 3/4 pod kursem bitwy jest wykrywane', e > 45 && e < 70, { blad: e });
  }
  for (const u of konne) {
    const g = build(u, 'bitwa');
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    for (const c of g.children) { c.position.applyQuaternion(q); c.quaternion.premultiply(q); }
    g.rotation.y = Math.PI / 2;
    const e = blad(kurs(g), 90);
    check('(C2) „' + u['Jednostka'] + '": bryla tylem do wroga jest wykrywana', e >= 180 - TOLERANCJA_DEG, { blad: e });
  }

  // ── (D) mapa i miniatury bez zmian ─────────────────────────────────────────
  for (const name of SKOSNE) {
    const u = konne.find((x) => x['Jednostka'] === name);
    const bitwa = kurs(build(u, 'bitwa'));
    const mapa = kurs(build(u)); // po bitewnym: kolejnosc budowy nie moze zmieniac mapy
    check('(D) „' + name + '": mapa zachowuje 3/4 (1,02 rad), bitwa ma 0',
      blad(mapa, SKOS_DEG) <= TOLERANCJA_DEG && blad(bitwa, 0) <= TOLERANCJA_DEG, { mapa, bitwa });
  }

  console.log('\nbraz-rydwany-orientacja-test: ' + pass + ' pass, ' + fail + ' fail');
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
