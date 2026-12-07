'use strict';
// Poziom maksymalny dla testow generalow (ZASADA TESTOWANIA, wlasciciel 2026-11-26):
// trudnosc Trudny, koszty rekrutacji jednostek Wysoki (x4).
// Parametry startu gry buduje sonda harnessu przez globalThis.__generalBuildParams()
// (wywolywana przez __generalRuntime.start). Tu nadpisujemy wynik tej funkcji po stronie
// strony: doStartGame ustawia z niego trudnosc (params.difficulty) i koszt jednostek
// (params.advanced.kosztJednostekPace). Wywolac PO zaladowaniu sondy (__generalRuntime.ready).
async function applyMaxLevel(page) {
  await page.evaluate(() => {
    const base = globalThis.__generalBuildParams;
    if (typeof base !== 'function') throw new Error('general probe: __generalBuildParams missing');
    globalThis.__generalBuildParams = () => {
      const p = base();
      return { ...p, difficulty: 'Trudny', advanced: { ...(p.advanced ?? {}), kosztJednostekPace: 'wysoki' } };
    };
  });
}

async function readLevel(page) {
  return page.evaluate(() => {
    const p = globalThis.__generalBuildParams ? globalThis.__generalBuildParams() : null;
    return { difficulty: p?.difficulty ?? null, kosztJednostekPace: p?.advanced?.kosztJednostekPace ?? null };
  });
}

module.exports = { applyMaxLevel, readLevel };
