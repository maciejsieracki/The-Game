// Zatwierdzone odstępstwa tekstu od weba dla harnessu DOM (run.mjs).
//
// Źródło: rejestr tools/i18n-web-divergence.json (decyzje właściciela). Bierzemy tylko wpisy pl, w których
// webValue !== value. Zwolnienie różnicy działa na postaci JSON stringa (ta sama postać, którą `ser`/`canon`
// w run.mjs zapisują dla tekstów węzłów DOM i wartości string), więc cudzysłów w tekście jest tam `\"`
// po obu stronach i dopasowuje się tak samo w gałęzi `JSON:` jak w gałęzi `HTML:`.
//
// Zwolnienie jest ścisłe: różnica jest zwolniona, tylko gdy po podmianie wystąpień webValue (strona pin)
// i value (strona v2) obie strony są identyczne. Inna różnica w tym samym stringu NIE jest zwalniana.
// Ograniczenie: dopasowanie jest dosłowne (substring), nie semantyczne; wpis zwalnia każdy string zawierający
// dokładnie ten tekst, więc rejestr musi mieć wpisy o dostatecznie pełnym tekście.

import { readFileSync } from 'node:fs';

/** Pary {web, v2} w postaci JSON (bez zewnętrznych cudzysłowów), z wpisów pl o różnym webValue i value. */
export function approvedTextPairs(entries) {
  return entries
    .filter((e) => e.lang === 'pl' && typeof e.webValue === 'string' && typeof e.value === 'string' && e.webValue !== e.value)
    .map((e) => ({ web: JSON.stringify(e.webValue).slice(1, -1), v2: JSON.stringify(e.value).slice(1, -1) }));
}

/** Czyta rejestr z pliku i zwraca pary `approvedTextPairs`. */
export function loadApprovedTextPairs(registryPath) {
  return approvedTextPairs(JSON.parse(readFileSync(registryPath, 'utf8')).entries);
}

/** Prawda, gdy różnica a !== b jest w całości wyjaśniona jedną parą zatwierdzoną. */
export function isApprovedText(a, b, pairs) {
  return pairs.some(({ web, v2 }) => a.includes(web) && b.includes(v2)
    && a.split(web).join('\u0000') === b.split(v2).join('\u0000'));
}
