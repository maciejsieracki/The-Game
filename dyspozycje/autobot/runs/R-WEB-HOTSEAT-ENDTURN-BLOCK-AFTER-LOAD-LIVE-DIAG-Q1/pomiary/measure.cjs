'use strict';
// R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1 — pomiar na zywo (headless Chromium), gra/ BEZ zmian.
// Bazowano na measure.cjs z R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 (przeszedl kreator hot-seat 2 ludzi).
// Zmienne srodowiskowe: HS_SERIES = A (zapis na granicy rundy: poczatek tury 3, aktywny fotel 1)
//                                  B (zapis w polowie rundy: fotel 1 zakonczyl ture 3, aktywny fotel 2)
//                                  C (kontrola: bez zapisu i wczytania)
//                       HS_RUN = numer przebiegu; HS_GRA = katalog gra/ tego worktree;
//                       HS_BUILD = index.html z vite build poza repo; HS_OUT = katalog wyjsciowy poza repo.
const path = require('path');
const fs = require('fs');
const { createRequire } = require('module');
const SERIES = process.env.HS_SERIES || 'C';
const RUN = process.env.HS_RUN || '1';
const GRA = process.env.HS_GRA;
const BUILD = process.env.HS_BUILD || '/tmp/hsdiag-dist/index.html';
const OUT = process.env.HS_OUT || `/tmp/hsdiag/${SERIES}${RUN}`;
const req = createRequire(path.join(GRA, 'package.json'));
const { chromium } = req('playwright');
const { resolveChromePath } = require(path.join(GRA, 'tools', '_chrome-path.cjs'));
const { closeCivWelcome } = require(path.join(GRA, 'tools', '_live-ready.cjs'));
fs.mkdirSync(OUT, { recursive: true });
const URL_ = 'file://' + BUILD + '?civTest=1&civSeed=4242';
const T_MAX = 6;
const SLOT = 'hsdiag-' + SERIES + RUN;
const steps = [];
const consoleErr = [];
const pageErr = [];
const endWarns = []; // wszystkie ostrzezenia [EndTurn] z numerem kroku
let stepNo = 0;
const rec = (krok, status, dane) => { steps.push({ krok, status, dane }); console.log(JSON.stringify({ krok, status, dane })); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function pollUntil(page, fn, arg, timeoutMs) {
  const dl = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < dl) {
    last = await page.evaluate(fn, arg).catch((e) => ({ err: String(e) }));
    if (last && last.ready) return last;
    await wait(500);
  }
  return { ready: false, last };
}

async function hsState(page) {
  return page.evaluate(() => {
    const h = window.__hotSeatTestDebug;
    const t = window.__cityStateStartUnitsTestDebug;
    const st = t ? t.dumpState() : null;
    const seats = h ? h.snapshotHumanSeatsForTest() : null;
    const active = seats ? seats.activeHumanOwnerId : null;
    const overlay = document.querySelector('.hot-seat-handoff-overlay');
    const endBtn = document.querySelector('.civ-bottom-bar .end-turn');
    let nns = null;
    try { nns = window.__nnsMeasureDebug ? window.__nnsMeasureDebug.gateInfo() : null; } catch (e) { nns = 'ERR ' + e; }
    const myCities = st ? st.cities.filter((c) => c.ownerId === active).length : null;
    const myUnits = st ? st.units.filter((u) => u.ownerId === active).length : null;
    return {
      turn: st ? st.turn : null,
      humanOwnerIds: seats ? seats.humanOwnerIds : null,
      active,
      capitalHex: seats ? seats.startHexByOwner : null,
      civIdByOwner: seats ? seats.civIdByOwner : null,
      myCities,
      myUnits,
      handoffOpen: !!overlay,
      handoffText: overlay ? overlay.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : null,
      endTurnEnabled: !!endBtn && endBtn.getAttribute('aria-disabled') !== 'true',
      endTurnLabel: endBtn ? endBtn.textContent.replace(/\s+/g, ' ').trim() : null,
      nns,
    };
  });
}

async function domSnapshot(page) {
  return page.evaluate(() => {
    const sel = '[class*="overlay"],[class*="modal"],[class*="dialog"],[class*="prebattle"],[class*="pre-battle"],[class*="audience"],[class*="notice"],[class*="merge"],[class*="tech"],[class*="toast"],[class*="hint"],[role="dialog"],[id*="modal"],[id*="overlay"]';
    const open = Array.from(document.querySelectorAll(sel)).filter((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
    }).slice(0, 25).map((el) => {
      const cls = typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '';
      return { cls: cls.slice(0, 120), id: el.id || null, text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) };
    });
    const bar = document.querySelector('.civ-bottom-bar');
    return { open, bottomBarText: bar ? bar.textContent.replace(/\s+/g, ' ').trim().slice(0, 200) : null };
  });
}

async function wizard(page) {
  await page.locator('.civ-menu button', { hasText: 'Rozpocznij gr' }).first().click();
  await page.waitForSelector('.civ-newgame', { timeout: 60000 });
  await wait(150);
  await page.locator('.civ-newgame .cta-hero').click(); await wait(150);
  await page.locator('.civ-newgame .nb.next').click(); await wait(150);
  const p1 = await page.evaluate(() => {
    const c = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card')).find((x) => (x.querySelector('.cn')?.textContent || '').trim() === 'Grecy');
    if (!c) return false; c.click(); return true;
  });
  await wait(150);
  await page.locator('.civ-newgame .nb.next').click(); await wait(150);
  await page.waitForSelector('.civ-newgame .seat2-toggle-row', { timeout: 30000 });
  await page.locator('.civ-newgame .seat2-toggle-btn').click(); await wait(120);
  await page.locator('.civ-newgame .nb.next').click(); await wait(200);
  await page.waitForSelector('.civ-newgame .seat2-dist-row', { timeout: 30000 }); await wait(150);
  const p2 = await page.evaluate(() => {
    const c = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card:not(.disabled)')).find((x) => (x.querySelector('.cn')?.textContent || '').trim() === 'Rzymianie');
    if (!c) return false; c.click(); return true;
  });
  await wait(120);
  await page.locator('.civ-newgame .seat2-dist-opt', { hasText: 'Blisko' }).click(); await wait(120);
  await page.locator('.civ-newgame .nb.next').click(); await wait(200);
  await wait(300);
  const hasStart = await page.evaluate(() => !!document.querySelector('.civ-newgame .start'));
  if (hasStart) await page.locator('.civ-newgame .start').click();
  else await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => /Rozpocz/.test(x.textContent || '')); if (b) b.click(); });
  return { p1, p2 };
}

async function saveLoad(page, s, label) {
  const okSave = await page.evaluate((slot) => window.__truceTestDebug.saveForTest(slot), SLOT).catch((e) => 'ERR ' + e);
  rec(`${label} ZAPIS (seria ${SERIES}, tura ${s.turn}, aktywny ${s.active})`, okSave === true ? 'OK' : 'BLAD', { okSave, przed: { turn: s.turn, active: s.active, humanOwnerIds: s.humanOwnerIds, myCities: s.myCities, myUnits: s.myUnits } });
  await page.evaluate((slot) => window.__truceTestDebug.loadForTest(slot), SLOT).catch((e) => rec(`${label} WCZYTANIE wyjatek`, 'BLAD', String(e).slice(0, 300)));
  await wait(1500);
  await pollUntil(page, () => ({ ready: !!window.__hotSeatTestDebug && !document.querySelector('.hot-seat-handoff-overlay') }), null, 120000);
  await closeCivWelcome(page).catch(() => {});
  const l = await hsState(page);
  const same = l.turn === s.turn && l.active === s.active && JSON.stringify(l.humanOwnerIds) === JSON.stringify(s.humanOwnerIds);
  const dom = await domSnapshot(page);
  await page.screenshot({ path: path.join(OUT, `po-wczytaniu-${label}.png`) }).catch(() => {});
  rec(`${label} WCZYTANIE: tura, aktywny fotel, lista foteli`, same ? 'OK' : 'BLAD', { po: { turn: l.turn, active: l.active, humanOwnerIds: l.humanOwnerIds, myCities: l.myCities, myUnits: l.myUnits, endTurnEnabled: l.endTurnEnabled, handoffOpen: l.handoffOpen, nns: l.nns }, przed: { turn: s.turn, active: s.active }, dom });
  return l;
}

(async () => {
  const exe = resolveChromePath();
  const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200));
    if (/\[EndTurn\]/.test(m.text())) endWarns.push({ krok: stepNo, typ: m.type(), tekst: m.text().slice(0, 240) });
  });
  page.on('pageerror', (e) => pageErr.push(String(e).slice(0, 200)));
  let saved = false;
  let blockStreak = 0;
  let decyzjaProby = 0;
  try {
    await page.goto(URL_, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__hotSeatTestDebug && !!window.__cityStateStartUnitsTestDebug, undefined, { timeout: 120000 });
    await page.waitForSelector('.civ-menu', { timeout: 120000 });
    await wait(200);
    const w = await wizard(page);
    rec('K1 kreator: fotel 1 Grecy, hot-seat, fotel 2 Rzymianie, Blisko', w.p1 && w.p2 ? 'OK' : 'BLAD', w);
    const gen = await pollUntil(page, () => {
      const overlayVisible = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: !overlayVisible && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
    }, null, 900000);
    rec('K2 swiat wygenerowany', gen.ready ? 'OK' : 'BLAD', { ready: gen.ready });
    await closeCivWelcome(page).catch(() => {});
    const s0 = await hsState(page);
    rec('K3 stan po starcie (pozycje startu do logu)', 'OK', { turn: s0.turn, humanOwnerIds: s0.humanOwnerIds, active: s0.active, civIdByOwner: s0.civIdByOwner, startHex: s0.capitalHex });
    await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    await wait(300);
    const seat2 = s0.humanOwnerIds.find((x) => x !== 0);
    await page.evaluate((oid) => window.__hotSeatTestDebug.switchActiveHuman(oid), seat2);
    await wait(150);
    const f2 = await page.evaluate(() => window.__hotSeatTestDebug.foundPlayerCityForActiveSeat());
    await wait(300);
    await page.evaluate(() => window.__hotSeatTestDebug.switchActiveHuman(0));
    await wait(200);
    await closeCivWelcome(page).catch(() => {});
    const s1 = await hsState(page);
    rec('K4 stolice obu foteli', f2 && s1.active === 0 ? 'OK' : 'BLAD', { active: s1.active, turn: s1.turn });

    // Petla tur: sterowana stanem gry (nie liczba krokow). Koniec: tura > T_MAX.
    for (let guard = 0; guard < 60; guard += 1) {
      stepNo += 1;
      const s = await hsState(page);
      if (s.turn === null || s.turn > T_MAX) { rec('KONIEC petli: tura > ' + T_MAX, 'OK', { turn: s.turn }); break; }
      await closeCivWelcome(page).catch(() => {});
      // Karta odkrycia technologii (Q62=A: okno zamyka gracz) — zamknij przyciskiem „Zamknij”, zanim kliknie sie „Zakończ turę”.
      const techPrzed = await page.evaluate(() => {
        const c = document.querySelector('.wood-tech-pilot [data-close]');
        if (!c) return null;
        c.click(); return 'Zamknij';
      }).catch(() => null);
      if (techPrzed) {
        await wait(700);
        rec(`KARTA-ODKRYCIA przed klikiem w tura ${s.turn} fotel ${s.active}: zamknieta przyciskiem „Zamknij”`, 'OK', { przyciskiem: techPrzed, turn: s.turn, active: s.active });
      }
      if (SERIES !== 'C' && !saved && s.turn === 3) {
        const granica = SERIES === 'A' && s.active === s.humanOwnerIds[0];
        const polowa = SERIES === 'B' && s.active === s.humanOwnerIds[1];
        if (granica || polowa) {
          saved = true;
          await saveLoad(page, s, `Z-${SERIES}`);
          continue;
        }
      }
      const tag = `s${String(stepNo).padStart(2, '0')}-T${s.turn}-fotel${s.active}`;
      // Czekaj do 60 s, az przycisk stanie sie aktywny (gra domyka ture asynchronicznie po zmianie fotela).
      const tCzekam = Date.now();
      await pollUntil(page, () => {
        const b = document.querySelector('.civ-bottom-bar .end-turn');
        return { ready: !!b && b.getAttribute('aria-disabled') !== 'true' && !document.querySelector('.hot-seat-handoff-overlay') };
      }, null, 60000);
      const czekanieMs = Date.now() - tCzekam;
      await page.screenshot({ path: path.join(OUT, `${tag}-przed.png`) }).catch(() => {});
      const dom0 = await domSnapshot(page);
      const preState = await hsState(page);
      const warnsBefore = endWarns.length;
      const clicked = await page.evaluate(() => {
        const b = document.querySelector('.civ-bottom-bar .end-turn');
        if (!b) return 'brak-przycisku';
        if (b.getAttribute('aria-disabled') === 'true') return 'zablokowany';
        b.click(); return 'klik';
      });
      await wait(800);
      const ov = await page.evaluate(() => {
        const o = document.querySelector('.hot-seat-handoff-overlay');
        return o ? o.textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : null;
      });
      if (ov) {
        await page.locator('.hot-seat-handoff-overlay .hsh-btn').click().catch(() => {});
        await wait(400);
      }
      // Czekaj, az stan gry faktycznie sie zmieni (tura lub aktywny fotel) i przycisk znow bedzie aktywny.
      const after = await pollUntil(page, (arg) => {
        const st = window.__cityStateStartUnitsTestDebug.dumpState();
        const seats = window.__hotSeatTestDebug.snapshotHumanSeatsForTest();
        const b = document.querySelector('.civ-bottom-bar .end-turn');
        const zmiana = st.turn !== arg.t0 || seats.activeHumanOwnerId !== arg.a0;
        return { ready: zmiana && !document.querySelector('.hot-seat-handoff-overlay') && !!b && b.getAttribute('aria-disabled') !== 'true', turn: st.turn, active: seats.activeHumanOwnerId };
      }, { t0: s.turn, a0: s.active }, 180000);
      const a = await hsState(page);
      const changed = a.active !== s.active || a.turn !== s.turn;
      if (changed) {
        blockStreak = 0;
        const warnsHere = endWarns.slice(warnsBefore).map((w) => w.tekst);
        rec(`przejscie ${tag}`, clicked === 'klik' ? 'OK' : 'BLAD', { klik: clicked, czekanieNaWlaczenieMs: czekanieMs, handoff: ov, przed: { turn: s.turn, active: s.active, endTurnEnabled: preState.endTurnEnabled, endTurnLabel: preState.endTurnLabel }, po: { turn: a.turn, active: a.active, myCities: a.myCities, myUnits: a.myUnits, endTurnLabel: a.endTurnLabel }, ostrzezeniaEndTurn: warnsHere, pollReady: after.ready });
        continue;
      }
      // Blokada: prawdziwy klik myszą, zeby zobaczyc komunikat gry i jej uzasadnienie w logu [EndTurn].
      await page.locator('.civ-bottom-bar .end-turn').click({ force: true, timeout: 3000 }).catch(() => {});
      await wait(600);
      const hint = await domSnapshot(page);
      const warnsHere = endWarns.slice(warnsBefore).map((w) => w.tekst);
      const rodzaj = (() => {
        if (warnsHere.some((w) => /karta odkrycia/.test(w))) return 'KARTA-ODKRYCIA';
        if (/wymaga decyzji|Blokuj/.test(hint.bottomBarText || "")) return "KARTA-DECYZJI";
        if (warnsHere.some((w) => /audiencja/.test(w))) return 'AUDIENCJA';
        if (warnsHere.some((w) => /oferta handlowa/.test(w))) return 'OFERTA-HANDLOWA';
        if (warnsHere.some((w) => /NNS|skarbca/.test(w))) return 'NNS-PROGNOZA';
        if (warnsHere.some((w) => /endTurnInProgress/.test(w))) return 'ENDTURN-W-TOKU';
        if (warnsHere.some((w) => /preBattle|bitw/.test(w))) return 'BITWA';
        if (warnsHere.some((w) => /pokój|pokoj/.test(w))) return 'POKOJ-WYMUSZONY';
        if (warnsHere.some((w) => /łączenia|armii/.test(w))) return 'PANEL-ARMII';
        return warnsHere.length ? 'INNE' : 'BRAK-LOGU';
      })();
      await page.screenshot({ path: path.join(OUT, `${tag}-BLOKADA-${rodzaj}.png`) }).catch(() => {});
      const info = { rodzaj, klik: clicked, czekanieNaWlaczenieMs: czekanieMs, przed: { turn: s.turn, active: s.active, endTurnEnabled: preState.endTurnEnabled, endTurnLabel: preState.endTurnLabel, nns: preState.nns, endTurnBlockersOdczyt: 'brak symbolu endTurnBlockers w kodzie; zamiast tego log [EndTurn] blocked (canPlayerInitiateEndTurn, main.ts ~44118)' }, ostrzezeniaEndTurn: warnsHere, komunikatGry: hint.bottomBarText, dom: dom0.open, domPoKliku: hint.open };
      if (rodzaj === 'KARTA-ODKRYCIA') {
        // Zamkniecie karty odkrycia przyciskiem gracza („Zamknij”): zgodne z Q62=A.
        const zamknieto = await page.evaluate(() => {
          const btn = document.querySelector('.wood-tech-pilot [data-close]') || Array.from(document.querySelectorAll('.wood-tech-pilot button')).find((x) => /Zamknij/.test(x.textContent || ''));
          if (!btn) return false; btn.click(); return true;
        });
        await wait(800);
        const posle = await hsState(page);
        rec(`BLOKADA ${tag}: karta odkrycia (zamknieto przyciskiem: ${zamknieto})`, zamknieto ? 'BLOKADA-KARTA' : 'BLOKADA', { ...info, poZamknieciu: { endTurnEnabled: posle.endTurnEnabled, turn: posle.turn, active: posle.active } });
        if (zamknieto) continue;
        const jeszczeOtwarta = await page.evaluate(() => !!document.querySelector('.wood-tech-pilot')).catch(() => true);
        if (!jeszczeOtwarta) { rec(`KARTA-ODKRYCIA ${tag}: karta zniknela po kliku (klik w tlo / przycisk)`, 'OK', {}); continue; }
        break;
      }
      if (rodzaj === 'NNS-PROGNOZA' || rodzaj === 'OFERTA-HANDLOWA' || rodzaj === 'AUDIENCJA' || rodzaj === 'BITWA' || rodzaj === 'POKOJ-WYMUSZONY' || rodzaj === 'PANEL-ARMII') {
        rec(`BLOKADA ${tag}: ${rodzaj} (nie rozwiazywana automatycznie)`, 'BLOKADA', info);
        break;
      }
      if (rodzaj === 'ENDTURN-W-TOKU' || rodzaj === 'BRAK-LOGU') {
        // Przejsciowe: gra jeszcze domyka ture. Dopiero po 3 probach z rzedu to blokada.
        blockStreak += 1;
        rec(`PRZEJSCIOWE ${tag} (proba ${blockStreak}, ${rodzaj})`, 'PRZEJSCIOWE', info);
        if (blockStreak >= 3) { rec('KONIEC: blokada trwala (3 proby z rzedu, bez logu uzasadnienia)', 'BLOKADA', { turn: a.turn, active: a.active }); break; }
        await wait(3000);
        continue;
      }
      // Karta decyzji „Produkcja: <miasto> — Kolejka pusta — wybierz budynek” (blokuje „Zakończ turę”).
      // Gracz rozstrzyga ja sam: „Otwórz →” na karcie, potem pierwszy przycisk budowy w panelu miasta.
      // Jesli to sie nie uda, przebieg konczy sie blokada z zapisanym stanem (bez obejscia reguly).
      await page.screenshot({ path: path.join(OUT, `${tag}-KARTA-decyzji-przed.png`) }).catch(() => {});
      const otwarto = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) => /Otwórz/.test(b.textContent || '') && b.offsetParent !== null);
        if (!btn) return false; btn.click(); return true;
      });
      await wait(900);
      const wybor = await page.evaluate(() => {
        const cands = Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null && b.getAttribute('aria-disabled') !== 'true' && !b.disabled && /Buduj|Wybierz|Produkuj|Zbuduj|Dodaj/i.test(b.textContent || ''));
        const lista = cands.slice(0, 12).map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60));
        if (cands[0]) { cands[0].click(); return { klik: lista[0], lista }; }
        return { klik: null, lista };
      });
      await wait(1200);
      await page.screenshot({ path: path.join(OUT, `${tag}-KARTA-po-wyborze.png`) }).catch(() => {});
      const pokaz = await domSnapshot(page);
      rec(`BLOKADA ${tag}: ${rodzaj} — proba rozstrzygniecia karty (Otworz: ${otwarto}; wybor budynku: ${wybor.klik})`, wybor.klik ? 'DECYZJA-PODJETA' : 'BLOKADA', { ...info, wyborLista: wybor.lista, domPoWyborze: pokaz.open, bottomBarPo: pokaz.bottomBarText });
      if (wybor.klik && decyzjaProby < 2) { decyzjaProby += 1; continue; }
      break;
    }
  } catch (e) {
    rec('WYJATEK', 'BLAD', String(e).slice(0, 400));
  } finally {
    const errs = { console: consoleErr.slice(0, 60), pageerror: pageErr.slice(0, 30), liczbaConsole: consoleErr.length, liczbaPageerror: pageErr.length };
    fs.writeFileSync(path.join(OUT, 'wynik.json'), JSON.stringify({ seria: SERIES, przebieg: RUN, steps, endTurnWarns: endWarns, errs }, null, 2));
    console.log('DONE', JSON.stringify(errs).slice(0, 600));
    await browser.close().catch(() => {});
  }
})();
