'use strict';
/**
 * ai-ai-alliance-proposal-exec-test.cjs -- R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1, CZĘŚĆ 1 (ALLY1B).
 * WYKONAWCZY test (esbuild na realnym module gra/src/game/ai-ai-alliance-proposal.ts + ai-ai-treaty-evaluate.ts):
 *  (P1) wojna pary -> odmowa 'wojna' (nawet przy idealnych wartościach);
 *  (P2) rozejm -> odmowa 'rozejm';
 *  (P3) istniejący sojusz -> odmowa 'juz_sojusz';
 *  (P4) limit sojuszy -> odmowa 'limit_sojuszy' (bez wywołania E1);
 *  (P5) wysokie Zaufanie/Relacja/gotowość -> akceptacja, rodzaj 'sojusz_pelny' dla allianceKind 'pelny';
 *  (P6) akceptacja defensywna -> akcja 'sojusz_defensywny';
 *  (P7) niskie Zaufanie (poniżej rdzenia) -> odmowa 'odmowa_e1' (E1 działa, nie jest atrapą);
 *  (P8) wspolnaWojnaAktywna znosi wymóg Relacji (Zaufanie nadal wymagane) -> akceptacja przy niskiej Relacji;
 *  (P9) determinizm: dwa wywołania tą samą wejściową daje ten sam wynik.
 *  Mutanty (kopia źródła w pamięci, esbuild; każdy musi czerwienić test):
 *  M1 bramka wojny usunięta; M2 bramka limitu usunięta; M3 bramka istniejącego sojuszu usunięta;
 *  M4 wywołanie E1 zastąpione akceptacją; M5 mapowanie allianceKind odwrócone.
 *
 *   node tools/ai-ai-alliance-proposal-exec-test.cjs   # exit 0 = wszystko zielone i mutanty wykryte
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src/game/ai-ai-alliance-proposal.ts');
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ai-alli-exec-'));

function bundleFrom(source) {
  // Kopia źródła obok oryginału (importy względne), z mutacją w pamięci.
  const dir = path.dirname(SRC);
  const tmpSrc = path.join(dir, `.__mut_${process.pid}_${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(tmpSrc, source);
  try {
    const out = path.join(TMP, `b_${Math.random().toString(36).slice(2)}.cjs`);
    esbuild.buildSync({
      entryPoints: [tmpSrc],
      bundle: true,
      format: 'cjs',
      platform: 'node',
      outfile: out,
      logLevel: 'silent',
    });
    delete require.cache[out];
    return require(out);
  } finally {
    fs.unlinkSync(tmpSrc);
  }
}

const ORIGINAL = fs.readFileSync(SRC, 'utf8');

const side = (power, allies = []) => ({ power, treasuryGold: 0, allies, enemies: [] });
const base = {
  proposer: side(100),
  target: side(100),
  allianceKind: 'pelny',
  relacja: 200,
  zaufanie: 100,
  willingness: 0.95,
  warStatus: 'pokoj',
  hasRozejm: false,
  hasAlliance: false,
  limitPozwala: true,
  sharesBorder: true,
  hasNap: false,
  wspolnaWojnaAktywna: false,
};

function runAll(mod) {
  const f = mod.decideAiAiAllianceProposal;
  const act = mod.aiAiAllianceActionFor;
  const results = {};
  results.P1 = f({ ...base, warStatus: 'wojna' }).powod === 'wojna';
  results.P2 = f({ ...base, hasRozejm: true, warStatus: 'rozejm' }).powod === 'rozejm';
  results.P3 = f({ ...base, hasAlliance: true }).powod === 'juz_sojusz';
  const lim = f({ ...base, limitPozwala: false });
  results.P4 = lim.powod === 'limit_sojuszy' && lim.eval === null;
  const ok = f(base);
  results.P5 = ok.accept === true && ok.powod === 'akceptacja' && act('pelny') === 'sojusz_pelny';
  results.P6 = f({ ...base, allianceKind: 'defensywny' }).accept === true && act('defensywny') === 'sojusz_defensywny';
  const low = f({ ...base, zaufanie: 10 });
  results.P7 = low.accept === false && low.powod === 'odmowa_e1' && low.eval !== null;
  const lowRel = f({ ...base, relacja: 20, zaufanie: 100, wspolnaWojnaAktywna: true });
  const lowRelNoWar = f({ ...base, relacja: 20, zaufanie: 100, wspolnaWojnaAktywna: false });
  results.P8 = lowRel.accept === true && lowRelNoWar.accept === false;
  const a = JSON.stringify(f(base));
  const b = JSON.stringify(f(base));
  results.P9 = a === b;
  return results;
}

let failures = 0;
const baseline = runAll(bundleFrom(ORIGINAL));
for (const [k, v] of Object.entries(baseline)) {
  console.log(`${k} ${v ? 'OK' : 'FAIL'}`);
  if (!v) failures++;
}

const mutants = {
  M1: [`if (inp.warStatus === 'wojna') return { accept: false, powod: 'wojna', eval: null };`, ``],
  M2: [`if (!inp.limitPozwala) return { accept: false, powod: 'limit_sojuszy', eval: null };`, ``],
  M3: [`if (inp.hasAlliance) return { accept: false, powod: 'juz_sojusz', eval: null };`, ``],
  M4: [`if (ev.accept) return { accept: true, powod: 'akceptacja', eval: ev };`, `if (true) return { accept: true, powod: 'akceptacja', eval: ev };`],
  M5: [`return kind === 'pelny' ? 'sojusz_pelny' : 'sojusz_defensywny';`, `return kind === 'pelny' ? 'sojusz_defensywny' : 'sojusz_pelny';`],
};

for (const [name, [from, to]] of Object.entries(mutants)) {
  if (!ORIGINAL.includes(from)) {
    console.log(`${name} BLAD: wzorzec mutacji nie występuje w źródle`);
    failures++;
    continue;
  }
  const mutated = ORIGINAL.replace(from, to);
  const res = runAll(bundleFrom(mutated));
  const detected = Object.values(res).some((v, i) => v !== Object.values(baseline)[i]);
  console.log(`${name} ${detected ? 'WYKRYTY' : 'NIEWYKRYTY'}`);
  if (!detected) failures++;
}

fs.rmSync(TMP, { recursive: true, force: true });
if (failures > 0) {
  console.log(`FAILURES=${failures}`);
  process.exit(1);
}
console.log('WSZYSTKO ZIELONE');
