/**
 * png-evidence.mjs — PNG evidence of the repin harnesses (R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231).
 *
 * Only differing pairs are written. A web/port pair with equal bytes writes nothing; a pair with different bytes,
 * or with the port PNG missing, writes the web file and the port file it has. A run without differences therefore
 * leaves the directory absent, and the upload step of frontend-v2.yml finds no files (if-no-files-found: ignore).
 *
 * Size bound: at most MAX_PNG_EVIDENCE_PAIRS pairs and MAX_PNG_EVIDENCE_BYTES bytes per call. Pairs beyond the bound
 * are not written and are counted in `skipped`; the caller prints the count, so a truncated artifact is visible in the log.
 *
 * Names are sanitized to [\w.@-]; the caller passes the scenario key unchanged.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MAX_PNG_EVIDENCE_PAIRS = 40;
export const MAX_PNG_EVIDENCE_BYTES = 16 * 1024 * 1024;

/** @param {string} name @returns {string} file-name-safe form of a scenario key */
export function evidenceFileStem(name) {
  return name.replace(/[^\w.@-]+/g, '_');
}

/**
 * @param {string} dir target directory; created only when a file is written
 * @param {Array<{name: string, web?: Buffer, port?: Buffer}>} pairs one entry per scenario
 * @returns {{written: string[], skipped: number, bytes: number}} names of the scenarios written, pairs over the bound, bytes written
 */
export function writePngEvidence(dir, pairs) {
  const written = [];
  let skipped = 0;
  let bytes = 0;
  for (const { name, web, port } of pairs) {
    if (web === undefined && port === undefined) continue;
    const equal = web !== undefined && port !== undefined && Buffer.compare(web, port) === 0;
    if (equal) continue;
    const size = (web?.length ?? 0) + (port?.length ?? 0);
    if (written.length >= MAX_PNG_EVIDENCE_PAIRS || bytes + size > MAX_PNG_EVIDENCE_BYTES) {
      skipped++;
      continue;
    }
    mkdirSync(dir, { recursive: true });
    const stem = evidenceFileStem(name);
    if (web !== undefined) writeFileSync(join(dir, `web-${stem}.png`), web);
    if (port !== undefined) writeFileSync(join(dir, `port-${stem}.png`), port);
    written.push(name);
    bytes += size;
  }
  return { written, skipped, bytes };
}
