// Czyste funkcje harnessu próby gpu3d (R-CLAUDE-R3D-HARNESS-PROBA4-20261222), testowalne bez aplikacji.
// Licznik wejścia: Tauri 2.11.5 zamraża window.__TAURI__.core (Object.freeze), więc podmiana
// core.invoke jest cicho ignorowana i liczy 0 (próba #3, P2). Zamiast tego harness czyta:
//  - stronę JS: window.civMap3dInput.stats() (public/map3d/input.js: sent/ok/err),
//  - stronę Rust: LoopStats.inputs_accepted/rejected widoczne w śladzie stderr
//    `gpu3d: trace: input #<n> from "<okno>" accepted|rejected` (CIV_GPU3D_TRACE, mod.rs accept_input).

/** Skrypt WebDriver (execute/sync) czytający licznik nadawcy input.js w webview map3d. */
export const READ_INPUT_STATS = 'return window.civMap3dInput && typeof window.civMap3dInput.stats==="function"'
  + '?window.civMap3dInput.stats():null';

/** Odczyt licznika JS z obiektu okna (to samo co READ_INPUT_STATS, dla testów). */
export function readInputStats(win) {
  const api = win && win.civMap3dInput;
  return api && typeof api.stats === 'function' ? api.stats() : null;
}

const TRACE_RE = /gpu3d: trace: input #(\d+) from "([^"]*)" (accepted|rejected)/;

/**
 * LoopStats z śladu stderr: najwyższy numer #n osobno dla accepted i rejected (n to bieżąca suma
 * danego rodzaju w LoopStats; ślad jest próbkowany: pierwsze 20, potem co 100, więc to dolna granica).
 */
export function parseLoopStatsTrace(text) {
  const out = { inputs_accepted: 0, inputs_rejected: 0, lines: 0, senders: {} };
  for (const line of String(text || '').split('\n')) {
    const m = TRACE_RE.exec(line);
    if (!m) continue;
    out.lines += 1;
    const n = Number(m[1]);
    const key = m[3] === 'accepted' ? 'inputs_accepted' : 'inputs_rejected';
    if (n > out[key]) out[key] = n;
    out.senders[m[2]] = (out.senders[m[2]] || 0) + 1;
  }
  return out;
}

/** Różnica liczników (po - przed), ujemne obcięte do 0. */
export function deltaStats(before, after) {
  const d = {};
  for (const k of Object.keys(after || {})) {
    if (typeof after[k] === 'number') d[k] = Math.max(0, after[k] - ((before && before[k]) || 0));
  }
  return d;
}

/**
 * Werdykt P2: wejście z input.js doszło do pętli. Wymaga: JS sent>0 i err==0 w trakcie gestów,
 * Rust inputs_accepted wzrosło, obraz zmienił się po przeciągnięciu i kółku.
 */
export function p2Verdict({ jsDelta, rustDelta, dDrag, dWheel }) {
  const reasons = [];
  if (!jsDelta) reasons.push('brak civMap3dInput.stats() (input.js nie załadowany)');
  else {
    if (!(jsDelta.sent > 0)) reasons.push('input.js nie wysłał gpu3d_input (sent=0)');
    if (jsDelta.err > 0) reasons.push(`gpu3d_input z błędem (err=${jsDelta.err})`);
  }
  if (!rustDelta) reasons.push('brak śladu LoopStats na stderr (CIV_GPU3D_TRACE?)');
  else if (!(rustDelta.inputs_accepted > 0)) reasons.push('LoopStats.inputs_accepted bez wzrostu');
  if (!(dDrag > 0)) reasons.push('obraz bez zmiany po przeciągnięciu');
  if (!(dWheel > 0)) reasons.push('obraz bez zmiany po kółku');
  return { pass: reasons.length === 0, reasons };
}

/** Kolejność preferencji lekkich menedżerów okien pod Xvfb (pierwszy dostępny wygrywa). */
export const WM_CANDIDATES = ['openbox', 'matchbox-window-manager', 'fluxbox', 'icewm', 'twm'];

/** Wybór WM: `available` = lista nazw obecnych w PATH; CIV_HARNESS_WM wymusza nazwę lub "none". */
export function pickWindowManager(available, forced) {
  if (forced === 'none') return { wm: null, message: 'WM wyłączony (CIV_HARNESS_WM=none): pomiar fokusu pominięty' };
  if (forced) {
    return available.includes(forced)
      ? { wm: forced, message: 'WM: ' + forced }
      : { wm: null, message: `WM ${forced} niedostępny w PATH: pomiar fokusu pominięty (NIE_ZMIERZONO)` };
  }
  const wm = WM_CANDIDATES.find(w => available.includes(w)) || null;
  return wm ? { wm, message: 'WM: ' + wm }
    : { wm: null, message: `brak menedżera okien (${WM_CANDIDATES.join(', ')}); zainstaluj np. `
      + '`apt-get install -y openbox` — pomiar fokusu pominięty (NIE_ZMIERZONO)' };
}

/**
 * Werdykt P1. Fokus liczy się tylko z WM; bez WM `focus` = 'NIE_ZMIERZONO' i nie obniża pass
 * (próba #3: Xvfb bez WM zawsze daje focused=false).
 */
export function p1Verdict({ a2d, a3d, afterClose, wm }) {
  const base = !!(a2d && a2d.x && !a2d.x.mapped && a2d.t && a2d.t.view === '2d'
    && a3d && a3d.x && a3d.x.mapped && a3d.t && a3d.t.view === '3d'
    && afterClose && afterClose.map3d && !afterClose.map3d.mapped && afterClose.toggle
    && afterClose.toggle.view === '2d' && Array.isArray(afterClose.events) && afterClose.events.includes('2d'));
  const focus = wm ? !!(a3d && a3d.x && a3d.x.focused) : 'NIE_ZMIERZONO';
  return { pass: base && focus !== false, base, focus };
}
