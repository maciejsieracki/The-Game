// PNG text divergences for the repin harnesses (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, B2).
// After K4 (k4DomText) the DOM matches, but the PNG of the port shows the port text where the web shows the web text
// (`smpl-prebattle-bitwa-z-murem` in i18n-web-divergence.json). The list is explicit, as PIX_PLURAL_TEXT in run-repin-ui2c.mjs:
// a listed scene must have DIFFERENT PNGs (the entry is still needed); an entry whose PNGs are already equal is stale
// and counts as a difference. An unlisted scene must have EQUAL PNGs.

export const PIX_TEXT_DIVERGENCE = new Map([
  ['siege-m7-g40-s0.08@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
  ['siege-m0-g0-snull@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
  ['siege-m0-g40-s0.08@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
]);

/**
 * True when one web/port PNG pair counts as a difference.
 * @param {string} key scene key, e.g. `siege-m0-g0-snull@360x640`
 * @param {boolean} equal true when the web PNG and the port PNG are byte-identical
 * @param {Map<string, string>} listed scene keys with a listed text divergence
 */
export function pixCountsAsDiff(key, equal, listed = PIX_TEXT_DIVERGENCE) {
  const divergence = listed.get(key);
  return divergence === undefined ? !equal : equal;
}
