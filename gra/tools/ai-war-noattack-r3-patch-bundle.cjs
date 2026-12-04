'use strict';
/**
 * ai-war-noattack-r3-patch-bundle.cjs -- R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 runda 3.
 * Jak ai-war-noattack-patch-bundle.cjs (haki odczytowe __dbgUnits, __dbgCmdLog) + haki DIAGNOSTYCZNE
 * przejmowania pustego miasta (tylko logi, zadnej zmiany zachowania):
 *   - __dbgCmdLog: dodatkowo targetCityId rozkazu move;
 *   - __dbgCapLog: wejscie do tryAutoCaptureEmptyCityAt (kotwica, wlasciciel miasta, obroncy, fortyfikacje),
 *     wejscie do applyCityCaptureToMap (kto, ktore miasto, wlasciciel przed);
 *   - __dbgExecLog: kazde wywolanie executeAiCityMove (rozkaz, jednostka, targetVisible, hasCityDefenders,
 *     canOccupyCityHex, unitIsCivilian, miasto docelowe).
 * Uzycie (z gra/): node tools/ai-war-noattack-r3-patch-bundle.cjs <katalog-z-main.js> <katalog-wyjsciowy>
 * Kazdy wzorzec musi wystapic DOKLADNIE raz, inaczej blad.
 */
const fs = require('node:fs');
const path = require('node:path');

const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) { console.error('uzycie: <katalog-z-main.js> <katalog-wyjsciowy>'); process.exit(2); }
const src = path.resolve(srcDir);
const out = path.resolve(outDir);
if (out === src) { console.error('katalog wyjsciowy musi byc inny niz zrodlowy'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const TURN = '(typeof window.__eraTestDebug?.getWorldState === "function" ? window.__eraTestDebug.getWorldState().turn : null)';
let js = fs.readFileSync(path.join(src, 'main.js'), 'utf8');
const PATCHES = [
  ['getUnits: () => units,', 'getUnits: () => (window.__dbgUnits = units, units),'],
  [
    'commands = decideAITurn(ownerId, units, cities, map, data2, opts);',
    'commands = decideAITurn(ownerId, units, cities, map, data2, opts);'
      + ' try { if (ownerId === 1) { (window.__dbgDecideLog ??= []).push({ turn: ' + TURN + ', units: units.filter(u => u.ownerId === 1 && String(u.id).startsWith("civtest")).map(u => ({ id: u.id, q: u.q, r: u.r, hp: u.hp, ruchLeft: u.ruchLeft, inGarnizon: !!u.inGarnizon })),'
      + ' cities: cities.filter(c => c.ownerId !== 1 && c.id === "city0").map(c => ({ id: c.id, owner: c.ownerId, q: c.q, r: c.r, garnizon: c.garnizon ?? null, defenders: hasCityDefenders(c, units, cityDefenderOptions(c)), nTargets: (opts.canEngageOwner ? opts.canEngageOwner(c.ownerId) : null) })) }); } } catch (__e) { (window.__dbgDecideLog ??= []).push({ err: String(__e) }); }'
      + ' (window.__dbgCmdLog ??= []).push({ owner: ownerId, cmds: (commands || []).filter(c => c.type === "move" || c.type === "attack").map(c => ({ t: c.type, u: c.unitId, tg: c.targetUnitId ?? null, q: c.toQ ?? null, r: c.toR ?? null, tc: c.targetCityId ?? null })) });',
  ],
  [
    'tryAutoCaptureEmptyCityAt2 = function(q, r2, arrivingUnits) {',
    'tryAutoCaptureEmptyCityAt2 = function(q, r2, arrivingUnits) {'
      + ' try { const __c = cities.find(c => c.q === q && c.r === r2); (window.__dbgCapLog ??= []).push({ fn: "tryAuto", turn: ' + TURN + ', q, r: r2,'
      + ' arriving: (arrivingUnits || []).map(u => u.id + ":" + u.ownerId + ":" + u.q + "," + u.r), cityId: __c?.id ?? null, cityOwner: __c?.ownerId ?? null, garnizon: __c?.garnizon ?? null, maMur: __c?.maMur ?? null,'
      + ' built: __c ? (cityBuilt.get(__c.id) ?? []).filter(b => /palis|mur|fort|baszt|garniz|koszar/i.test(String(b))) : null,'
      + ' noDefenders: __c ? canCaptureCityWithoutBattle(__c, units, cityDefenderOptions(__c)) : null }); } catch (__e) { (window.__dbgCapLog ??= []).push({ fn: "tryAuto-logerr", e: String(__e) }); }',
  ],
  [
    'applyCityCaptureToMap2 = function(city, atkRoster, atkOwner, anchor = atkRoster[0] ?? null) {',
    'applyCityCaptureToMap2 = function(city, atkRoster, atkOwner, anchor = atkRoster[0] ?? null) {'
      + ' (window.__dbgCapLog ??= []).push({ fn: "applyCapture", turn: ' + TURN + ', cityId: city.id, oldOwner: city.ownerId, atkOwner, anchor: anchor ? anchor.id : null });',
  ],
  [
    'function executeAiCityMove(opts) {',
    'function executeAiCityMove(opts) {'
      + ' try { const __d = opts.cities.find(c => c.q === opts.command.toQ && c.r === opts.command.toR) || null; (window.__dbgExecLog ??= []).push({ turn: ' + TURN + ', cmd: { u: opts.command.unitId, q: opts.command.toQ, r: opts.command.toR, tc: opts.command.targetCityId ?? null },'
      + ' unit: { id: opts.unit.id, owner: opts.unit.ownerId, q: opts.unit.q, r: opts.unit.r, ruchLeft: opts.unit.ruchLeft },'
      + ' targetVisible: opts.targetVisible, hasCityDefenders: opts.hasCityDefenders, canOccupyCityHex: opts.canOccupyCityHex, unitIsCivilian: opts.unitIsCivilian,'
      + ' builtIds: opts.cityBuiltIds, destCity: __d && { id: __d.id, owner: __d.ownerId, maMur: __d.maMur ?? null } }); } catch (__e) {}',
  ],
];
for (const [from, to] of PATCHES) {
  const n = js.split(from).length - 1;
  if (n !== 1) { console.error(`wzorzec wystapil ${n} razy: ${from}`); process.exit(2); }
  js = js.split(from).join(to);
}
fs.writeFileSync(path.join(out, 'main.js'), js);
fs.copyFileSync(path.join(src, 'Gra-LIVE.html'), path.join(out, 'Gra-LIVE.html'));
console.log('OK ' + path.join(out, 'Gra-LIVE.html'));
