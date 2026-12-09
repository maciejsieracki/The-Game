'use strict';
/**
 * diplo-shared-war-engine-r4-test.cjs -- R-WEB-DIPLO-AI-ALLIANCES-STAGE1 ALLY1A (runda 4: wykonawcze testy wpiecia).
 *
 * Uruchamia REALNY kod (esbuild): diplomacy.ts (allianceCoreMet), ai-ai-treaty-evaluate.ts,
 * diplomacy-proposals.ts (evaluateProposal), diplomacy-shared-war-proposal.ts, save.ts (deserializeGame).
 * Mutacje zrodla (plugin onLoad, kopia w pamieci, dysk NIE zmieniany) MUSZA czerwienic zachowanie.
 *
 *  (A) allianceCoreMet: flaga wspolnej wojny znosi wymog Relacji, Zaufanie >= 90 zostaje (Q118=A);
 *  (B) stan epizodu: wspolna wojna trwa, dopoki OBIE strony sa w wojnie z X; po koncu wracaja zwykle progi;
 *  (C) AI<->AI (evaluateTreatyOffer): sojusz pelny przy Relacji < 130 tylko z wspolna wojna;
 *  (D) gracz<->AI (evaluateProposal): j.w. (czwarte miejsce oceny rdzenia);
 *  (E) +90 raz na epizod, nowy epizod po koncu wojny;
 *  (F) zapis -> wczytanie na realnym save.ts;
 *  (M) 7 mutacji wykonawczych modulow + 12 mutacji kontraktow wiringu main.ts/ai.ts (min. 6 wymagane).
 *
 *   node tools/diplo-shared-war-engine-r4-test.cjs   # exit 0 = zielone i mutanty wykryte
 */
const fs = require('fs');
const path = require('path');

(async () => {
const GRA_ROOT = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(GRA_ROOT, 'node_modules', 'esbuild'));
const GAME_DIR = path.resolve(GRA_ROOT, 'src', 'game');
const MAIN_SRC = fs.readFileSync(path.resolve(GRA_ROOT, 'src', 'main.ts'), 'utf8');
const F = (n) => path.resolve(GAME_DIR, n);
const AI_SRC = fs.readFileSync(F('ai.ts'), 'utf8');

let failures = 0;
let passes = 0;
function check(name, cond, detail) {
  if (cond) passes++;
  else { failures++; console.log('FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}

/** Bundle wejscia z podmiana wskazanych plikow zrodlowych (mutacje w pamieci). */
async function bundleWith(entry, overrides) {
  const plugin = {
    name: 'ovr',
    setup(b) {
      b.onLoad({ filter: /\.ts$/ }, (args) => {
        const o = overrides && overrides[args.path];
        if (o === undefined) return undefined;
        return { contents: o(fs.readFileSync(args.path, 'utf8')), loader: 'ts', resolveDir: path.dirname(args.path) };
      });
    },
  };
  const res = await esbuild.build({
    stdin: { contents: entry, resolveDir: GAME_DIR, sourcefile: 'entry.ts', loader: 'ts' },
    bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
    plugins: [plugin], loader: { '.json': 'json', '.svg': 'text', '.css': 'text' },
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', res.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

const ENTRY = [
  "export { allianceCoreMet, getEffectiveDiplomacyParams } from './diplomacy';",
  "export { evaluateTreatyOffer } from './ai-ai-treaty-evaluate';",
  "export { evaluateProposal } from './diplomacy-proposals';",
  "export { isSharedWarActiveForPair, isSharedWarActiveBetween, setSharedWarWarProvider, importSharedWarEpisodes as impEp, exportSharedWarEpisodes as expEp, grantSharedWarTrust, getSharedWarEpisodeState, pruneSharedWarEpisodesInPlace, pruneEndedSharedWarEpisodes } from './diplomacy-shared-war-proposal';",
].join('\n');
const R = await bundleWith(ENTRY, {});
const P = R.getEffectiveDiplomacyParams();
const wars = new Set();
const atWar = (o, x) => wars.has(o + ':' + x) || wars.has(x + ':' + o);

// (A)
check('A1 bez flagi: Relacja 0 / Zaufanie 95 -> brak rdzenia', R.allianceCoreMet(95, 0, P.progSojuszRelacja, P, 0, false) === false);
check('A2 z flaga: Relacja 0 / Zaufanie 95 -> rdzen spelniony', R.allianceCoreMet(95, 0, P.progSojuszRelacja, P, 0, true) === true);
check('A3 z flaga: Zaufanie 89 nadal za nisko', R.allianceCoreMet(89, 200, P.progSojuszRelacja, P, 0, true) === false);
check('A4 bez flagi: Relacja i Zaufanie spelnione -> OK (brak regresji)', R.allianceCoreMet(90, P.progSojuszRelacja, P.progSojuszRelacja, P) === true);

// (B)
const EP = ['1-2-x3-t60'];
wars.clear(); wars.add('1:3'); wars.add('2:3');
check('B1 epizod trwa: obie strony w wojnie z X', R.isSharedWarActiveForPair(2, 1, EP, atWar) === true);
wars.delete('2:3');
check('B2 epizod konczy sie, gdy B wychodzi z wojny z X', R.isSharedWarActiveForPair(1, 2, EP, atWar) === false);
wars.clear(); wars.add('1:3'); wars.add('2:3');
check('B3 inna para -> brak epizodu', R.isSharedWarActiveForPair(1, 4, EP, atWar) === false);
check('B4 pusty stan -> brak epizodu', R.isSharedWarActiveForPair(1, 2, [], atWar) === false);
R.setSharedWarWarProvider(null);
check('B5 bez dostawcy wojny isSharedWarActiveBetween = false', R.isSharedWarActiveBetween(1, 2) === false);
R.setSharedWarWarProvider(atWar); R.impEp(EP);
check('B6 z dostawca i epizodem isSharedWarActiveBetween = true', R.isSharedWarActiveBetween(1, 2) === true);
// (B7) ALLY1A r5 (zarzut 1): koniec wspolnej wojny (pokoj) kasuje klucz; pozniejsza NIEZALEZNA wojna obu z X nie wznawia premii/rdzenia
R.impEp(EP);
wars.delete('2:3');
R.pruneSharedWarEpisodesInPlace(atWar);
check('B7a po pokoju epizod usuniety z zapisu', R.expEp().length === 0, R.expEp());
wars.add('2:3');
check('B7b niezalezna ponowna wojna obu z X NIE wznawia wspolnej wojny', R.isSharedWarActiveBetween(1, 2) === false);
R.impEp(EP); // epizod zaakceptowany ponownie w tej samej turze startu -> wojna trwa
check('B7c aktywny epizod zostaje (obie strony w wojnie) po prune', (R.pruneSharedWarEpisodesInPlace(atWar), R.expEp().length === 1));
check('B7d pure prune: klucz z zakonczona wojna znika, aktywny zostaje', JSON.stringify(R.pruneEndedSharedWarEpisodes(['1-2-x3-t60', '1-4-x3-t61'], (o, x) => (o === 1 || o === 2) && x === 3)) === JSON.stringify(['1-2-x3-t60']));
R.impEp(EP);

// (C)
const side = (power, gold) => ({ power, treasuryGold: gold, allies: [], enemies: [] });
const tctx = (o) => Object.assign({
  actionId: 'sojusz_pelny', proposer: side(1000, 9999), target: side(1000, 9999),
  relacja: 40, zaufanie: 95, willingness: 0.9, warStatus: 'pokoj', hasNap: false, hasAlliance: false, sharesBorder: true,
}, o || {});
check('C1 AI<->AI: Relacja 40, Zaufanie 95, bez wspolnej wojny -> odmowa', R.evaluateTreatyOffer(tctx()).accept === false);
const c2 = R.evaluateTreatyOffer(tctx({ wspolnaWojnaAktywna: true }));
check('C2 AI<->AI: ta sama para z wspolna wojna -> akceptacja', c2.accept === true, c2);
check('C3 AI<->AI: wspolna wojna, ale Zaufanie 60 -> nadal odmowa', R.evaluateTreatyOffer(tctx({ wspolnaWojnaAktywna: true, zaufanie: 60 })).accept === false);

// (D)
function propCtx() {
  return {
    relation: { status: 'pokoj', zaufanie: 95, respekt: 20 }, stanWojny: false, turn: 60,
    proposerRespekt: 50, responderRespekt: 50, militaryRatio: 1, respektWzgledny: 0.5, proposerWiarygodnosc: 100, activeDeals: [],
  };
}
const prop = (a, b) => ({ actionId: 'sojusz_pelny', proposerOwnerId: a, responderOwnerId: b, payload: {} });
let pr1, pr2;
try {
  R.setSharedWarWarProvider(atWar); R.impEp(EP);
  pr1 = R.evaluateProposal(prop(1, 2), propCtx());
  pr2 = R.evaluateProposal(prop(1, 4), propCtx());
} catch (e) { pr1 = { err: String(e) }; pr2 = pr1; }
check('D1 propozycja sojuszu pary z wspolna wojna (Relacja 115 < 130, Zaufanie 95) -> przyjeta', pr1 && pr1.accepted === true, pr1);
check('D2 ta sama relacja z cywilizacja bez wspolnej wojny -> odmowa (Relacja)', pr2 && pr2.accepted === false && /Relacj/.test(String(pr2.reason)), pr2);
R.impEp([]);
const pr3 = R.evaluateProposal(prop(1, 2), propCtx());
check('D3 po wyczyszczeniu epizodow (koniec wspolnej wojny) zwykle progi wracaja', pr3.accepted === false, pr3);

// (E)
const e0 = R.getSharedWarEpisodeState();
const g1 = R.grantSharedWarTrust(10, e0, 1, 2, 3, 41);
const g2 = R.grantSharedWarTrust(g1.trust, g1.episodes, 1, 2, 3, 41);
const g3 = R.grantSharedWarTrust(g2.trust, g2.episodes, 1, 2, 3, 70);
check('E1 +90 raz: 10 -> 100 (clamp), drugi raz w epizodzie 0, nowy epizod znow premia', g1.granted && g1.trust === 100 && !g2.granted && g3.granted);

// (F) zapis -> wczytanie na realnym save.ts
let saveOk = false;
let saveDetail = null;
try {
  const SV = await bundleWith("export * from './save';", {});
  const withField = SV.deserializeGame(JSON.stringify({ wersja: SV.SAVE_VERSION, sharedWarGranted: ['1-2-x3-t60'] }));
  const old = SV.deserializeGame(JSON.stringify({ wersja: SV.SAVE_VERSION }));
  saveOk = JSON.stringify(withField.sharedWarGranted) === JSON.stringify(['1-2-x3-t60']) && old.sharedWarGranted === undefined;
  saveDetail = { withField: withField.sharedWarGranted, old: old.sharedWarGranted };
} catch (e) { saveDetail = String(e && e.message || e); }
check('F1 save.ts: sharedWarGranted przechodzi deserializeGame, stary zapis bez pola = undefined', saveOk, saveDetail);

// (M) mutacje wykonawcze
async function mutRed(label, file, from, to, probe) {
  const src = fs.readFileSync(F(file), 'utf8');
  if (src.indexOf(from) < 0) { check('MUT ' + label + ' wzorzec istnieje', false); return; }
  let red = false;
  try {
    const Mm = await bundleWith(ENTRY, { [F(file)]: (t) => t.replace(from, to) });
    Mm.setSharedWarWarProvider(atWar); Mm.impEp(EP);
    wars.clear(); wars.add('1:3'); wars.add('2:3');
    red = probe(Mm) === false;
  } catch (e) { red = true; }
  check('MUT ' + label + ' wykryty', red);
}
await mutRed('M1 diplomacy.ts: allianceCoreMet ignoruje flage', 'diplomacy.ts',
  'return allianceCoreMetDuringSharedWar(zaufanie, minZ, sharedWarActive, score, minScore);',
  'return zaufanie >= minZ && score >= minScore;',
  (Mm) => Mm.allianceCoreMet(95, 0, P.progSojuszRelacja, P, 0, true) === true);
await mutRed('M2 diplomacy.ts: wspolna wojna znosi tez wymog Zaufania', 'diplomacy.ts',
  'return allianceCoreMetDuringSharedWar(zaufanie, minZ, sharedWarActive, score, minScore);',
  'return sharedWarActive || (zaufanie >= minZ && score >= minScore);',
  (Mm) => Mm.allianceCoreMet(10, 0, P.progSojuszRelacja, P, 0, true) === false);
await mutRed('M3 ai-ai-treaty-evaluate.ts: ocena AI<->AI nie przekazuje flagi', 'ai-ai-treaty-evaluate.ts',
  'params, 0, ctx.wspolnaWojnaAktywna === true,', 'params, 0, false,',
  (Mm) => Mm.evaluateTreatyOffer(tctx({ wspolnaWojnaAktywna: true })).accept === true);
await mutRed('M4 diplomacy-proposals.ts: propozycja nie przekazuje flagi do rdzenia', 'diplomacy-proposals.ts',
  'p, sojuszEase, wspolnaWojna, enemyRelief);', 'p, sojuszEase, false, enemyRelief);',
  (Mm) => Mm.evaluateProposal(prop(1, 2), propCtx()).accepted === true);
await mutRed('M5 diplomacy-proposals.ts: bramka Relacji niezniesiona w propozycji', 'diplomacy-proposals.ts',
  'if (score < minScore && !(wspolnaWojna && coreMet)) {', 'if (score < minScore) {',
  (Mm) => Mm.evaluateProposal(prop(1, 2), propCtx()).accepted === true);
await mutRed('M6 shared-war-proposal.ts: epizod nigdy nie jest aktywny', 'diplomacy-shared-war-proposal.ts',
  'if (atWar(a, x) && atWar(b, x)) return true;', 'if (false) return true;',
  (Mm) => Mm.isSharedWarActiveBetween(1, 2) === true);
await mutRed('M7 shared-war-proposal.ts: epizod trwa po wyjsciu B z wojny', 'diplomacy-shared-war-proposal.ts',
  'if (atWar(a, x) && atWar(b, x)) return true;', 'if (atWar(a, x) || atWar(b, x)) return true;',
  (Mm) => { wars.delete('2:3'); return Mm.isSharedWarActiveForPair(1, 2, ['1-2-x3-t60'], atWar) === false; });

// (W) kontrakty wiringu main.ts / ai.ts (plik wykonywalny tylko w przegladarce)
const wiring = (main, ai) => {
  const rs = main.indexOf('function runAiAiSharedWarProposals(');
  const rb = rs >= 0 ? main.slice(rs, rs + 3600) : '';
  const cs = main.indexOf('function sharedWarCtxFor(');
  const cb = cs >= 0 ? main.slice(cs, cs + 900) : '';
  return [
    /bAtWarWithX: getDiploRelation\(b, x\)\.status === 'wojna'/.test(cb),
    /aAtWarWithX: getDiploRelation\(a, x\)\.status === 'wojna'/.test(cb),
    /if \(!isWarRulesMultiwarEnabled\(\)\) return;/.test(rb),
    /if \(interCivWarBlockedForAi\(b, x\)\) continue;/.test(rb),
    /recordDiploFactor\(a, b, 'wspolna_wojna'/.test(rb),
    /grantSharedWarTrust\(/.test(rb),
    /setSharedWarWarProvider\(\(o, x\) => getDiploRelation\(o, x\)\.status === 'wojna'\)/.test(main),
    /runAiAiSharedWarProposals\(\);/.test(main),
    /wspolnaWojnaAktywna: isSharedWarActiveBetween\(p, t\)/.test(main),
    /wspolnaWojnaAktywna: isSharedWarActiveBetween\(ownerId, ME\(\)\)/.test(main),
    /wspolnaWojnaAktywna: isSharedWarActiveBetween\(ownerId, otherId\)/.test(main),
    /rel\.wspolnaWojnaAktywna === true,\s*\n\s*rel\.enemyRelief \?\? NO_SHARED_ENEMY_RELIEF,\s*\n\s*\);/.test(ai),
    /wspolnaWojnaAktywna: rel\.wspolnaWojnaAktywna === true/.test(ai),
  ];
};
const w0 = wiring(MAIN_SRC, AI_SRC);
check('W0 wszystkie kontrakty wiringu spelnione na zrodle', w0.every(Boolean), w0.map((v, i) => (v ? null : i)).filter((v) => v !== null));
function wireMut(label, which, from, to) {
  const src = which === 'main' ? MAIN_SRC : AI_SRC;
  if (src.indexOf(from) < 0) { check('MUT ' + label + ' wzorzec istnieje', false); return; }
  const mutated = src.split(from).join(to);
  const w = which === 'main' ? wiring(mutated, AI_SRC) : wiring(MAIN_SRC, mutated);
  check('MUT ' + label + ' wykryty', w.some((v) => !v));
}
wireMut('W1 sharedWarCtxFor: bAtWarWithX zawsze false', 'main', "bAtWarWithX: getDiploRelation(b, x).status === 'wojna'", 'bAtWarWithX: false');
wireMut('W2 usuniete wywolanie runAiAiSharedWarProposals', 'main', 'runAiAiSharedWarProposals();', '/* usuniete */');
wireMut('W3 usuniety dostawca stanu wojny', 'main', "setSharedWarWarProvider((o, x) => getDiploRelation(o, x).status === 'wojna');", '');
wireMut('W4 usunieta flaga w ticku sojuszy AI<->AI', 'main', 'wspolnaWojnaAktywna: isSharedWarActiveBetween(p, t)', 'wspolnaWojnaAktywna: false');
wireMut('W5 usunieta flaga pary gracz<->AI w ocenie AI', 'main', 'wspolnaWojnaAktywna: isSharedWarActiveBetween(ownerId, ME()),', '');
wireMut('W6 usunieta flaga pary AI<->AI w decideAIDiplomacy', 'main', 'wspolnaWojnaAktywna: isSharedWarActiveBetween(ownerId, otherId),', '');
wireMut('W7 ai.ts: allianceCoreMet bez flagi', 'ai', '      0,\n      rel.wspolnaWojnaAktywna === true,\n      rel.enemyRelief ?? NO_SHARED_ENEMY_RELIEF,\n    );', '      0,\n      false,\n      rel.enemyRelief ?? NO_SHARED_ENEMY_RELIEF,\n    );');
wireMut('W8 usuniety +90 (grantSharedWarTrust)', 'main', 'const granted = grantSharedWarTrust(', 'const granted = { granted: false, trust: 0, episodes: getSharedWarEpisodeState() }; void (');
wireMut('W9 usunieta bramka flagi multiwar', 'main', '      if (!isWarRulesMultiwarEnabled()) return;\n      // ALLY1A r5', '      // ALLY1A r5');
wireMut('W10 usunieta bramka interCivWarBlockedForAi', 'main', 'if (interCivWarBlockedForAi(b, x)) continue;', '');
wireMut('W11 usuniety wiersz czynnika w panelu', 'main', "recordDiploFactor(a, b, 'wspolna_wojna', granted.trust - trustBefore);", '');
check('W13 prune epizodow wywolany co ture w silniku', /function runAiAiSharedWarProposals\(\): void \{[\s\S]{0,700}pruneSharedWarEpisodesInPlace\(/.test(MAIN_SRC));
check('W12 etykieta czynnika w panelu istnieje', /wspolna_wojna:\s*'Wspólna wojna/.test(fs.readFileSync(F('diplomacy-factors.ts'), 'utf8')));

console.log(`diplo-shared-war-engine-r4-test: ${passes} pass / ${failures} fail`);
process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
