/**
 * port-web-diff.mjs — wspólna definicja różnicy port − web dla bramek REPIN (R-CLAUDE-D5-I18N-MANIFEST-2-20261223, nit 3
 * z Final Control r4). Używają jej `verify-repin-r4-exclusions.mjs` i `verify-repin-ui3-copies.mjs`; nie wolno mieć dwóch
 * kopii tej logiki, bo rozjadą się po pierwszej zmianie.
 *
 *   portMinusWeb(port, web)  → lista [znak, linia]: wielozbiór linii port − web, każda linia tyle razy, ile wynosi |różnica|
 *                              ('+' = więcej w porcie, '−' = więcej w webie). Kolejność nieistotna (porównanie po sortowaniu).
 *   signedLineDelta(port, web) → Map linia → różnica liczby wystąpień (port − web), bez zer.
 *   signedSum(entries)       → Map linia → suma znaków wpisów [znak, linia] (+1 / −1), bez zer.
 */

const count = (t) => {
  const m = new Map();
  for (const l of t.split('\n')) m.set(l, (m.get(l) ?? 0) + 1);
  return m;
};

const cleanZeros = (m) => {
  for (const [k, v] of m) if (v === 0) m.delete(k);
  return m;
};

export function signedLineDelta(portText, webText) {
  const p = count(portText);
  const w = count(webText);
  const out = new Map();
  for (const l of new Set([...p.keys(), ...w.keys()])) out.set(l, (p.get(l) ?? 0) - (w.get(l) ?? 0));
  return cleanZeros(out);
}

export function portMinusWeb(portText, webText) {
  const out = [];
  for (const [l, d] of signedLineDelta(portText, webText)) {
    for (let i = 0; i < Math.abs(d); i++) out.push([d > 0 ? '+' : '−', l]);
  }
  return out;
}

export function signedSum(entries) {
  const m = new Map();
  for (const [s, l] of entries) m.set(l, (m.get(l) ?? 0) + (s === '+' ? 1 : -1));
  return cleanZeros(m);
}
