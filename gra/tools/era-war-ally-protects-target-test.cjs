/**
 * R-EPOKA-SOJUSZ-CHRONI-CEL-Q1 (decyzja właściciela Q119=A, 2026-12-09): cywilizacja, z którą ktoś ma
 * SOJUSZ formalny, jest chroniona przed wojną epoki (Kamień/Brąz/Żelazo). Wojna epoki nigdy nie wybiera
 * za cel sojusznika (para dowolna: AI↔AI, AI↔gracz). Wojna epoki NIE zrywa sojuszu z trzecią cywilizacją.
 *
 * Część A -- PRAWDZIWY moduł (esbuild): game/war-rules-multiwar.ts (isWarTreatyBlocked).
 * Część B -- PRAWDZIWY moduł (esbuild): game/forced-war-common.ts (assignForcedWarPairings) z predykatem
 *           pary identycznym jak main.ts isForcedWarPairBlocked (= isWarTreatyBlocked eraWar=true).
 * Część C -- PRAWDZIWY moduł (esbuild): game/ai.ts (decideAIDiplomacy) -- guardy wczesnego zwrotu
 *           Brązu/Kamienia/Żelaza nie wypowiadają wojny sojusznikowi celu.
 * Część D -- mutacje: 4+ usunięć blokady sojuszem muszą dawać wynik czerwony.
 *
 * Uruchomienie (z katalogu gra/): node tools/era-war-ally-protects-target-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const SRC = path.resolve(GRA_ROOT, 'src');
const TMP = path.resolve(__dirname);

let passed = 0;
let failed = 0;
const assert = (cond, label) => {
  if (cond) { passed++; console.log('  PASS: ' + label); }
  else { failed++; console.log('  FAIL: ' + label); }
};

const buildFile = (entry, tag) => {
  const out = path.join(TMP, '.era-ally-' + tag + '-bundle.cjs');
  try {
    esbuild.buildSync({
      entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
      outfile: out, absWorkingDir: GRA_ROOT, logLevel: 'silent',
    });
    return require(out);
  } finally {
    try { fs.unlinkSync(out); } catch (e) { /* nieistotne */ }
  }
};
const buildStdin = (contents, tag) => {
  const out = path.join(TMP, '.era-ally-' + tag + '-bundle.cjs');
  try {
    esbuild.buildSync({
      stdin: { contents, resolveDir: path.join(SRC, 'game'), sourcefile: 'mut-' + tag + '.ts', loader: 'ts' },
      bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: out,
      absWorkingDir: GRA_ROOT, logLevel: 'silent',
    });
    return require(out);
  } finally {
    try { fs.unlinkSync(out); } catch (e) { /* nieistotne */ }
  }
};

const dist = (aq, ar, bq, br) => Math.abs(aq - bq) + Math.abs(ar - br);
const subj = (ownerId, q, r, era) => ({ ownerId, q, r, era });
const keyPair = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
const alliancePredicate = (pairs) => {
  const s = new Set(pairs.map(([a, b]) => keyPair(a, b)));
  return (a, b) => s.has(keyPair(a, b));
};
const pairsOf = (assignments) => {
  const set = new Set();
  for (const a of assignments) if (a.targetId !== 0) set.add(keyPair(a.ownerId, a.targetId));
  return [...set].sort();
};
const noBlock = () => false;

const WR_PATH = path.join(SRC, 'game', 'war-rules-multiwar.ts');
const FWC_PATH = path.join(SRC, 'game', 'forced-war-common.ts');
const AI_PATH = path.join(SRC, 'game', 'ai.ts');
const wrSrc = fs.readFileSync(WR_PATH, 'utf8');
const aiSrc = fs.readFileSync(AI_PATH, 'utf8');

// ---------------------------------------------------------------------------
console.log('--- A: isWarTreatyBlocked (prawdziwy moduł) ---');
let WR = null;
try { WR = buildFile(WR_PATH, 'wr-real'); } catch (e) { console.log('  FAIL: build war-rules-multiwar: ' + (e && e.message)); failed++; }
if (WR) {
  const f = WR.isWarTreatyBlocked;
  assert(f({ eraWar: true, hasNap: false, peaceLocked: false, hasAlliance: true }) === true, 'A1: wojna epoki + sojusz z celem = BLOKADA');
  assert(f({ eraWar: true, hasNap: true, peaceLocked: true, hasAlliance: true }) === true, 'A2: wojna epoki + sojusz + NAP + pokój = BLOKADA (sojusz)');
  assert(f({ eraWar: true, hasNap: true, peaceLocked: true, hasAlliance: false }) === false, 'A3: wojna epoki bez sojuszu omija NAP i pokój (R-WEB-ERA-WAR-IGNORE-TREATIES-Q1)');
  assert(f({ eraWar: false, hasNap: false, peaceLocked: false, hasAlliance: true }) === false, 'A4: zwykłe wypowiedzenie + sojusz: nie blokuje (sojusz zrywa breakTreatiesOnWar)');
  assert(f({ eraWar: false, hasNap: true, peaceLocked: false, hasAlliance: false }) === true, 'A5: zwykłe wypowiedzenie + NAP: blokuje (bez zmian)');
}

// ---------------------------------------------------------------------------
console.log('--- B: assignForcedWarPairings z predykatem main.ts (= isWarTreatyBlocked eraWar=true) ---');
let FWC = null;
try { FWC = buildFile(FWC_PATH, 'fwc-real'); } catch (e) { console.log('  FAIL: build forced-war-common: ' + (e && e.message)); failed++; }
if (FWC && WR) {
  const { assignForcedWarPairings } = FWC;
  // Predykat identyczny jak main.ts isForcedWarPairBlocked: wojna epoki, tylko sojusz blokuje.
  const mainPredicate = (allied) => (a, b) => WR.isWarTreatyBlocked({
    eraWar: true, hasNap: false, peaceLocked: false, hasAlliance: allied(a, b),
  });
  for (const era of ['stone', 'bronze', 'iron']) {
    const allied = alliancePredicate([[1, 2]]);
    const subjects = [subj(1, 0, 0, era), subj(2, 1, 0, era), subj(3, 4, 0, era)];
    const res = assignForcedWarPairings(subjects, [], {
      isPairBlocked: mainPredicate(allied), isAllied: allied, hexDistanceFn: dist,
      totalActiveForcedWarsByOwner: () => 0,
    });
    const pairs = pairsOf(res.assignments);
    assert(!pairs.includes('1-2'), 'B1/' + era + ': sojusznicy 1-2 NIE tworzą pary wojny epoki (' + pairs.join(',') + ')');
    assert(pairs.length === 1 && (pairs[0] === '1-3' || pairs[0] === '2-3'), 'B2/' + era + ': jedna para z niesojuszniczym 3 (' + pairs.join(',') + ')');
  }
  for (const era of ['stone', 'bronze', 'iron']) {
    // B5 (kombinacja AI↔gracz): sojusz gracz(0)↔AI(2) blokuje parę z 0 w każdej epoce.
    const allied = alliancePredicate([[0, 2]]);
    const subjects = [subj(0, 0, 0, era), subj(2, 1, 0, era), subj(3, 4, 0, era)];
    const res = assignForcedWarPairings(subjects, [], {
      isPairBlocked: mainPredicate(allied), isAllied: allied, hexDistanceFn: dist,
      totalActiveForcedWarsByOwner: () => 0,
    });
    const pairs = pairsOf(res.assignments);
    assert(!pairs.includes('0-2'), 'B5/' + era + ': sojusz gracz(0)↔AI(2) NIE tworzy pary wojny epoki (' + pairs.join(',') + ')');
  }
  {
    // Jedyny możliwy partner jest sojusznikiem -> brak pary, brak błędu (wojna się nie zaczyna).
    const allied = alliancePredicate([[1, 2]]);
    const res = assignForcedWarPairings([subj(1, 0, 0, 'bronze'), subj(2, 1, 0, 'bronze')], [], {
      isPairBlocked: mainPredicate(allied), isAllied: allied, hexDistanceFn: dist,
      totalActiveForcedWarsByOwner: () => 0,
    });
    assert(res.assignments.length === 0 && res.unresolvedOwnerIds.length === 2, 'B3: tylko sojusznik jako cel -> zero przydziałów, obie strony unresolved (bez wojny)');
  }
  {
    // Wolny cel fallbacku będący sojusznikiem jest wykluczony.
    const allied = alliancePredicate([[1, 5]]);
    const res = assignForcedWarPairings([subj(1, 0, 0, 'iron')], [], {
      isPairBlocked: mainPredicate(allied), isAllied: allied, hexDistanceFn: dist,
      totalActiveForcedWarsByOwner: () => 0,
      freeTargetCandidates: [subj(5, 1, 0, 'iron'), subj(6, 9, 0, 'iron')],
    });
    assert(res.assignments.length === 1 && res.assignments[0].targetId === 6, 'B4: fallback wybiera celem niesojusznika 6, nie sojusznika 5');
  }
}

// ---------------------------------------------------------------------------
console.log('--- C: decideAIDiplomacy (prawdziwy moduł ai.ts) -- sojusz z celem nie daje wypowiedzenia wojny epoki ---');
let AI = null;
try { AI = buildFile(AI_PATH, 'ai-real'); } catch (e) { console.log('  FAIL: build ai.ts: ' + (e && e.message)); failed++; }
const rel = (o) => ({
  partnerId: '2', relation: {}, respektWzgledny: 0.5, stanWojny: false,
  hasNapTreaty: false, peaceLocked: false, hasAllianceTreaty: false, ...o,
});
const decide = (api, relOpts, extra) => api.decideAIDiplomacy({
  myPlayerId: '1', agresja: 0.5, currentTurn: 50, relacje: [rel(relOpts)], ...extra,
});
const ERA_KEYS = ['bronzeForceWarTargetId', 'stoneForceWarTargetId', 'ironForceWarTargetId'];
if (AI) {
  for (const key of ERA_KEYS) {
    const cmds = decide(AI, { hasAllianceTreaty: true }, { [key]: 2 });
    assert(!cmds.some(c => c.type === 'wypowiedz_wojne' && c.targetId === '2'), key + ': sojusz z celem -> brak wypowiedz_wojne');
    const noAlly = decide(AI, { hasAllianceTreaty: false }, { [key]: 2 });
    assert(noAlly.some(c => c.type === 'wypowiedz_wojne' && c.targetId === '2'), key + ': bez sojuszu -> wypowiedz_wojne (kontrola dodatnia)');
  }
}

// ---------------------------------------------------------------------------
console.log('--- D: mutacje (każda musi dać wynik czerwony) ---');
{
  // M1: dawna reguła w isWarTreatyBlocked (sojusz nie blokuje wojny epoki).
  const m1src = wrSrc.replace('if (input.eraWar) return input.hasAlliance;', 'if (input.eraWar) return false;');
  assert(m1src !== wrSrc, 'D0: wzorzec M1 obecny w źródle');
  const M1 = buildStdin(m1src, 'm1');
  assert(M1.isWarTreatyBlocked({ eraWar: true, hasNap: false, peaceLocked: false, hasAlliance: true }) !== true,
    'D1: MUTACJA M1 (sojusz nie blokuje w isWarTreatyBlocked) -> czerwony wynik (A1)');
}
if (FWC && WR) {
  // M2: predykat pary bez sojuszu (main.ts isForcedWarPairBlocked bez hasAlliance).
  const allied = alliancePredicate([[1, 2]]);
  const mut = FWC.assignForcedWarPairings([subj(1, 0, 0, 'bronze'), subj(2, 1, 0, 'bronze')], [], {
    isPairBlocked: noBlock, isAllied: allied, hexDistanceFn: dist, totalActiveForcedWarsByOwner: () => 0,
  });
  assert(mut.assignments.length !== 0, 'D2: MUTACJA M2 (predykat pary bez sojuszu) -> sojusznicy zawiązują wojnę -> czerwony (B1)');
  // M3: fallback wolnego celu bez blokady sojuszem.
  // Mutant: brak blokady sojuszem i brak preferencji (isAllied nieobecne) -> najbliższy cel 5 (sojusznik).
  const mut3 = FWC.assignForcedWarPairings([subj(1, 0, 0, 'iron')], [], {
    isPairBlocked: noBlock, hexDistanceFn: dist, totalActiveForcedWarsByOwner: () => 0,
    freeTargetCandidates: [subj(5, 1, 0, 'iron'), subj(6, 9, 0, 'iron')],
  });
  assert(mut3.assignments.length === 1 && mut3.assignments[0].targetId === 5,
    'D3: MUTACJA M3 (fallback bez blokady sojuszem) -> wybiera sojusznika 5 -> czerwony (B4)');
}
if (AI) {
  // M4: usunięcie guardu hasAllianceTreaty we wszystkich trzech wczesnych zwrotach epoki.
  const m4src = aiSrc.split('&& !forcedRel.hasAllianceTreaty').join('');
  assert(m4src !== aiSrc, 'D4: wzorzec M4 obecny w źródle ai.ts (3 guardy)');
  const M4 = buildStdin(m4src, 'm4');
  const cmds4 = decide(M4, { hasAllianceTreaty: true }, { bronzeForceWarTargetId: 2 });
  assert(cmds4.some(c => c.type === 'wypowiedz_wojne' && c.targetId === '2'),
    'D4: MUTACJA M4 (guard sojuszu usunięty z ai.ts) -> wypowiedzenie sojusznikowi -> czerwony (C)');
  // M5: guard sojuszu usunięty tylko z Żelaza (sprawdza, że test wykrywa każdą z trzech gałęzi).
  const m5src = aiSrc.replace(/(if \(inp\.ironForceWarTargetId != null\) \{[\s\S]{0,400}?)&& !forcedRel\.hasAllianceTreaty/, '$1');
  assert(m5src !== aiSrc, 'D5: wzorzec M5 (tylko Żelazo) obecny w źródle ai.ts');
  const M5 = buildStdin(m5src, 'm5');
  const cmds5 = decide(M5, { hasAllianceTreaty: true }, { ironForceWarTargetId: 2 });
  assert(cmds5.some(c => c.type === 'wypowiedz_wojne' && c.targetId === '2'),
    'D5: MUTACJA M5 (guard Żelaza usunięty) -> czerwony (C, gałąź Żelaza)');
}

// ---------------------------------------------------------------------------
console.log('--- E: treatiesBrokenByWar (prawdziwy moduł diplomacy-treaties.ts) -- wojna pary nie zrywa sojuszu z trzecią cywilizacją ---');
let DT = null;
let TD = null;
try { DT = buildFile(path.join(SRC, 'game', 'diplomacy-treaties.ts'), 'dt-real'); } catch (e) { console.log('  FAIL: build diplomacy-treaties: ' + (e && e.message)); failed++; }
try { TD = buildFile(path.join(SRC, 'types', 'diplomacy.ts'), 'td-real'); } catch (e) { console.log('  FAIL: build types/diplomacy: ' + (e && e.message)); failed++; }
if (DT && TD) {
  const R = TD.RodzajTraktatu;
  const deal = (id, rodzaj, a, b) => ({ id, rodzaj, strony: [Math.min(a, b), Math.max(a, b)], wygasaTura: null });
  {
    // E1: wojna 1↔2; 1 ma sojusz z 3 (trzecia cywilizacja) i NAP z 2. Zrywany ma być tylko NAP pary 1↔2.
    const st = [deal('ally13', R.SojuszWojskowy, 1, 3), deal('nap12', R.PaktNieagresji, 1, 2)];
    const broken = DT.treatiesBrokenByWar(st, 1, 2);
    assert(JSON.stringify(broken) === JSON.stringify(['nap12']), 'E1: wojna 1↔2 zrywa tylko traktat pary 1↔2 (' + broken.join(',') + ')');
    const after = DT.removeTreatiesById(st, broken);
    assert(DT.allianceFormalKindBetween(after, 1, 3) === 'wojskowy', 'E2: po wojnie 1↔2 sojusz 1↔3 TRWA (allianceFormalKindBetween = wojskowy)');
  }
  {
    // E3 (kontrola dodatnia): sojusz pary wojującej jest zrywany przez breakTreatiesOnWar.
    const st = [deal('ally12', R.SojuszWojskowy, 1, 2), deal('ally13', R.SojuszWojskowy, 1, 3)];
    const broken = DT.treatiesBrokenByWar(st, 1, 2);
    assert(JSON.stringify(broken) === JSON.stringify(['ally12']), 'E3: sojusz pary wojującej 1↔2 jest zrywany, sojusz 1↔3 nie (' + broken.join(',') + ')');
  }
  {
    // E4: kombinacja AI↔gracz -- wojna gracz(0)↔AI(2) nie zrywa sojuszu AI(2)↔AI(3).
    const st = [deal('ally23', R.SojuszWojskowy, 2, 3), deal('nap02', R.PaktNieagresji, 0, 2)];
    const broken = DT.treatiesBrokenByWar(st, 0, 2);
    assert(JSON.stringify(broken) === JSON.stringify(['nap02']), 'E4: wojna 0↔2 nie zrywa sojuszu 2↔3 (' + broken.join(',') + ')');
  }
}

// ---------------------------------------------------------------------------
console.log('--- F: wywołania w main.ts (STRUKTURALNE: main.ts nie jest importowalny; sprawdzamy dokładne wyrażenie predykatu alians) ---');
// Każde wywołanie predykatu sojuszu w main.ts ma dokładnie jedną, znaną postać. Zmiana na `false`
// (mutacja MB/MC) zabiera wyrażenie i test wykrywa to jako czerwony wynik.
const MAIN_PATH = path.join(SRC, 'main.ts');
const mainSrc = fs.readFileSync(MAIN_PATH, 'utf8');
const CALL_SITES = [
  { id: 'F1', label: 'parowanie: isForcedWarPairBlocked (hasAlliance)', re: /hasAlliance: allianceFormalKindBetween\(activeDeals, a, b\) !== null,/g },
  { id: 'F2', label: 'relacja gracz↔AI przy wojnie epoki (hasAllianceTreaty, ownerId↔ME)', re: /hasAllianceTreaty: allianceFormalKindBetween\(activeDeals, ownerId, ME\(\)\) !== null,/g },
  { id: 'F3', label: 'relacja AI↔AI przy wojnie epoki (hasAllianceTreaty, ownerId↔otherId)', re: /hasAllianceTreaty: allianceFormalKindBetween\(activeDeals, ownerId, otherId\) !== null,/g },
  { id: 'F4', label: 'bramka wypowiedzenia AI (isWarTreatyBlocked hasAlliance, ownerId↔targetId)', re: /hasAlliance: allianceFormalKindBetween\(activeDeals, ownerId, targetId\) !== null,/g },
];
// Wykrycie mutacji (wyrażenie -> false) jest tu STRUKTURALNE: usunięcie wyrażenia z main.ts daje
// 0 wystąpień zamiast 1, co czerwieni asercję poniżej. Test NIE dowodzi zachowania gry w main.ts.
for (const site of CALL_SITES) {
  const n = (mainSrc.match(site.re) || []).length;
  assert(n === 1, site.id + ': ' + site.label + ' -- dokładnie 1 wystąpienie w main.ts (jest ' + n + '; mutacja -> false daje 0 = czerwony)');
}

console.log(`\nera-war-ally-protects-target-test: ${passed} pass, ${failed} fail`);
if (failed > 0) process.exitCode = 1;
