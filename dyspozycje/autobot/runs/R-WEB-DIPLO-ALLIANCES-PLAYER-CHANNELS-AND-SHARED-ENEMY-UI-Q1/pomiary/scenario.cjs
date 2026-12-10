'use strict';
/**
 * scenario.cjs — KROK 5 (ALLYUI r4): dowód UI na żywo (Chromium 1920x1080 dpr2) dla wspólnej wojny.
 * Sandbox ?playtest=mapa&civTest=1 (istniejące hooki; ZERO zmian w gra/). Uruchamiać z gra/:
 *   ALLYUI_DIST=/home/user/allyui-dist node <ten plik> [--explore]
 * --explore = bez zrzutów do repo (zrzuty do /tmp/allyui/x/) i bez czekania na turę 40 (dist z R1=1 — TYLKO eksploracja selektorów).
 * Wynik pomocniczy: JSON w stdout (linie "RES ...").
 */
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const { wait, LOG } = L;
const EXPLORE = process.argv.includes('--explore');
const SHOTDIR = EXPLORE ? '/tmp/allyui/x' : path.join(L.OUT, 'zrzuty');
fs.mkdirSync(SHOTDIR, { recursive: true });
const res = {};
const rec = (k, v) => { res[k] = v; LOG('RES', k, v); };

async function shot(page, name) {
  const f = path.join(SHOTDIR, name);
  await page.screenshot({ path: f });
  LOG('zrzut', name, fs.statSync(f).size);
}
const toast = (page) => page.evaluate(() => { const t = document.getElementById('civ-hint-toast'); return t && t.style.display !== 'none' ? t.textContent : null; });
const rel = (page, a, b) => page.evaluate(([x, y]) => window.__eraTestDebug.getRelationStatus(x, y), [a, b]);
const audOpen = (page) => page.evaluate(() => { const a = document.querySelector('.civ-diplo-aud'); return !!a && a.style.display !== 'none'; });
async function openAud(page, o) {
  await L.closeCivWelcome(page);
  await page.evaluate((x) => window.__audienceRelTestDebug.openAudience(x), o);
  await page.waitForFunction(() => { const a = document.querySelector('.civ-diplo-aud'); return !!a && a.style.display !== 'none' && !!a.querySelector('.civ-diplo-aud-box'); }, null, { timeout: 15000 });
  await wait(700);
}
async function closeAud(page) { await page.evaluate(() => window.__audienceRelTestDebug.closeAudience()); await wait(300); }
const swButtons = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-aud button[data-sw-x]')).map((b) => ({ x: b.getAttribute('data-sw-x'), t: b.textContent })));
const offerCards = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-aud .da-negot.incoming')).map((c) => ({ id: c.getAttribute('data-negot-id'), t: (c.textContent || '').replace(/\s+/g, ' ').slice(0, 160) })));

(async () => {
  const { browser, page, consoleErrors, warns } = await L.launch(2);
  const ctx = L.econ.newCtx();
  try {
    await L.bootPlaytest(page);
    LOG('pokoj z 1:', await page.evaluate(() => window.__respektMilTest.setPokoj(1)));
    const target = EXPLORE ? 3 : 38;
    // faza 1: dojście do tury 38 (sandbox: tylko gracz + 1 AI; bez scenariusza trzecich stron)
    while ((await L.turnOf(page)) < target) {
      const r = await L.playTurn(page, ctx, { rejectOffers: true });
      if (!r.ok) { LOG('STOP', r, await L.dumpStuck(page, warns)); rec('stop', r); throw new Error('stop w fazie 1'); }
      if (r.turn % 5 === 0) LOG('tura', r.turn);
    }
    rec('turaStartScenariusza', await L.turnOf(page));

    // faza 2: scenariusz trzecich stron (istniejący hak) + kontakty gracza ze wszystkimi uczestnikami
    await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
    for (const o of [2, 4, 5]) await page.evaluate((x) => window.__respektMilTest.setPokoj(x), o);
    await page.evaluate(() => { window.__civTest.setWar(1, 2); window.__civTest.setWar(1, 4); window.__civTest.setWar(1, 5); });
    await L.closeCivWelcome(page);
    rec('wojny1', await page.evaluate(() => [2, 4, 5].map((x) => window.__eraTestDebug.getRelationStatus(1, x))));
    rec('gracz_vs', await page.evaluate(() => [1, 2, 4, 5].map((x) => window.__eraTestDebug.getRelationStatus(0, x))));
    rec('kontakty', await page.evaluate(() => window.__audienceRelTestDebug.getContacts()));

    // (d1) odmowa gracz->AI z czytelnym powodem (R1: przed 40. turą)
    await openAud(page, 1);
    rec('przyciski_przed40', await swButtons(page));
    await shot(page, 'c-okno-dyplomacji-przycisk-wspolna-wojna.png');
    const preTurn = await L.turnOf(page);
    if (preTurn < 40 && !EXPLORE) {
      await page.evaluate(() => document.querySelector('.civ-diplo-aud button[data-sw-x="4"]').click());
      await wait(500);
      rec('d1_odmowa_tekst', await toast(page));
      await shot(page, 'd1-odmowa-przed-40-turą.png'.replace('ą', 'a'));
      rec('d1_wojna_z_4_po_odmowie', await rel(page, 0, 4));
    }
    await closeAud(page);

    // faza 3: dojście do tury >= 42 (oferta AI->gracz powstaje w fazie AI od tury 40; wojny AI re-asertowane co turę)
    const goal = EXPLORE ? (await L.turnOf(page)) + 2 : 42;
    let offer = null;
    while ((await L.turnOf(page)) < goal || !offer) {
      if ((await L.turnOf(page)) > goal + 12) break;
      await page.evaluate(() => { window.__civTest.setWar(1, 2); });
      const r = await L.playTurn(page, ctx, { rejectOffers: false });
      if (!r.ok) { LOG('STOP', r, await L.dumpStuck(page, warns)); rec('stop2', r); break; }
      await L.econ.closeEndTurnModals(page, ctx); // diplomacyAudience zamykana jak gracz (nie dotyczy stołu)
      offer = await page.evaluate(() => {
        const s = window.__aiTradeWiringTestDebug.state();
        return (s.entries || []).find((e) => e && e.actionId === 'wspolna_wojna') || null;
      });
      LOG('tura', r.turn, 'oferta', offer && JSON.stringify(offer).slice(0, 200));
    }
    rec('tura_oferty', await L.turnOf(page));
    rec('oferta', offer);
    rec('gracz_vs_po_ofercie', await page.evaluate(() => [1, 2, 4, 5].map((x) => window.__eraTestDebug.getRelationStatus(0, x))));

    // (a) karta oferty AI->gracz
    await openAud(page, 1);
    rec('karty_oferty', await offerCards(page));
    rec('przyciski_po_ofercie', await swButtons(page));
    await shot(page, 'a-karta-oferty-ai-gracz-wspolna-wojna.png');
    rec('karta_html', await page.evaluate(() => { const c = document.querySelector('.civ-diplo-aud .da-negot.incoming'); return c ? c.outerHTML.slice(0, 1500) : null; }));

    // (b) akceptacja
    const acc = await page.evaluate(() => {
      const b = document.querySelector('.civ-diplo-aud [data-negot-act="accept-package"]');
      if (!b) return 'brak-przycisku';
      if (b.disabled) return 'przycisk-zablokowany:' + (b.title || '');
      b.click(); return 'klik';
    });
    rec('akceptacja_klik', acc);
    await wait(300);
    rec('b_toast_natychmiast', await toast(page));
    // ALLYUI r5 (zarzut nr 2): pasek „⚔ Wspólna wojna: wypowiedziałeś…” zasłaniany audiencją — zrzut po zamknięciu audiencji.
    await closeAud(page);
    await shot(page, 'b1-po-przyjeciu-komunikat.png');
    rec('b1_toast_po_zamknieciu', await toast(page));
    await openAud(page, 1);
    await wait(500);
    rec('gracz_vs_po_przyjeciu', await page.evaluate(() => [1, 2, 4, 5].map((x) => window.__eraTestDebug.getRelationStatus(0, x))));
    rec('b_rozbicie', await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-aud .da-rfact')).map((r) => (r.textContent || '').replace(/\s+/g, ' ')).slice(0, 30)));
    await shot(page, 'b2-po-przyjeciu-rozbicie-relacji.png');
    await closeAud(page);

    // (c) okno dyplomacji z przyciskiem dla kolejnego wspólnego wroga (4) -> (d2) akceptacja gracz->AI
    await openAud(page, 1);
    rec('przyciski_po_przyjeciu', await swButtons(page));
    await shot(page, 'c2-okno-dyplomacji-przycisk-po-przyjeciu.png');
    const turnNow = await L.turnOf(page);
    rec('turaNow', turnNow);
    if (turnNow >= 40 || EXPLORE) {
      await page.evaluate(() => { const b = document.querySelector('.civ-diplo-aud button[data-sw-x="4"]'); if (b) b.click(); });
      await wait(300);
      rec('d2_toast', await toast(page));
      await shot(page, 'd2-komunikat-po-akceptacji-gracz-ai.png');
      rec('gracz_vs_po_d2', await page.evaluate(() => [1, 2, 4, 5].map((x) => window.__eraTestDebug.getRelationStatus(0, x))));
      await wait(500);
      rec('d2_rozbicie', await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-aud .da-rfact')).map((r) => (r.textContent || '').replace(/\s+/g, ' ')).slice(0, 30)));
    }
    await closeAud(page);

    // (e) po kilku turach wspólnej wojny rośnie ulga progu sojuszu -> wiersz „Wspólny wróg (niższy próg sojuszu)"
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => { window.__civTest.setWar(1, 2); window.__civTest.setWar(1, 4); window.__civTest.setWar(1, 5); });
      const r = await L.playTurn(page, ctx, { rejectOffers: true });
      if (!r.ok) { LOG('STOP', r, await L.dumpStuck(page, warns)); break; }
    }
    rec('e_tura', await L.turnOf(page));
    await openAud(page, 1);
    rec('e_rozbicie', await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-aud .da-rfact')).map((r) => (r.textContent || '').replace(/\s+/g, ' ')).slice(0, 30)));
    await shot(page, 'e-wiersz-wspolny-wrog-w-rozbiciu-relacji.png');
    await closeAud(page);

    // (f) podpowiedź po wejściu gracza w wojnę z X=5, z którą 1 już walczy (zwykłe wypowiedzenie przez okno audiencji z 5)
    await openAud(page, 5);
    const warBtn = await page.evaluate(() => { const b = document.querySelector('.civ-diplo-aud .warbtn'); if (!b) return 'brak'; b.click(); return 'klik'; });
    rec('f_klik_wojna', warBtn);
    await wait(600);
    rec('f_dialog', await page.evaluate(() => Array.from(document.querySelectorAll('.civ-diplo-modal-overlay button')).map((b) => b.className + ':' + b.textContent)));
    await page.evaluate(() => {
      const d = document.querySelector('.civ-diplo-modal-overlay .cd-war-declare-only') || document.querySelector('.civ-diplo-modal-overlay .cd-modal-ok');
      if (d) d.click();
    });
    await wait(400);
    rec('f_toast', await toast(page));
    rec('f_wojna_z_5', await rel(page, 0, 5));
    // ALLYUI r5 (zarzut Evaluatora nr 2): podpowiedź w pasku pod audiencją nie była widoczna na zrzucie —
    // zrzut po ZAMKNIĘCIU audiencji (pasek podpowiedzi w czasie 5 s), żeby pokazać sam pasek.
    await closeAud(page);
    await shot(page, 'f-podpowiedz-wspolna-wojna-ulatwia-sojusz.png');
    await wait(5600);
    rec('f_toast_po_czasie', await toast(page));
    await closeAud(page);
    rec('bledy_konsoli', consoleErrors);
  } catch (e) {
    rec('wyjatek', String(e && e.stack || e).slice(0, 600));
  } finally {
    fs.writeFileSync(path.join(EXPLORE ? '/tmp/allyui' : L.OUT, EXPLORE ? 'explore-res.json' : 'pomiary/scenario-wynik.json'), JSON.stringify(res, null, 1));
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
