// Web pin label for run.mjs (fix for Evaluator objection no. 2).
//
// The label is NOT a literal: it is `--pin-label`, and when it is not given, the pin directory name (`--pin-dir`).
// The label goes to the summary (`dom-harness: pin=…`), to the `pin` field in the JSON and to the directory contentHash
// (`harness-pin-<label>`), so a result for pin 07d2fbd72 no longer says "edb8fb56".

import { basename, resolve } from 'node:path';

/** @param {{pinLabel?: string, pinDir: string}} opts */
export function pinLabelOf({ pinLabel, pinDir }) {
  const fromArg = typeof pinLabel === 'string' ? pinLabel.trim() : '';
  if (fromArg !== '') return fromArg;
  const name = basename(resolve(pinDir));
  return name !== '' ? name : 'pin';
}
