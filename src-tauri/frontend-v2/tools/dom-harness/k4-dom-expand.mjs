// K4 in the DOM (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224): deliberate text divergences from the web listed in `i18n-web-divergence.json`
// (kinds "nazwa-z-kodu" and the other non-plural pl entries) are replaced in the port text by `webValue`, the same way as in
// run-repin-ui2e.mjs and the byte gates (i18n-overlay.mjs). Plural (number inflection) is handled separately
// by plural-variants.mjs; this function runs after it. Only the declared pairs are replaced.
import { readFileSync } from 'node:fs';
import { expandDivergence } from '../i18n-overlay.mjs';

/**
 * `{" "}` in Fluent source (the end of a value, e.g. the footer "Grupy …:{" "}") is a plain space in the rendered DOM. Divergence
 * entries are stored in Fluent source form, so before matching against the DOM we turn it into a space (B2, round 2:
 * a space at the end of a value is no longer an exception outside the divergence mechanism).
 */
const asRendered = (s) => s.replaceAll('{" "}', ' ');
// `domK4: false` (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, rounds 3-4): the entry stays in the divergence file (byte gates and the
// documentation of the web difference), but the text replacement is not applied in the DOM. Its value is the same text as the
// difficulty selector label (ng-level-easy), which the web and the port both show with the Polish diacritic; a global replacement
// changed the selector too and gave 16 false differences in run-repin-ui3b. run-repin-ui2e.mjs skips such entries the same way.
// The reason of the entry says where the difference is.
const BASE_ENTRIES = JSON.parse(readFileSync(new URL('../i18n-web-divergence.json', import.meta.url), 'utf8'))
  .entries.filter((e) => e.lang === 'pl' && e.kind !== 'plural' && e.domK4 !== false)
  .map((e) => ({ ...e, value: asRendered(e.value), webValue: asRendered(e.webValue) }));
/**
 * A text node in the harness DOM may serialise an ASCII `"` as `&quot;` (R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224: a value with a closing
 * ASCII quote, e.g. `„Indywidualne").`). Each value that holds `"` gets a second form with `&quot;`; markup attributes keep the raw form.
 */
// Why this does not add masking of other DOM nodes (R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224, Evaluator r1 pkt 7): only 2 of the 98 declared
// non-plural pl pairs hold an ASCII `"` in `value` (bmhd-p-praca-ulepszenia-reczny, edpl-grupy-wg-building-group). QUOTED_FORMS
// adds no new pair: it is the same declared pair with `"` written as `&quot;`, so it replaces text only where that declared
// value already matches. The raw form stays too: a global `"` -> `&quot;` replacement was measured to break 4 emp-group diffs
// (entries whose values sit inside HTML attributes), so the change is limited to the declared pairs.
const QUOTED_FORMS = BASE_ENTRIES.filter((e) => e.value.includes('"')).map((e) => ({
  ...e,
  value: e.value.replaceAll('"', '&quot;'),
  webValue: e.webValue.replaceAll('"', '&quot;'),
}));
const ENTRIES = [...BASE_ENTRIES, ...QUOTED_FORMS];

/** Port text after the declared divergences are replaced by `webValue` (Fluent variables match any text). */
export const k4DomText = (text) => expandDivergence(text, ENTRIES).out;

/**
 * Approval predicate for the DOM harnesses' `record()` (R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101, round 1, Evaluator pkt 1): a
 * difference counts as approved only when the port text with the declared pairs replaced by `webValue` equals the reference byte for
 * byte. Every harness uses this exported function, so a test of it covers the harness condition as well.
 */
export const isApprovedText = (pin, v2) => pin !== v2 && pin === k4DomText(v2);
