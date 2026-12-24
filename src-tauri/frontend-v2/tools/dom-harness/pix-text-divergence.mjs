// PNG text divergences for the repin harnesses (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, B2).
// After K4 (k4DomText) the DOM matches, but the PNG of the port shows the port text where the web shows the web text
// (`smpl-prebattle-bitwa-z-murem` in i18n-web-divergence.json). The map below only LABELS such scenes.
// Every web/port PNG pair with different bytes is observed and must be matched by a PIX entry of the baseline
// (expected-repin-ui3b-diffs.json, category PIX_TEXT_DIVERGENCE), pinned by the SHA-256 of both PNGs. A change of
// those PNGs therefore fails the run, and an entry whose PNGs became equal is stale and fails the run as well.

export const PIX_TEXT_DIVERGENCE = new Map([
  ['siege-m7-g40-s0.08@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
  ['siege-m0-g0-snull@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
  ['siege-m0-g40-s0.08@360x640', 'smpl-prebattle-bitwa-z-murem (360×640, narrower layout)'],
]);

/**
 * True when one web/port PNG pair is observed as a difference (it must then be matched by the baseline).
 * @param {boolean} equal true when the web PNG and the port PNG are byte-identical
 */
export function pixCountsAsDiff(equal) {
  return !equal;
}
