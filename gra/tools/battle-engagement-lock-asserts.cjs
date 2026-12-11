'use strict';
/**
 * Asercje dla sondy battle-engagement-lock-entry (R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1).
 * Zrodlo regul: dyspozycje/autobot/runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md (Z1-Z5, D1-D4) + Q99 (zblokowana jednostka
 * gracza nie przyjmuje rozkazu ataku na innego wroga) + Q100 (bije PIERWSZEGO wiazacego, potem najstarszego z pozostalych).
 * Kazda funkcja zwraca liste porazek (pusta = OK). Uzywane przez battle-engagement-lock-test.cjs i ...-mutation-test.cjs.
 */
const SCENARIOS = [
  'lock-to-death', 'lock-one-strike-no-latch', 'after-strike-stand-vs-roman', 'third-joins-first-engager', 'manual-order-refused',
  'ranged-d1-d2', 'ranged-ammo-exhausted-and-latch', 'latch-ranged-only-engaged', 'mounted-ranged-locked', 'rout-mid-march-to-flee',
  'engage-prune-reset', 'manual-group-order-mixed',
];
const BATTLES = [
  // skladniki: strzelcy z pociskami, piechota, wyjatek rzymski (Triari po NAZWIE); AUTO (rownolegla fala), ziarna rozne
  'mode=battle&seed=1&atk=Wojownik tyrreński:5,Triari:3,Łucznik:4&def=Wojownik tyrreński:5,Triari:3,Łucznik:4&max=240000',
  'mode=battle&seed=2&atk=Wojownik tyrreński:6,Konnica łucznicza asyryjska:3&def=Wojownik tyrreński:6,Łucznik:4&max=240000',
  'mode=battle&seed=3&atk=Wojownik tyrreński:4,Procarz:4,Rydwan egipski:2&def=Wojownik tyrreński:4,Triari:4,Łucznik:2&max=240000',
];
const sc = name => 'sc=' + name;
const only = (arr, id, t) => arr.filter(e => e.id === id && (!t || e.t === t));

function checkLockToDeath(r, f) {
  const { ev, rounds, aId, dId } = r;
  if (ev.some(e => e.t === 'move')) f.push('lock-to-death: jednostka zwarta ruszyla sie (move) w trakcie zwarcia');
  for (const rd of rounds) {
    if (rd.a.q !== 30 || rd.a.r !== 75 || (!rd.d.dead && (rd.d.q !== 31 || rd.d.r !== 75))) f.push('lock-to-death: zmiana pola w trakcie zwarcia ' + JSON.stringify([rd.a.q, rd.a.r, rd.d.q, rd.d.r]));
  }
  if (!r.dDead) f.push('lock-to-death: zwarcie nie skonczylo sie smiercia slabszego');
  const first = rounds[0];
  if (!first || !first.a.eng.includes(dId) || !first.d.eng.includes(aId)) f.push('lock-to-death: po pierwszym ciosie zwarcie nie jest WZAJEMNE ' + JSON.stringify(first && [first.a.eng, first.d.eng]));
  const byRound = {};
  for (const e of ev.filter(e => e.t === 'melee')) byRound[e.round + '|' + e.id] = (byRound[e.round + '|' + e.id] || 0) + 1;
  if (Object.values(byRound).some(n => n > 1)) f.push('lock-to-death: wiecej niz jeden cios na ture');
  const dStrikes = only(ev, dId, 'melee').length, aStrikes = only(ev, aId, 'melee').length;
  if (dStrikes < 2 || aStrikes < 2) f.push(`lock-to-death: zwarte jednostki nie walcza (ciosy a=${aStrikes}, d=${dStrikes})`);
  if (only(ev, dId, 'melee').some(e => e.to !== aId)) f.push('lock-to-death: obronca bije kogos innego niz wiazacy');
}

function checkOneStrikeNoLatch(r, f) {
  if (r.latched) f.push('lock-one-strike: zatrzask zwarcia nie mial byc wlaczony w tym scenariuszu (test mierzy straznik zwarcia)');
  const per = {};
  for (const e of r.ev.filter(e => e.t === 'melee')) per[e.round + '|' + e.id] = (per[e.round + '|' + e.id] || 0) + 1;
  if (Object.values(per).some(n => n > 1)) f.push('lock-one-strike: podwojna aktywacja zwartej jednostki dala 2 ciosy w turze ' + JSON.stringify(per));
  if (Object.keys(per).length < 4) f.push('lock-one-strike: brak ciosow zwartych jednostek (pokrycie) ' + JSON.stringify(per));
}

function checkAfterStrike(r, f) {
  for (const nm of ['FxMelee', 'Wojownik tyrreński']) {
    const x = r[nm];
    if (!x || x.strikeIdx < 0) { f.push(`po-ciosie ${nm}: brak ciosu`); continue; }
    if (x.movesAfter !== 0) f.push(`po-ciosie ${nm}: jednostka spoza wyjatku ruszyla sie po ciosie WRECZ (${x.movesAfter} krokow)`);
    if (x.aEng.length !== 1) f.push(`po-ciosie ${nm}: brak zblokowania atakujacego ${JSON.stringify(x.aEng)}`);
    if (x.dEng.length !== 1) f.push(`po-ciosie ${nm}: brak zblokowania broniacego ${JSON.stringify(x.dEng)}`);
  }
  for (const nm of ['Hastati', 'Evocati', 'Triari']) {
    const x = r[nm];
    if (!x || x.strikeIdx < 0) { f.push(`wyjatek rzymski ${nm}: brak ciosu`); continue; }
    if (x.movesAfter < 1) f.push(`wyjatek rzymski ${nm}: nie odskoczyl po ciosie (movesAfter=${x.movesAfter})`);
    if (x.aEng.length !== 0) f.push(`wyjatek rzymski ${nm}: zostal zblokowany ${JSON.stringify(x.aEng)}`);
    if (x.dEng.length !== 1) f.push(`wyjatek rzymski ${nm}: trafiony przeciwnik nie jest zwiazany ${JSON.stringify(x.dEng)}`);
  }
}

function checkThirdJoins(r, f) {
  const [e1, e2, e3] = r.ids;
  if (JSON.stringify(r.engAfterJoin[0]) !== JSON.stringify([e1, e2, e3])) f.push('trzeci-dolacza: obronca nie jest zwiazany ze wszystkimi trzema w kolejnosci ataku ' + JSON.stringify(r.engAfterJoin));
  const seq = r.ev.filter(e => e.t === 'melee' && e.id === r.aId).map(e => e.to);
  if (seq.length < 3) { f.push('trzeci-dolacza (Q100): za malo ciosow zwartej jednostki ' + JSON.stringify(seq)); return; }
  if (seq[0] !== e1) f.push('Q100: pierwszy cios nie idzie w PIERWSZEGO wiazacego ' + seq[0]);
  if (seq.includes(e3)) f.push('Q100: zwarta jednostka uderzyla trzeciego wiazacego (nie najstarszego z pozostalych)');
  const firstE2 = seq.indexOf(e2);
  if (firstE2 < 0) f.push('Q100: po smierci pierwszego nie przeszla na najstarszego z pozostalych');
  else if (seq.slice(0, firstE2).some(t => t !== e1) || seq.slice(firstE2).some(t => t !== e2)) f.push('Q100: zmiana celu przed smiercia pierwszego wiazacego ' + JSON.stringify(seq));
  if (!r.e1Dead) f.push('Q100: pierwszy wiazacy nie zginal (pokrycie)');
}

function checkManualOrder(r, f) {
  if (r.engBefore.join() !== r.e1Id) f.push('Q99: gracz nie jest zwiazany z wiazacym ' + JSON.stringify(r.engBefore));
  if (r.orderAfterOther !== 'none') f.push('Q99: zblokowana jednostka gracza przyjela rozkaz ataku na INNEGO wroga (' + r.orderAfterOther + ')');
  if (r.orderAfterEngager !== r.e1Id) f.push('Q99: rozkaz ataku na wiazacego powinien byc przyjety, a jest ' + r.orderAfterEngager);
  for (const [label, evs] of [['atak-na-innego', r.afterAtk], ['ruch', r.afterMove]]) {
    if (evs.some(e => e.t === 'move')) f.push(`Q99/Z5: zblokowana jednostka gracza przesunela sie wg rozkazu (${label})`);
    if (!evs.some(e => e.t === 'melee' && e.to === r.e1Id)) f.push(`Q99: zblokowana jednostka gracza nie bije wiazacego (${label})`);
    if (evs.some(e => e.t === 'melee' && e.to === r.e2Id)) f.push(`Q99: zblokowana jednostka gracza uderzyla innego wroga (${label})`);
  }
  if (r.pPos[0] !== 30 || r.pPos[1] !== 75) f.push('Z5: pozycja gracza zmieniona ' + r.pPos);
}

function checkRanged(r, f) {
  for (const k of ['nokite', 'kite']) {
    const x = r[k];
    if (!x) { f.push('D1: brak wariantu ' + k); continue; }
    const shots = x.afterShoot.ev.filter(e => e.t === 'ranged' && e.id === x.aId);
    if (shots.length < 1 || shots[0].to !== x.dId) f.push(`D1 (${k}): strzelec nie strzelil do przylegajacego wroga`);
    if (x.afterShoot.ammo !== x.ammo0 - 1) f.push(`D1 (${k}): strzal do przylegajacego nie zuzyl pocisku (${x.ammo0} -> ${x.afterShoot.ammo})`);
    if (x.afterShoot.eng.length || x.afterShoot.dEng.length) f.push(`Z2/D1 (${k}): strzal zblokowal strzelca ${JSON.stringify(x.afterShoot.eng)}`);
    if (x.engAfterMelee.join() !== x.dId) f.push(`D2 (${k}): atak wrecz na strzelca nie zblokowal ${JSON.stringify(x.engAfterMelee)}`);
    if (x.evAfter.some(e => e.id === x.aId && e.t === 'ranged')) f.push(`D2 (${k}): zblokowany strzelec strzela`);
    if (x.evAfter.some(e => e.id === x.aId && e.t === 'move')) f.push(`D2/D3 (${k}): zblokowany strzelec rusza sie (kite/odskok)`);
    if (only(x.evAfter, x.aId, 'melee').length < 2) f.push(`D2 (${k}): zblokowany strzelec nie bije wrecz`);
    if (x.ammoEnd !== x.ammoMark) f.push(`D2 (${k}): walka wrecz zuzyla pociski (${x.ammoMark} -> ${x.ammoEnd})`);
  }
}

function checkAmmo(r, f) {
  if (r.latchWithAmmoAdjacent) f.push('zatrzask: strzelcy z pociskami, nikt nie zwarty -- zatrzask nie powinien sie zapalic');
  if (!r.latchAfterDry) f.push('zatrzask (d): sklad tylko z jednostek z zasiegiem po wyczerpaniu pociskow NIE zapala zatrzasku');
  if (r.ev.some(e => e.t !== 'melee')) f.push('wyczerpane pociski: jednostka rusza sie/strzela zamiast bic wrecz ' + JSON.stringify(r.ev.filter(e => e.t !== 'melee').slice(0, 3)));
  if (r.ev.filter(e => e.t === 'melee').length < 4) f.push('wyczerpane pociski: brak walki wrecz');
  if (r.ammoA !== 0 || r.ammoD !== 0) f.push('wyczerpane pociski: licznik pociskow zmieniony');
}

function checkLatchEngaged(r, f) {
  if (r.before) f.push('zatrzask: zapalony zanim ktokolwiek uderzyl wrecz');
  if (!r.after) f.push('zatrzask (d): zwarcie strzelca (po ataku wrecz) nie zapala zatrzasku w skladzie z samymi jednostkami z zasiegiem');
  if (r.dEng.length !== 1 || r.aEng.length !== 1) f.push('zatrzask: brak wzajemnego zblokowania ' + JSON.stringify([r.aEng, r.dEng]));
}

function checkMounted(r, f) {
  for (const nm of ['FxCavArcher', 'FxChariotArcher']) {
    const x = r[nm];
    if (!x || !x.mounted || !x.ranged) { f.push(`${nm}: fixture nie jest konna jednostka z zasiegiem`); continue; }
    // B2c (R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1, decyzja wlasciciela 2026-12-10): rydwan jest w wyjatku
    // "uderz i odskocz" -- po ataku wrecz NIE jest zblokowany (brak wiazania przez wroga), wiec ruch/strzal nie sa zakazane.
    if (nm === 'FxChariotArcher') {
      if (x.engBefore.length !== 0) f.push(`${nm}: rydwan zwiazany po ataku wrecz (wyjatek B2c)`);
      // Pozytywny dowod wolnosci (zamiennik usunietych asercji "nie strzela/nie rusza"): rydwan po ciosie
      // wykonuje w 2 turach ruch albo strzal, a walka wrecz nie zuzywa pociskow.
      if (!x.ev.some(e => e.id === x.aId && (e.t === 'ranged' || e.t === 'move'))) f.push(`${nm}: rydwan po ataku wrecz nie wykonal ruchu ani strzalu (wyjatek B2c)`);
      if (x.ammoEnd > x.ammo0) f.push(`${nm}: amunicja wzrosla`);
      continue;
    }
    if (x.engBefore.join() !== x.dId) f.push(`${nm}: atak wrecz nie zblokowal`);
    if (x.ev.some(e => e.id === x.aId && e.t === 'ranged')) f.push(`${nm}: zblokowana strzela`);
    if (x.ev.some(e => e.id === x.aId && e.t === 'move')) f.push(`${nm}: zblokowana rusza sie (kite/manewr/odskok)`);
    if (only(x.ev, x.aId, 'melee').length < 2) f.push(`${nm}: zblokowana nie bije wrecz`);
    if (x.ammoEnd !== x.ammo0) f.push(`${nm}: walka wrecz zuzyla pociski`);
  }
}

function checkRout(r, f) {
  if (!r.routed) f.push('rout: scenariusz nie zlamal jednostki (pokrycie)');
  if (r.abort !== 'routed') f.push('rout: postStrikeAbort != routed (' + r.abort + ')');
  if (!r.flee.includes(r.aId)) f.push('rout: zalamana w marszu po ciosie jednostka NIE zostala oddana do _fleeStep');
  if (r.hops !== 1) f.push('rout: marsz po kacie trwal po zlamaniu (hops=' + r.hops + ')');
  // ROUTBUDGET (zarzut 2b Evaluatora): zapas ucieczki po zlamaniu w marszu = mnoznik ucieczki minus to, co juz przeszla (jak _manualOrderAfterStep).
  const fi = (r.fleeIn || [])[0], ra = r.routAt;
  if (!fi || !ra) { f.push('rout: brak pomiaru wejscia do ucieczki (pokrycie budzetu)'); return; }
  const cap = Math.max(0, fi.fmp - (ra.mp - ra.ml));
  if (fi.ml > cap) f.push(`ROUTBUDGET: zapas ucieczki po zlamaniu w marszu ${fi.ml} > ${cap} (mnoznik ucieczki ${fi.fmp} minus przebyte ${ra.mp - ra.ml})`);
}

function checkBattle(r, label, f) {
  if (!r.finished) f.push(`${label}: bitwa nie skonczyla sie w limicie czasu`);
  if (r.violations > 0) f.push(`${label}: naruszenia niezmiennikow (${r.violations}): ${r.V.slice(0, 4).join('; ')}`);
  if (r.stat.lockedStrikes < 1) f.push(`${label}: brak ciosow zblokowanych jednostek (pokrycie)`);
  if (r.stat.latchRound < 0) f.push(`${label}: zatrzask zwarcia nigdy sie nie zapalil`);
}

/** PRUNE / ENGAGED_RESET: wiazanie zrywa sie, gdy wiazacy stoi poza zasiegiem 1 (zyjacy wiazacy w zasiegu zostaje; gdy nikt nie przylega -- pusta lista). */
function checkPruneReset(r, f) {
  const p = r.prune, z = r.reset;
  const sorted = a => [...a].sort().join();
  if (!p || !z) { f.push('engage-prune-reset: brak wyniku'); return; }
  if (sorted(p.before) !== sorted([p.e1Id, p.e2Id])) f.push('PRUNE: przed aktywacja wiazanie nie obejmuje obu wiazacych ' + JSON.stringify(p.before));
  if (JSON.stringify(p.after) !== JSON.stringify([p.e2Id])) f.push('PRUNE: wiazacy poza zasiegiem 1 zostal w engagedWith (oczekiwano tylko zyjacego w zasiegu) ' + JSON.stringify(p.after));
  if (!z.before.includes(z.e1Id)) f.push('ENGAGED_RESET: przed aktywacja brak wiazania ' + JSON.stringify(z.before));
  if (z.after.length !== 0) f.push('ENGAGED_RESET: gdy nikt nie przylega, lista wiazan nie jest pusta ' + JSON.stringify(z.after));
}

/** Q99 (grupa): zablokowana odrzuca rozkaz, wolna przyjmuje; komunikat mowi o zablokowanej. */
function checkGroupMixed(r, f) {
  if (r.pOrder !== 'none') f.push('Q99 grupa: zablokowana jednostka przyjela rozkaz (' + r.pOrder + ')');
  if (r.qOrder !== 'attack' || r.qTarget !== r.e2Id) f.push('Q99 grupa: wolna jednostka nie przyjela rozkazu ataku na cel ' + JSON.stringify([r.qOrder, r.qTarget]));
  const last = r.msgs[r.msgs.length - 1] || '';
  if (!/zablokowan/i.test(last)) f.push('Q99 grupa: komunikat nie mowi o zablokowanej jednostce: ' + JSON.stringify(r.msgs));
}

const CHECKS = {
  'engage-prune-reset': checkPruneReset, 'manual-group-order-mixed': checkGroupMixed,
  'lock-to-death': checkLockToDeath, 'lock-one-strike-no-latch': checkOneStrikeNoLatch, 'after-strike-stand-vs-roman': checkAfterStrike,
  'third-joins-first-engager': checkThirdJoins, 'manual-order-refused': checkManualOrder, 'ranged-d1-d2': checkRanged,
  'ranged-ammo-exhausted-and-latch': checkAmmo, 'latch-ranged-only-engaged': checkLatchEngaged, 'mounted-ranged-locked': checkMounted,
  'rout-mid-march-to-flee': checkRout,
};

/** results: mapa zapytanie -> wynik sondy. only: lista nazw scenariuszy (domyslnie wszystkie, bez bitew). */
function checkResults(results, { scenarios = SCENARIOS, battles = [] } = {}) {
  const fails = [];
  for (const name of scenarios) {
    const res = results[sc(name)];
    if (!res) { fails.push(name + ': brak wyniku'); continue; }
    if (res.error) { fails.push(name + ': blad sondy ' + String(res.error).split('\n')[0]); continue; }
    if (res.pageErrors && res.pageErrors.length) { fails.push(name + ': bledy strony ' + res.pageErrors.join('; ')); continue; }
    const f = []; try { CHECKS[name](res.result, f); } catch (e) { f.push('wyjatek asercji: ' + e.message); }
    fails.push(...f);
  }
  for (const q of battles) {
    const res = results[q]; const f = [];
    if (!res || res.error || (res.pageErrors && res.pageErrors.length)) f.push(q + ': blad ' + (res && (res.error || res.pageErrors.join(';'))));
    else checkBattle(res.result, q.slice(0, 40), f);
    fails.push(...f);
  }
  return fails;
}

module.exports = { SCENARIOS, BATTLES, sc, checkResults };
