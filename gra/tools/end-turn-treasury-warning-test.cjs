'use strict';
/**
 * end-turn-treasury-warning-test.cjs — R-WEB-ECON-END-TURN-TREASURY-WARNING-AHEAD-Q1.
 *
 * Sprawdza src/game/no-negative-stocks.ts:
 *  - prognozaSkarbcaZapowiedz: zapowiedź tylko gdy skarbiec spadnie poniżej zera w ciągu
 *    NNS_ZAPOWIEDZ_HORYZONT (=3) najbliższych tur; numer tury i brak są poprawne,
 *  - brak zapowiedzi: dodatnie netto, netto 0, zapas starczający w całym horyzoncie,
 *    prognoza już ujemna (to robota bramki, nie zapowiedź),
 *  - zapowiedź NIE zmienia werdyktu decideEndTurnGate (te same wejścia → ten sam wynik),
 *  - mutacje na kopii logiki: horyzont 0 i odwrócony znak netto wykrywane przez test.
 *
 * Run: node tools/end-turn-treasury-warning-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(__dirname, '.end-turn-treasury-warning-entry.ts');
const BUNDLE = path.resolve(__dirname, '.end-turn-treasury-warning-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  NNS_ZAPOWIEDZ_HORYZONT,
  prognozaSkarbcaZapowiedz,
  decideEndTurnGate,
} from '../src/game/no-negative-stocks';
`, 'utf8');

let M;
try {
  esbuild.buildSync({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs',
    target: 'node18', outfile: BUNDLE, absWorkingDir: GRA_ROOT, logLevel: 'silent',
  });
  M = require(BUNDLE);
} finally {
  try { fs.unlinkSync(ENTRY); } catch (_) {}
}

let passed = 0, failed = 0;
function ok(cond, label) {
  if (cond) { passed++; } else { failed++; console.error('FAIL:', label); }
}

// Parametry: horyzont N = 3 (decyzja orkiestratora, uzasadnienie w raporcie).
ok(M.NNS_ZAPOWIEDZ_HORYZONT === 3, 'horyzont zapowiedzi = 3');

// 1) Netto −40 przy saldzie 100 → po turze 60; po 1 turze 20; po 2 turach −20 → za 2 tury.
{
  const w = M.prognozaSkarbcaZapowiedz(100, 60);
  ok(w.pokaz === true, 'spadek poniżej zera w 2 turach: pokaz');
  ok(w.zaTur === 2, 'spadek poniżej zera w 2 turach: zaTur = 2');
  ok(w.brak === 20, 'spadek: brak = 20 złota');
  ok(/Za ok\. 2 tury skarbiec nie wystarczy/.test(w.komunikat), 'komunikat zawiera liczbę tur i zasób');
  ok(/Podnieś podatek albo rozwiąż jednostki/.test(w.komunikat), 'komunikat podaje dźwignie');
}

// 2) Scenariusz 16/16: netto −16 przy saldzie 40 → po turze 24; po 1 turze 8; po 2 turach −8 → za 2 tury.
{
  const w = M.prognozaSkarbcaZapowiedz(40, 24);
  ok(w.pokaz === true && w.zaTur === 2, 'Wojownik 16/16: zapowiedź za 2 tury');
}

// 3) Następna tura bez zapasu: netto −30 przy saldzie 50 → po turze 20; po 1 turze −10 → za 1 turę.
{
  const w = M.prognozaSkarbcaZapowiedz(50, 20);
  ok(w.pokaz === true && w.zaTur === 1, 'brak zapasu w kolejnej turze: zaTur = 1');
  ok(/W następnej turze/.test(w.komunikat), 'zaTur = 1: komunikat „W następnej turze”');
}

// 4) Scenariusz 8/8: netto −8 przy saldzie 100 → po turze 92; po 3 turach 68 ≥ 0 → brak zapowiedzi.
{
  const w = M.prognozaSkarbcaZapowiedz(100, 92);
  ok(w.pokaz === false && w.komunikat === '' && w.zaTur === 0, '8/8: bez zapowiedzi w oknie');
}

// 5) Dodatni bilans: netto +12 → brak zapowiedzi.
{
  const w = M.prognozaSkarbcaZapowiedz(30, 42);
  ok(w.pokaz === false, 'dodatni bilans: brak zapowiedzi');
}

// 6) Netto 0 → brak zapowiedzi.
{
  const w = M.prognozaSkarbcaZapowiedz(30, 30);
  ok(w.pokaz === false, 'netto 0: brak zapowiedzi');
}

// 7) Prognoza już ujemna po turze → zapowiedź pokazuje się ZAWSZE (także gdy bramka nie blokuje z braku dźwigni).
{
  const w = M.prognozaSkarbcaZapowiedz(10, -5);
  ok(w.pokaz === true && w.zaTur === 1 && w.brak === 5, 'prognoza ujemna po turze: pokaz, zaTur 1, brak 5');
  ok(/Na koniec tej tury skarbiec nie wystarczy/.test(w.komunikat), 'prognoza ujemna: komunikat o końcu tury');
}

// 7b) Saldo dokładnie 0 w danej turze NIE jest brakiem (ścisłe < 0): netto −10 przy 20 → po turze 10 → t1 = 0 (brak), t2 = −10 → za 2 tury.
{
  const w = M.prognozaSkarbcaZapowiedz(20, 10);
  ok(w.pokaz === true && w.zaTur === 2 && w.brak === 10, 'saldo 0 w turze 1 nie wyzwala zapowiedzi za 1 turę');
}

// 7c) Szacunek jednostek (średnio 10 zł/jednostkę przy zysku 40 z 4 jednostek): brak 20 → ok. 2; nieosiągalne → komunikat ogólny.
{
  const w = M.prognozaSkarbcaZapowiedz(100, 60, 3, { liczbaJednostek: 4, zyskRozwiazania: 40 });
  ok(/rozwiąż ok\. 2 jednostki/.test(w.komunikat), 'szacunek: brak 20 przy 10 zł/jedn. → ok. 2 jednostki');
  const w2 = M.prognozaSkarbcaZapowiedz(100, 60, 3, { liczbaJednostek: 4, zyskRozwiazania: 8 });
  ok(/rozwiąż jednostki\./.test(w2.komunikat) && !/ok\. \d+ jednostek/.test(w2.komunikat), 'szacunek nieosiągalny (> liczby jednostek): komunikat ogólny');
  ok(/rozwiąż ok\. 1 jednostkę/.test(M.prognozaSkarbcaZapowiedz(100, 60, 3, { liczbaJednostek: 2, zyskRozwiazania: 100 }).komunikat), 'odmiana: 1 jednostka');
}

// 8) Spadek poza horyzontem (4 tury) → brak zapowiedzi.
{
  // netto −10 przy saldzie 50 → po turze 40; po 1/2/3 turach 30/20/10 ≥ 0 → brak zapowiedzi w oknie.
  const w = M.prognozaSkarbcaZapowiedz(50, 40);
  ok(w.pokaz === false, 'brak zapasu dopiero po horyzoncie: brak zapowiedzi');
}

// 9) Dane niefinityczne → brak zapowiedzi (bezpieczny kierunek).
{
  ok(M.prognozaSkarbcaZapowiedz(NaN, 10).pokaz === false, 'NaN: brak zapowiedzi');
  ok(M.prognozaSkarbcaZapowiedz(10, Infinity).pokaz === false, 'Infinity: brak zapowiedzi');
}

// 10) Zapowiedź NIE zmienia werdyktu bramki: te same wejścia → ten sam wynik decideEndTurnGate.
{
  const proj = { turn: 17, skarbiecObecny: 40, skarbiecPo: 24, spichlerzObecny: 50, spichlerzPo: 50 };
  const before = JSON.stringify(M.decideEndTurnGate({ ...proj }, 16, 0, {}));
  M.prognozaSkarbcaZapowiedz(proj.skarbiecObecny, proj.skarbiecPo);
  const after = JSON.stringify(M.decideEndTurnGate({ ...proj }, 16, 0, {}));
  ok(before === after, 'werdykt bramki nie zmienia się po wywołaniu zapowiedzi');
  const gate = M.decideEndTurnGate({ ...proj }, 16, 0, {});
  ok(gate.blokada === false, 'skarbiec 24 po turze: bramka nie blokuje (zapowiedź wyprzedza blokadę)');
}

// 11) Mutacje pomiarowe (na kopii logiki): test MUSI je wykryć.
function mutant(horyzont, znak) {
  return (obecny, po) => {
    const netto = (po - obecny) * znak;
    if (!(po >= 0) || !(netto < 0)) return false;
    for (let t = 1; t <= horyzont; t++) if (po + t * netto < 0) return true;
    return false;
  };
}
{
  const bazowa = (o, p) => M.prognozaSkarbcaZapowiedz(o, p).pokaz;
  const mHoryzont0 = mutant(0, 1);
  const mZnak = mutant(3, -1);
  ok(bazowa(100, 60) === true && mHoryzont0(100, 60) === false, 'mutacja horyzont=0 różni się od bazy');
  ok(bazowa(100, 60) === true && mZnak(100, 60) !== true, 'mutacja odwrócony znak różni się od bazy');
  // Mutant „saldo <= 0”: przy saldzie dokładnie 0 (20→10, netto −10) musi wyjść inaczej niż baza.
  const mLeq = (o, p) => { const n = p - o; for (let t = 1; t <= 3; t++) if (p + t * n <= 0) return t; return 0; };
  ok(M.prognozaSkarbcaZapowiedz(20, 10).zaTur === 2 && mLeq(20, 10) === 1, 'mutacja „<= 0” wykryta na saldzie 0');
}

// 12) Okablowanie w main.ts: zapowiedź jest dokładanie do zdarzeń końca tury i liczy z horyzontu/jednostek.
{
  const main = fs.readFileSync(path.resolve(GRA_ROOT, 'src', 'main.ts'), 'utf8');
  ok(/const nnsZapowiedz = nnsEndTurnTreasuryWarningEvent\(\);\s*\n\s*if \(nnsZapowiedz\) events\.push\(nnsZapowiedz\);/.test(main), 'main: zapowiedź dokładana do events');
  ok(/prognozaSkarbcaZapowiedz\(skLive,[^;]*NNS_ZAPOWIEDZ_HORYZONT,\s*\{\s*liczbaJednostek:\s*_nnsZapowiedzJednostki,\s*zyskRozwiazania:\s*_nnsZyskSkarbiec/.test(main), 'main: liczba jednostek i zysk rozwiązania przekazane');
  ok(/if \(nnsGateForPlayer\(\)\.blokada\) return null;/.test(main), 'main: zapowiedź znika przy aktywnej blokadzie');
}

console.log(`end-turn-treasury-warning-test: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
