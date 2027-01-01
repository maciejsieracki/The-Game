// Etykieta pinu weba dla run.mjs (poprawka zarzutu Evaluatora nr 2).
//
// The label is NOT a literal: it is `--pin-label`, and when it is not given, the pin directory name (`--pin-dir`).
// Etykieta trafia do podsumowania (`dom-harness: pin=…`), do pola `pin` w JSON i do contentHash katalogu
// (`harness-pin-<label>`), so a result for pin 07d2fbd72 no longer says "edb8fb56".

import { basename, resolve } from 'node:path';

/** @param {{pinLabel?: string, pinDir: string}} opts */
export function pinLabelOf({ pinLabel, pinDir }) {
  const fromArg = typeof pinLabel === 'string' ? pinLabel.trim() : '';
  if (fromArg !== '') return fromArg;
  const name = basename(resolve(pinDir));
  return name !== '' ? name : 'pin';
}
