'use strict';
// Harness v3 (runda 3, Operator Sonnet). Rozszerza v2 (633d86b51). Zero zmian w gra/.
// Env: BUNDLE_HTML (index.html zbudowanego bundla, WYMAGANE), OUT_DIR (katalog wyniku, WYMAGANE),
//      VW/VH (viewport, domyslnie 1920x1080), TURNS (domyslnie 25), TAG (przedrostek plikow, domyslnie r3),
//      GEOM=max|std (max: najwiekszy rozmiar mapy + 80% ladu; std: domyslny rozmiar/lad; reszta maksimow zawsze),
//      SAVE_AT (tura zapisu/wczytania ze slotu UI, domyslnie 10; 0 = pomin), STOP_AT_BLOCK=1 (zatrzymaj po zrzucie nierozpoznanej blokady),
//      WORLD_TIMEOUT_S (domyslnie 1500), TURN_TIMEOUT_S (domyslnie 240).
// Gra budowana poza repo (vite build --outDir <poza repo>); harness nie zmienia gra/.
const path = require('path');
const fs = require('fs');
const GRA = process.env.GRA_DIR ? path.resolve(process.env.GRA_DIR) : path.resolve(__dirname, '..', '..', '..', '..', '..', 'gra');
const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
const { resolveChromePath } = require(path.join(GRA, 'tools', '_chrome-path.cjs'));
const { closeCivWelcome } = require(path.join(GRA, 'tools', '_live-ready.cjs'));

const CIVTEST = process.env.CIVTEST !== '0';
const HTML = process.env.BUNDLE_HTML ? 'file://' + path.resolve(process.env.BUNDLE_HTML) + (CIVTEST ? '?civTest=1' : '') : null; const OUT = process.env.OUT_DIR;
if (!HTML || !OUT) { console.error('wymagane BUNDLE_HTML i OUT_DIR'); process.exit(2); }
const W = +(process.env.VW || 1920); const H = +(process.env.VH || 1080);
const TURNS = +(process.env.TURNS || 25); const GEOM = process.env.GEOM || 'std'; const TAG = process.env.TAG || 'r3';
const RIVAL_AT = process.env.RIVAL_AT === undefined ? 6 : +process.env.RIVAL_AT;
const SAVE_AT = process.env.SAVE_AT === undefined ? 10 : +process.env.SAVE_AT;
const WORLD_TIMEOUT = +(process.env.WORLD_TIMEOUT_S || 1500) * 1000; const TURN_TIMEOUT = +(process.env.TURN_TIMEOUT_S || 240) * 1000;
const SHOTS = path.join(OUT, 'pomiary'); const DUMPS = path.join(OUT, 'pomiary', 'dumps'); fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DUMPS, { recursive: true });
const PFX = `${TAG}-${W}x${H}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const res = { viewport: [W, H], geom: GEOM, steps: [], settings: [], turns: [], consoleCounts: {}, consoleErrors: [], consoleWarnings: [], pageErrors: [], crashes: [], rawLog: 'konsola-' + PFX + '.log' };
const save = () => fs.writeFileSync(path.join(OUT, 'wynik-' + PFX + '.json'), JSON.stringify(res, null, 2));
const step = (name, status, extra) => { res.steps.push({ name, status, ...(extra || {}) }); save(); console.log(new Date().toISOString(), name, status, extra ? JSON.stringify(extra).slice(0, 200) : ''); };
const rawLines = [];

// ---- specyfikacja maksimow kreatora (zadane) ----
const MAIN_SPEC = [
  ...(GEOM === 'max' ? [['Rozmiar mapy', 'Bardzo ogromny'], ['Udział lądu na mapie', '80% lądu / 20% morze']] : []),
  ['Liczba cywilizacji', 'MAXNUM'], ['Miasta-państwa', 'MAXNUM'], ['Trudność miast-państw', 'Trudny'], ['Prędkość gry', 'Długa'],
  ['Wojna epoki', 'Włączona'], ['Poziom trudności', 'Trudny'], ['Barbarzyńcy', 'Trudny'],
];
const ADV_SPEC = [
  ['Zasięg ruchu', 'Długi'], ['Limit miast zakładanych (baza)', '20 miast'], ['Wzrost surowców z epoką', 'Włączone'], ['Dyplomacja i wojna', 'Trudna'],
  ['Kultura i religia — dla gracza', 'Duży wpływ (trudny)'], ['Kultura i religia — dla komputera (AI)', 'Duży wpływ (trudny)'],
  ['Wymagaj rozpatrzenia ofert handlowych przed końcem tury', 'Włączona'], ['Wzrost ludności', 'Wysoki'], ['Koszty budynków', 'Wysoki'], ['Koszty jednostek', 'Wysoki'],
  ['Jakość grafiki mapy', 'Wysoka'], ['Szczegółowość świata', 'Wysoka'], ['Surowce na mapie', 'Dużo'], ['Rzeki', 'Dużo'], ['Pustynie', 'Dużo'], ['Las', 'Dużo'], ['Góry i wzgórza', 'Dużo'],
];

(async () => {
  const exe = resolveChromePath();
  const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => {
    const t = m.type(); res.consoleCounts[t] = (res.consoleCounts[t] || 0) + 1;
    rawLines.push(`[${t}] ${m.text()}`);
    if (t === 'error') res.consoleErrors.push(m.text().slice(0, 300));
    if (t === 'warning') res.consoleWarnings.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => { res.pageErrors.push(String(e).slice(0, 300)); rawLines.push('[pageerror] ' + String(e)); });
  page.on('crash', () => { res.crashes.push(new Date().toISOString()); rawLines.push('[CRASH] strona przeglądarki zginęła'); step('crash-strony', 'BLAD'); });
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, `${PFX}-${n}.png`) }).catch(() => {});
  const dump = async (name, sel) => {
    try {
      const html = await page.evaluate((s) => { const el = s ? document.querySelector(s) : document.body; return el ? el.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/data:[^"')]{200,}/g, 'data:...').slice(0, 60000) : 'BRAK ' + s; }, sel || null);
      fs.writeFileSync(path.join(DUMPS, `${PFX}-${name}.html`), html);
    } catch (e) { /* brak */ }
  };
  const turnNo = () => page.evaluate(() => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn ?? null; } catch (e) { return null; } });
  const bodyText = () => page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 4000));

  // ---- ustawienia kreatora: ustaw do wartosci docelowej i odczytaj z UI ----
  const FIND = '(([s,l,lab])=>[...document.querySelectorAll(s)].find(r=>r.querySelector(l)?.textContent.trim()===lab))';
  const rowRead = (sel, lblSel, lab) => page.evaluate(`((f)=>{const r=f(${JSON.stringify([sel, lblSel, lab])});return r?r.querySelector('.sv').textContent.trim():null})(${FIND})`);
  const rowNext = (sel, lblSel, lab) => page.evaluate(`((f)=>{const r=f(${JSON.stringify([sel, lblSel, lab])});if(r){const a=r.querySelectorAll('.arr');a[a.length-1].click();}})(${FIND})`);
  const setRow = async (sel, lblSel, lab, target) => {
    const start = await rowRead(sel, lblSel, lab);
    if (start === null) return { ustawienie: lab, zadane: target, odczytane: null, uwaga: 'WIERSZ NIE ZNALEZIONY', ok: false };
    const seq = [start];
    let cur = start;
    for (let j = 0; j < 16; j += 1) { // pelen cykl
      await rowNext(sel, lblSel, lab); await wait(110);
      const v = await rowRead(sel, lblSel, lab); if (v === null || v === cur) break; cur = v; seq.push(v); if (v === start) break;
    }
    let want = target;
    if (target === 'MAXNUM') { const nums = seq.map((s) => parseFloat(s)).filter((n) => !Number.isNaN(n)); want = seq.find((s) => parseFloat(s) === Math.max(...nums)); }
    for (let j = 0; j < 16 && cur !== want; j += 1) { await rowNext(sel, lblSel, lab); await wait(110); cur = await rowRead(sel, lblSel, lab); }
    return { ustawienie: lab, zadane: target === 'MAXNUM' ? `max liczbowe (${want})` : target, odczytane: cur, sekwencja: seq, ok: cur === want };
  };

  // ---- obsluga okien i decyzji ----
  const handled = [];
  const closeOnce = () => page.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    const sels = ['#civ-welcome-screen-root [data-cww="close"]', '.tdn-close', '.tdn-entity-close', '[aria-label^="Zamknij"]:not(.civ-emp-close)', '[data-act="close"]:not(.civ-emp-close)'];
    for (const s of sels) { const b = Array.from(document.querySelectorAll(s)).find(vis); if (b) { b.click(); return 'x:' + s; } }
    const back = Array.from(document.querySelectorAll('button')).find((x) => vis(x) && /wróć na mapę/i.test((x.textContent || '')));
    if (back) { back.click(); return 'btn:Wroc-na-mape'; }
    const t = Array.from(document.querySelectorAll('button')).find((x) => vis(x) && /^(zamknij|ok|dalej|kontynuuj|rozumiem|✕|×)$/i.test((x.textContent || '').trim()));
    if (t) { const n = t.textContent.trim(); t.click(); return 'btn:' + n; }
    return null;
  });
  const closeAll = async (maxN = 8) => { let n = 0; for (let k = 0; k < maxN; k += 1) { const c = await closeOnce().catch(() => null); if (!c) break; handled.push(c); n += 1; await wait(250); } return n; };
  const endTurnState = () => page.evaluate(() => { const b = document.querySelector('.end-turn'); return b ? { disabled: !!(b.disabled || b.getAttribute('aria-disabled') === 'true'), text: (b.textContent || '').trim().slice(0, 60), title: (b.getAttribute('title') || '').slice(0, 200) } : null; });
  const decisionCards = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-sp-open]')).filter((b) => b.getClientRects().length > 0).map((b) => ({ id: b.getAttribute('data-sp-open'), card: (b.closest('.sp-card, .sp-event, [class*="card"]')?.textContent || '').replace(/\s+/g, ' ').slice(0, 160) })));
  let dumpedKinds = new Set();
  // Rozwiazuje „Produkcja: kolejka pusta” przez UI: otwiera karte i wybiera pierwsza dostepna pozycje.
  const resolveProduction = async () => {
    const opened = await page.evaluate(() => { const bs = Array.from(document.querySelectorAll('[data-sp-open]')).filter((b) => b.getClientRects().length > 0); const b = bs.find((x) => /Produkcja/i.test((x.closest('div')?.parentElement?.textContent || ''))) || bs[0]; if (b) { b.click(); return true; } return false; });
    if (!opened) return false;
    await wait(700);
    if (!dumpedKinds.has('prod-open')) { dumpedKinds.add('prod-open'); await dump('produkcja-po-otworz'); await shot('produkcja-po-otworz'); }
    return true;
  };
  const prepareTurn = async () => {
    const t0 = Date.now(); const actions = [];
    for (let k = 0; k < 6; k += 1) {
      const before = handled.length;
      await closeAll(); await closeCivWelcome(page).catch(() => {});
      const st = await endTurnState();
      if (st && !st.disabled) break;
      const dec = await decisionCards();
      if (dec.length) {
        const txt = (dec.map((d) => d.card).join(' | '));
        actions.push('decyzje:' + txt.slice(0, 120));
        if (/Produkcj/i.test(txt) || true) { const ok = await resolveProduction(); actions.push('produkcja-otwarta:' + ok); await handleProductionPanel(actions); }
      }
      if (handled.length === before && !dec.length) break;
    }
    return { sekObslugi: +((Date.now() - t0) / 1000).toFixed(1), actions };
  };
  // Po otwarciu panelu produkcji: wybierz pierwszy przycisk budowy/produkcji (heurystyka; dump pierwszego razu).
  const handleProductionPanel = async (actions) => {
    const picked = await page.evaluate(() => {
      const vis = (e) => e && e.getClientRects().length > 0;
      const pref = ['Spichlerz', 'Studnia', 'Stolarnia', 'Warsztat kamieniarski', 'Targowisko', 'Garncarnia', 'Mury kamienne', 'Palisada', 'Pałac'];
      const btns = Array.from(document.querySelectorAll('button')).filter((x) => vis(x) && (x.textContent || '').trim() === 'Buduj' && !x.disabled && x.getAttribute('aria-disabled') !== 'true');
      const rowTxt = (b) => ((b.closest('div[class*="row"], li, [class*="item"]') || b.parentElement?.parentElement || b.parentElement)?.textContent || '').replace(/\s+/g, ' ');
      for (const p of pref) { const b = btns.find((x) => rowTxt(x).includes(p)); if (b) { b.click(); return p; } }
      if (btns[0]) { const t = rowTxt(btns[0]).slice(0, 40); btns[0].click(); return 'pierwszy:' + t; }
      return null;
    });
    actions.push('wybor-produkcji:' + picked);
    await wait(600);
    if (!dumpedKinds.has('prod-after')) { dumpedKinds.add('prod-after'); await dump('produkcja-po-wyborze'); await shot('produkcja-po-wyborze'); }
    await closeAll();
  };

  try {
    await page.goto(HTML, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await wait(300); step('start-menu', 'OK');
    await page.locator('.civ-menu button', { hasText: 'Rozpocznij gr' }).first().click();
    await page.waitForSelector('.civ-newgame', { timeout: 30000 });
    const heading = () => page.evaluate(() => Array.from(document.querySelectorAll('.civ-newgame h2')).map((h) => (h.textContent || '').trim()).join(' | '));
    let done = false;
    for (let i = 0; i < 14 && !done; i += 1) {
      await wait(400);
      const h = await heading();
      const hasCta = await page.evaluate(() => !!document.querySelector('.civ-newgame .cta-hero'));
      if (hasCta) { await page.locator('.civ-newgame .cta-hero').click(); step('kreator-intro', 'OK'); continue; }
      if (/Wybór Cywilizacji/.test(h)) {
        await page.waitForSelector('.civ-newgame .civ-grid .card', { timeout: 15000 });
        const picked = await page.evaluate(() => { const t = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card')).find((c) => (c.querySelector('.cn')?.textContent || '').trim() === 'Grecy'); if (t) t.click(); return !!t; });
        await wait(300); await shot('krok3-cywilizacja');
        step('kreator-krok3-cywilizacja', picked ? 'OK' : 'BLAD', { wybor: 'Grecy' });
        await page.locator('.civ-newgame button.nb.next').click(); continue;
      }
      if (/Ustawienia Rozgrywki/.test(h)) {
        await shot('krok4-domyslne');
        const cardsMeasure = () => page.evaluate(() => {
          const rows = Array.from(document.querySelectorAll('.civ-newgame .sett-grid .srow')).filter((r) => r.querySelector('.sl'));
          return rows.map((r) => { const b = r.getBoundingClientRect(); const c = r.querySelector('.sctl')?.getBoundingClientRect(); return { lab: r.querySelector('.sl').textContent.trim().slice(0, 30), h: Math.round(b.height), top: Math.round(b.top), ctlTop: c ? Math.round(c.top - b.top) : null }; });
        });
        // 1) przed zmianami: wysokosci kart (FALA 978) i efekt „Przywroc domyslne”
        const m0 = await cardsMeasure();
        const uniqH = [...new Set(m0.map((x) => x.h))].sort((a, b) => a - b); const uniqCtl = [...new Set(m0.map((x) => x.ctlTop))].sort((a, b) => a - b);
        const lastTwo = m0.slice(-2);
        step('kreator-krok4-wysokosci-kart', uniqH.length <= 2 ? 'OK' : 'UWAGA', { unikalneWysokosciPx: uniqH, unikalnePrzesuniecieKontrolkiPx: uniqCtl, dwieOstatnie: lastTwo, wiersze: m0.length });
        // 2) maksima glownej siatki (z read-backiem)
        for (const [lab, tgt] of MAIN_SPEC) { const r = await setRow('.sett-grid .srow', '.sl', lab, tgt); res.settings.push({ panel: 'glowny', ...r }); }
        await wait(300); await shot('krok4-maksima');
        // sprawdz Przywroc domyslne: odczyt przed/po
        const snapMain = () => page.evaluate(() => Array.from(document.querySelectorAll('.civ-newgame .sett-grid .srow')).filter((r) => r.querySelector('.sl')).map((r) => r.querySelector('.sl').textContent.trim() + '=' + r.querySelector('.sv')?.textContent.trim()).join(' ; '));
        const mainMax = await snapMain();
        const napis = await page.evaluate(() => (document.querySelector('.civ-newgame .np-summary')?.textContent || '').trim());
        // 3) Zaawansowane
        await page.evaluate(() => document.querySelector('.btn-adv').click()); await wait(700);
        const szczeg = await page.evaluate(() => (document.body.textContent || '').includes('Szczegółowość świata'));
        for (const [lab, tgt] of ADV_SPEC) { const r = await setRow('.adv-row', '.adv-lbl', lab, tgt); res.settings.push({ panel: 'zaawansowane', ...r }); }
        await wait(300); await shot('krok4-zaawansowane-maksima');
        step('kreator-szczegolowosc-swiata', szczeg ? 'OK' : 'NIE ZMIERZONO', { poZmianieNaWysoka: res.settings.find((s) => s.ustawienie === 'Szczegółowość świata')?.odczytane });
        await page.evaluate(() => document.querySelector('.adv-close')?.click()); await wait(400);
        const okAll = res.settings.every((s) => s.ok);
        step('kreator-ustaw-maksima', okAll ? 'OK' : 'CZESCIOWO', { ustawien: res.settings.length, nieudane: res.settings.filter((s) => !s.ok).map((s) => s.ustawienie) });
        // napis o limicie rywali w Kamieniu (FALA 970): widoczny przy duzym/ogromnym rozmiarze i epoce Kamien
        const limitNapis = await page.evaluate(() => { const t = document.querySelector('.civ-newgame')?.innerText || ''; const m = t.match(/W Epoce Kamienia jest tylko[^\n]*/); return m ? m[0].slice(0, 200) : null; });
        step('kreator-napis-limit-rywali-Kamien', limitNapis ? 'OK (napis widoczny)' : (GEOM === 'max' ? 'BRAK napisu przy Bardzo ogromny (do oceny wg zrzutu)' : 'nie dotyczy (rozmiar Standardowy: napis tylko przy Duzy/Ogromny, Q104=C)'), { tekst: limitNapis, rozmiar: res.settings.find((x) => x.ustawienie === 'Rozmiar mapy')?.odczytane || 'Standardowy' });
        res.summaryAfterMax = await page.evaluate(() => (document.querySelector('.civ-newgame .start-preview')?.innerText || '').replace(/\s+/g, ' '));
        // 4) „Przywroc domyslne”: po zmianie ustawien na maksima — wartosci maja wrocic do standardowych
        const adjSnapshot = (await snapMain());
        await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => (x.textContent || '').includes('Przywróć domyślne')); if (b) b.click(); });
        await wait(500); await shot('krok4-po-przywroc');
        const afterReset = await snapMain();
        step('kreator-przywroc-domyslne', adjSnapshot !== afterReset ? 'OK (wartosci zmienily sie po kliknieciu)' : 'BLAD (bez zmiany)', { przed: adjSnapshot.slice(0, 300), po: afterReset.slice(0, 300) });
        // 5) ponowne ustawienie maksimow przed startem
        res.settings = [];
        for (const [lab, tgt] of MAIN_SPEC) { const r = await setRow('.sett-grid .srow', '.sl', lab, tgt); res.settings.push({ panel: 'glowny', ...r }); }
        await page.evaluate(() => document.querySelector('.btn-adv').click()); await wait(700);
        for (const [lab, tgt] of ADV_SPEC) { const r = await setRow('.adv-row', '.adv-lbl', lab, tgt); res.settings.push({ panel: 'zaawansowane', ...r }); }
        await page.evaluate(() => document.querySelector('.adv-close')?.click()); await wait(400);
        res.settingsFinalOk = res.settings.every((s) => s.ok);
        res.mainFinal = await snapMain();
        await shot('krok4-final-przed-startem'); save();
        step('kreator-maksima-przed-startem-readback', res.settingsFinalOk ? 'OK' : 'CZESCIOWO', { mainFinal: res.mainFinal.slice(0, 400) });
        await page.locator('.civ-newgame button.nb.next').click();
        done = true; break;
      }
      if (/Wybór Epoki|Epoka/.test(h) || await page.evaluate(() => !!document.querySelector('.civ-newgame .nb.next'))) {
        await shot('krok' + i + '-' + (h.split('|')[0] || 'x').trim().replace(/[^\p{L}\d]+/gu, '-').slice(0, 30));
        await page.locator('.civ-newgame button.nb.next').click(); step('kreator-dalej-' + i, 'OK', { h }); continue;
      }
    }
    await page.waitForFunction(() => !!(window).__cityStateStartUnitsTestDebug, undefined, { timeout: 300000, polling: 500 });
    res.worldStart = Date.now();
    await page.waitForFunction(() => { const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null); const st = (window).__cityStateStartUnitsTestDebug.dumpState(); return !ov && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null; }, undefined, { timeout: WORLD_TIMEOUT, polling: 500 });
    res.worldSeconds = Math.round((Date.now() - res.worldStart) / 1000);
    step('swiat-wygenerowany', 'OK', { sekundy: res.worldSeconds });
    await closeCivWelcome(page).catch(() => {});
    await page.evaluate(() => (window).__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    await wait(500); await closeAll(); await shot('start-stolica');
    step('start-zalozenie-stolicy', 'OK', { note: 'przez hak testowy foundPlayerStartCity (nie klik na mapie)' });
    // Przelacznik „Korzystaj z zapasow” (FALA 979): panel imperium otwierany kliknieciem „Spichlerz” w gornym pasku
    const readStock = () => page.evaluate(() => { const i = document.querySelector('input[data-autofeed-stockpile]'); return i ? { checked: i.checked, widoczny: i.closest('.civ-emp-stock')?.getClientRects().length > 0 } : null; });
    const openGranary = async () => {
      await page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0;
        const el = Array.from(document.querySelectorAll('*')).find((e) => vis(e) && e.childElementCount <= 4 && /^Spichlerz\b/.test((e.textContent || '').trim()) && (e.textContent || '').length < 40);
        (el?.closest('button, [role="button"], div[class*="res"], div') || el)?.click();
      });
      await wait(900);
    };
    await openGranary(); await shot('start-spichlerz-panel'); await dump('start-spichlerz-panel');
    let stock = await readStock();
    if (!stock) { await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button, [role="tab"], [data-section]')).find((x) => x.getClientRects().length > 0 && /żywno|spichlerz|racje/i.test(x.textContent || '')); if (b) b.click(); }); await wait(600); stock = await readStock(); }
    res.stockToggle = stock;
    step('start-przelacznik-zapasow', stock ? (stock.checked ? 'OK (wlaczony domyslnie)' : 'BLAD (wylaczony)') : 'NIE ZNALEZIONO w panelu imperium');
    await shot('start-zapasy-przelacznik');
    await page.evaluate(() => document.querySelector('.civ-emp-close')?.click()); await wait(400);
    // zapis/wczytanie przez UI (okno Zapisz/Wczytaj z menu pauzy)
    const stateSnap = () => page.evaluate(() => {
      const top = (document.body.innerText || '').slice(0, 400).replace(/\s+/g, ' ');
      let t = null; try { t = window.__cityStateStartUnitsTestDebug.dumpState(); } catch (e) { /* brak */ }
      return { turn: t?.turn ?? null, cities: t?.cities?.length ?? null, units: t?.units?.length ?? null, hud: top.slice(0, 300) };
    });
    const openPause = async (waitSel) => {
      for (let a = 0; a < 5; a += 1) {
        try { await page.click('button.b-menu[data-act="menu"]', { timeout: 6000 }); await page.waitForSelector(waitSel, { state: 'visible', timeout: 8000 }); return true; }
        catch (e) { await closeAll(); await page.keyboard.press('Escape').catch(() => {}); await wait(800); }
      }
      return false;
    };
    const saveLoadAt = async (turnNow) => {
      const out = { tura: turnNow };
      try {
        await closeAll();
        out.przed = await stateSnap();
        await openGranary(); out.stockPrzed = await readStock(); await page.evaluate(() => document.querySelector('.civ-emp-close')?.click()); await wait(300);
        if (!(await openPause('[data-act="save"]'))) throw new Error('menu pauzy nie otwiera sie (zapis)');
        await shot('zapis-menu-pauzy'); await dump('zapis-menu-pauzy');
        await page.click('[data-act="save"]');
        await page.waitForSelector('#civ-sl-name', { state: 'visible', timeout: 15000 });
        await page.fill('#civ-sl-name', 'SMOKE-t' + turnNow); await shot('zapis-okno');
        await page.locator('.civ-sl button', { hasText: 'Zapisz' }).first().click();
        await wait(4000);
        out.oknoZapisuPoZapisie = !!(await page.$('#civ-sl-name'));
        await shot('zapis-po-zapisie');
        const resume = await page.$('[data-act="resume"]'); if (resume) await resume.click(); await wait(500);
        // wczytanie
        if (!(await openPause('[data-act="load"]'))) throw new Error('menu pauzy nie otwiera sie (wczytanie)');
        out.wczytajWlaczone = await page.$eval('[data-act="load"]', (b) => !b.disabled);
        await page.click('[data-act="load"]');
        await page.waitForSelector('.civ-sl-row', { state: 'visible', timeout: 20000 });
        out.wiersze = await page.$$eval('.civ-sl-row', (rs) => rs.map((r) => (r.textContent || '').trim().slice(0, 80)));
        await shot('wczytanie-okno');
        const row = page.locator('.civ-sl-row', { hasText: 'SMOKE-t' + turnNow }).first();
        if ((await row.count()) === 0) throw new Error('brak wiersza zapisu: ' + out.wiersze.join(' | '));
        await row.click();
        await page.locator('.civ-sl button', { hasText: 'Wczytaj' }).first().click();
        await page.waitForFunction((tt) => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn === tt; } catch (e) { return false; } }, turnNow, { timeout: 120000, polling: 500 });
        await wait(2500); await closeAll(); await closeCivWelcome(page).catch(() => {});
        out.po = await stateSnap();
        await openGranary(); out.stockPo = await readStock(); await shot('po-wczytaniu-spichlerz'); await page.evaluate(() => document.querySelector('.civ-emp-close')?.click()); await wait(300);
        await shot('po-wczytaniu');
        // Zasoby (HUD, stateSnap.hud) wchodza do porownania zgodnosci zapis->wczytanie (zarzut r3 nr 3).
        out.zgodneZasoby = !!out.przed.hud && out.przed.hud === out.po.hud;
        out.zgodne = out.przed.turn === out.po.turn && out.przed.cities === out.po.cities && out.przed.units === out.po.units && out.zgodneZasoby && JSON.stringify(out.stockPrzed) === JSON.stringify(out.stockPo);
        out.ok = !!out.zgodne;
      } catch (e) { out.ok = false; out.blad = String(e).slice(0, 300); await shot('zapis-wczytanie-blad'); await dump('zapis-wczytanie-blad'); }
      res.saveLoad = out; step('zapis-wczytanie-UI-t' + turnNow, out.ok ? 'OK' : 'BLAD', { zgodne: out.zgodne, blad: out.blad });
    };
    // Panel miasta rywala (FALA 977): klik w miasto rywala na mapie. Miasta rysuje canvas (brak DOM), wspolrzedne ekranowe daje hak ?civTest=1 (__frozenTestDebug.focus/screenOf, tylko odczyt kamery).
    const rivalPanelStep = async (turnNow) => {
      const out = { tura: turnNow, miasta: [] };
      try {
        const info = await page.evaluate(() => {
          const st = window.__cityStateStartUnitsTestDebug.dumpState();
          const me = st.cities.find((c) => c.ownerId === 0);
          const hasHook = !!(window.__frozenTestDebug && window.__frozenTestDebug.screenOf);
          const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
          const rivals = st.cities.filter((c) => c.ownerId !== 0 && me).sort((a, b) => dist(a, me) - dist(b, me)).slice(0, 12);
          return { hasHook, me, rivals };
        });
        out.hasHook = info.hasHook; out.liczbaMiastRywali = info.rivals.length;
        if (!info.hasHook) { out.ok = false; out.uwaga = 'brak haka __frozenTestDebug (wymaga ?civTest=1)'; res.rival = out; step('panel-miasta-rywala', 'NIE ZMIERZONO', { powod: out.uwaga }); return; }
        let cs = 0; let civ = 0;
        for (const rv of info.rivals) {
          if (out.miasta.length >= 2) break;
          const kind = rv.startCityState ? 'miasto-panstwo' : 'miasto-AI';
          if ((kind === 'miasto-panstwo' && cs >= 1) || (kind === 'miasto-AI' && civ >= 1)) continue;
          const r = { id: rv.id, ownerId: rv.ownerId, rodzaj: kind, q: rv.q, r: rv.r };
          try {
            await closeAll();
            await page.evaluate(([q, rr]) => window.__frozenTestDebug.focus(q, rr), [rv.q, rv.r]); await wait(1300);
            const pt = await page.evaluate(([q, rr]) => window.__frozenTestDebug.screenOf(q, rr), [rv.q, rv.r]); r.ekran = { x: Math.round(pt.x), y: Math.round(pt.y) };
            await page.mouse.click(pt.x, pt.y); await wait(1800);
            await shot('rywal-klik-' + rv.id);
            r.oknoWyboru = await page.evaluate(() => /CO CHCESZ ZROBI/i.test(document.body.innerText || ''));
            if (r.oknoWyboru) { await page.evaluate(() => { const c = Array.from(document.querySelectorAll('button, [role="button"], div')).filter((x) => x.getClientRects().length > 0 && /^\s*1?\s*INFORMACJA/i.test((x.textContent || '').trim()) && (x.textContent || '').length < 120).pop(); if (c) c.click(); }); await wait(1500); await shot('rywal-po-informacji-' + rv.id); await dump('rywal-po-informacji-' + rv.id); }
            const txt = await page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
            r.panelOtwarty = /POLE MAPY/i.test(txt) || /WRÓĆ NA MAPĘ/i.test(txt) || /BUDYNKI W MIE|DOSTĘPNE DO BUDOWY|PRODUKCJA|Ludność|Wzrost/i.test(txt) && !/CO CHCESZ ZROBI/i.test(txt);
            const mh = txt.match(/heks \((\d+), (\d+)\)/); r.heksWPanelu = mh ? [+mh[1], +mh[2]] : null; r.zgodnyHeks = !!(mh && +mh[1] === rv.q && +mh[2] === rv.r);
            r.panelMapy = (txt.match(/POLE MAPY[^]*?(Miasto:[^]{0,140})/) || [null, null])[1];
            r.fragment = txt.slice(0, 260);
            // rozwin rozbicie wzrostu (przycisk „i szczegoly”/„Wzrost”), jesli jest
            await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button, summary, [role="button"], .cp-growth, [class*="growth"]')).find((x) => x.getClientRects().length > 0 && /szczeg|wzrost|rozbicie/i.test((x.textContent || '') + (x.className || ''))); if (b) b.click(); });
            await wait(800); await shot('rywal-panel-' + rv.id); await dump('rywal-panel-' + rv.id);
            const txt2 = await page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
            const m = txt2.match(/Cywilizacja[^A-Za-z]{0,24}[+\-−]?\d+[,.]?\d*\s*%?/);
            r.skladnikCywilizacja = m ? m[0] : null;
            r.maSkladnik = /Cywilizacja/.test(txt2);
            if (kind === 'miasto-panstwo') cs += 1; else civ += 1;
          } catch (e) { r.blad = String(e).slice(0, 200); }
          out.miasta.push(r);
          await page.keyboard.press('Escape').catch(() => {}); await wait(500); await closeAll();
        }
        out.ok = out.miasta.some((m) => m.zgodnyHeks) && out.miasta.every((m) => !m.blad);
      } catch (e) { out.ok = false; out.blad = String(e).slice(0, 300); }
      res.rival = out;
      step('panel-miasta-rywala-t' + turnNow, out.ok ? 'OK' : (out.miasta?.length ? 'DO-OCENY' : 'BLAD'), { miasta: (out.miasta || []).map((m) => `${m.rodzaj}:${m.zgodnyHeks ? 'panel-zgodny' : 'panel-innego-heksu/brak'}:${m.skladnikCywilizacja || '-'}`) });
    };
    const turnLoopStart = Date.now();
    for (let t = 1; t <= TURNS; t += 1) {
      const prep = await prepareTurn();
      if (RIVAL_AT > 0 && t === RIVAL_AT && !res.rival) { await rivalPanelStep(await turnNo()); await prepareTurn(); }
      if (SAVE_AT > 0 && t === SAVE_AT && !res.saveLoad) { await saveLoadAt(await turnNo()); await prepareTurn(); }
      const decyzja = await page.evaluate(() => (document.body.textContent || '').includes('WYMAGA DECYZJI'));
      const presja = await page.evaluate(() => { const t = (document.body.innerText || '').replace(/\s+/g, ' '); const m = t.match(/Skarbiec pod presją[^.!?]*[.!?]?[^.!?]*[.!?]?/); return m ? m[0].slice(0, 220) : null; });
      const before = await turnNo();
      let st = await endTurnState();
      const tGate0 = Date.now();
      const gateOk = () => page.waitForFunction(() => { const b = document.querySelector('.end-turn'); return !!b && !(b.disabled || b.getAttribute('aria-disabled') === 'true'); }, undefined, { timeout: 2500, polling: 200 }).then(() => true).catch(() => false);
      let gateReady = false;
      let blokadaTitle = null;
      for (let k = 0; k < 16 && !gateReady; k += 1) {
        gateReady = await gateOk();
        if (!gateReady) {
          const p3 = await prepareTurn(); prep.actions.push(...p3.actions); prep.sekObslugi = +(prep.sekObslugi + p3.sekObslugi).toFixed(1);
          if (k >= 1) {
            // jak gracz: klik w nieaktywne „Zakoncz ture” pokazuje karte blokady z przyciskiem akcji (np. „Zwieksz podatek”)
            // klik tylko przy REALNEJ blokadzie bramki (tytul przycisku „Nie mozna zakonczyc tury”) — inaczej klik konczylby ture w trakcie fazy AI
            const info = await page.evaluate(() => { const b = document.querySelector('.end-turn'); const title = b ? (b.getAttribute('title') || '') : ''; if (b && /Nie można zakończyć tury/.test(title)) b.click(); return title; });
            if (!/Nie można zakończyć tury/.test(info || '')) { await wait(1500); continue; }
            if (info && !blokadaTitle) blokadaTitle = info.slice(0, 400);
            await wait(800);
            if (!dumpedKinds.has('blok-karta')) { dumpedKinds.add('blok-karta'); await shot('karta-blokady-konca-tury'); await dump('karta-blokady-konca-tury'); }
            const clickedAct = await page.evaluate(() => {
              const vis = (e) => e.getClientRects().length > 0;
              const btns = Array.from(document.querySelectorAll('.sp-act-btn')).filter(vis);
              const pick = btns.find((b) => b.getAttribute('data-sp-act-key') === 'tax-raise') || btns[0];
              if (pick) { const l = (pick.textContent || '').trim(); pick.click(); return l; }
              return null;
            });
            if (clickedAct) { prep.actions.push('akcja-karty-blokady:' + clickedAct); handled.push('akcja:' + clickedAct); await wait(800); }
          }
        }
      }
      const oczekiwanieNaPrzyciskSek = +((Date.now() - tGate0) / 1000).toFixed(1);
      if (!gateReady) {
        const txt = await bodyText(); const dec = await decisionCards();
        await shot(`blokada-przycisku-tura${t}`); await dump(`blokada-przycisku-tura${t}`);
        res.blocks = res.blocks || []; res.blocks.push({ tura: t, endTurn: await endTurnState(), decyzje: dec, tekst: txt.slice(0, 1500) });
        save();
        if (process.env.STOP_AT_BLOCK === '1') { step(`tura-${t}`, 'BLOKADA-NIEROZPOZNANA'); break; }
      }
      const t1 = Date.now();
      let klikBlad = null;
      if (gateReady) await page.locator('.end-turn').first().click({ timeout: 20000 }).catch((e) => { klikBlad = String(e).slice(0, 120); });
      const errBefore = res.consoleErrors.length;
      const turnChanged = (b, to) => page.waitForFunction((x) => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn !== x; } catch (e) { return true; } }, b, { timeout: to, polling: 200 }).then(() => true).catch(() => false);
      let changed = gateReady ? await turnChanged(before, 90000) : false;
      let retries = 0; const lateClosed = [];
      for (let r = 0; r < 12 && !changed; r += 1) {
        retries += 1;
        const c = await closeOnce().catch(() => null); if (c) { lateClosed.push(c); handled.push('po:' + c); }
        const p2 = await prepareTurn(); if (p2.actions.length) lateClosed.push(...p2.actions);
        const rdy = await endTurnState();
        if (rdy && !rdy.disabled) await page.locator('.end-turn').first().click({ timeout: 10000 }).catch(() => {});
        changed = await turnChanged(before, 15000);
        if (Date.now() - t1 > TURN_TIMEOUT) break;
      }
      const czasTuryAISek = +((Date.now() - t1) / 1000).toFixed(1);
      const after = await turnNo();
      const entry = { tura: t, przed: before, po: after, przeszla: changed && after !== before, obslugaOkienSek: prep.sekObslugi, akcjeObslugi: prep.actions, zamknieteOkna: handled.splice(0), poFazieAI: lateClosed, wymagaDecyzji: decyzja, zapowiedzSkarbca: presja, tytulBlokady: blokadaTitle, przyciskGotowy: gateReady, oczekiwanieNaPrzyciskSek, czasKlikDoZmianyTurySek: czasTuryAISek, ponowienia: retries, klikBlad, bledyKonsoliWTurze: res.consoleErrors.length - errBefore };
      res.turns.push(entry); save();
      console.log('tura', t, JSON.stringify({ ok: entry.przeszla, s: czasTuryAISek, obsl: prep.sekObslugi, akcje: prep.actions.length }));
      if (t % 5 === 0 || !changed) await shot(`tura${t}`);
      if (!changed) { await shot(`blokada-tura${t}`); await dump(`blokada-tura${t}`); step(`tura-${t}`, 'BLOKADA-lub-BLAD'); break; }
    }
    res.turnLoopSeconds = Math.round((Date.now() - turnLoopStart) / 1000);
    const passed = res.turns.filter((x) => x.przeszla).length;
    step(`${TURNS}-tur`, passed >= TURNS ? 'OK' : 'BLAD', { przeszlo: passed, cel: TURNS });
  } catch (e) {
    step('wyjatek', 'BLAD', { msg: String(e).slice(0, 400) });
    await shot('wyjatek');
  } finally {
    res.uniqueConsoleErrors = [...new Set(res.consoleErrors)].slice(0, 30);
    res.uniqueConsoleWarnings = [...new Set(res.consoleWarnings)].slice(0, 30);
    res.consoleErrorCount = res.consoleErrors.length;
    save();
    fs.writeFileSync(path.join(OUT, res.rawLog), rawLines.join('\n'));
    console.log('DONE');
    await Promise.race([browser.close().catch(() => {}), wait(8000)]);
    process.exit(0);
  }
})();
