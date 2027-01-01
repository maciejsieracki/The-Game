// Etykieta pinu weba dla run.mjs (poprawka zarzutu Evaluatora nr 2).
//
// Etykieta NIE jest literałem: to `--pin-label`, a gdy go nie podano, nazwa katalogu pinu (`--pin-dir`).
// Etykieta trafia do podsumowania (`dom-harness: pin=…`), do pola `pin` w JSON i do contentHash katalogu
// (`harness-pin-<etykieta>`), więc wynik dla pinu 07d2fbd72 nie mówi już „edb8fb56”.

import { basename, resolve } from 'node:path';

/** @param {{pinLabel?: string, pinDir: string}} opts */
export function pinLabelOf({ pinLabel, pinDir }) {
  const fromArg = typeof pinLabel === 'string' ? pinLabel.trim() : '';
  if (fromArg !== '') return fromArg;
  const name = basename(resolve(pinDir));
  return name !== '' ? name : 'pin';
}
