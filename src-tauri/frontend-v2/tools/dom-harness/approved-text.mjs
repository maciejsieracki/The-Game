// Approved text divergences from the web for the DOM harness (run.mjs).
//
// Source: registry tools/i18n-web-divergence.json (owner decisions). We take only pl entries where
// webValue !== value. Approval works on the JSON string form (the same form that `ser`/`canon`
// in run.mjs write for DOM node texts and string values), so a double quote in the text is `\"` there
// on both sides and matches the same way in the `JSON:` branch as in the `HTML:` branch.
//
// Approval is strict: a difference is approved only when, after replacing occurrences of webValue (pin side)
// and value (v2 side), both sides are identical. Another difference in the same string is NOT approved.
// Limitation: matching is literal (substring), not semantic; an entry approves every string containing
// exactly that text, so the registry must have entries with sufficiently complete text.

import { readFileSync } from 'node:fs';

/** Pairs {web, v2} in JSON form (without the outer quotes), from pl entries with a different webValue and value. */
export function approvedTextPairs(entries) {
  return entries
    .filter((e) => e.lang === 'pl' && typeof e.webValue === 'string' && typeof e.value === 'string' && e.webValue !== e.value)
    .map((e) => ({ web: JSON.stringify(e.webValue).slice(1, -1), v2: JSON.stringify(e.value).slice(1, -1) }));
}

/** Czyta rejestr z pliku i zwraca pary `approvedTextPairs`. */
export function loadApprovedTextPairs(registryPath) {
  return approvedTextPairs(JSON.parse(readFileSync(registryPath, 'utf8')).entries);
}

/** True when the difference a !== b is fully explained by one approved pair. */
export function isApprovedText(a, b, pairs) {
  return pairs.some(({ web, v2 }) => a.includes(web) && b.includes(v2)
    && a.split(web).join('\u0000') === b.split(v2).join('\u0000'));
}
