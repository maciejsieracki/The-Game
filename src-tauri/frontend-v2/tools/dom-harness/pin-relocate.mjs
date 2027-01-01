/**
 * pin-relocate.mjs — locate pin ranges by content instead of by line number.
 *
 * Line numbers (a..b) are recorded for one web pin. Another pin of the same function has the same
 * code, shifted by some lines (e.g. 9b019a7d -> 07d2fbd72: buildPracaDetailCard 5040 -> 5129).
 * The range start is therefore searched by its literal, which must occur exactly once in the file.
 * If the literal still sits on the recorded line, the range is unchanged (backward compatible).
 * The range length must be preserved: the end line b, shifted by the same delta, must still hold
 * the end marker (default '}'). A changed length means a changed function: a red check, never a
 * silently fitted range.
 *
 * Anchors (line numbers inside a relocated range) are shifted by that range's delta.
 */

/** 1-based line numbers of the lines that contain the literal. */
const linesContaining = (lines, literal) => {
  const out = [];
  lines.forEach((l, i) => { if (l.includes(literal)) out.push(i + 1); });
  return out;
};

/**
 * @param {string[]} lines  lines of the pin file
 * @param {number} a        recorded start line
 * @param {number} b        recorded end line
 * @param {string} start    start literal (e.g. 'function renderPodzialPracy(')
 * @param {string} end      exact content of the end line (default '}')
 * @returns {{a:number, b:number, origA:number, origB:number, delta:number, okStart:boolean, okEnd:boolean}}
 */
export function relocateRange(lines, a, b, start, end = '}') {
  // Literal must occur exactly once in the pin, also when it sits on the recorded line (duplicate = ambiguous).
  const c = linesContaining(lines, start);
  if (c.length !== 1) return { a, b, origA: a, origB: b, delta: 0, okStart: false, okEnd: false };
  const a2 = c[0];
  const delta = a2 - a;
  const b2 = b + delta;
  return { a: a2, b: b2, origA: a, origB: b, delta, okStart: true, okEnd: lines[b2 - 1] === end };
}

/**
 * Anchor shift: an anchor inside a recorded range [origA, origB] takes that range's delta; otherwise 0.
 * @param {number} line  anchor line in the recorded pin
 * @param {Array<{origA:number, origB:number, delta:number}>} ranges relocated ranges
 * @returns {number} anchor line in this pin
 */
export function anchorLine(line, ranges) {
  const r = ranges.find((x) => line >= x.origA && line <= x.origB);
  return r ? line + r.delta : line;
}
