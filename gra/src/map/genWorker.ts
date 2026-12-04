/**
 * genWorker.ts — generacja mapy poza głównym wątkiem (DYSPOZYCJA-WYDAJNOSC C1).
 */
import { generujSwiat, type RozmiarSwiata, type GameMapWithStarts } from './generator';
import type { TypSwiata } from './gen-helpers';
import type { WorldGenOptions } from './newGameMapDefaults';
import {
  setRiverGenEnabledOverride,
  setRiverGenPhaseOverride,
  type RiverGenPhase,
} from './riverGenSwitch';

export type GenWorkerRequest = {
  type: 'generate';
  seed: number;
  rozmiar: RozmiarSwiata;
  typ: TypSwiata;
  genOpts?: WorldGenOptions;
  riverGenEnabled?: boolean;
  riverGenPhase?: RiverGenPhase;
  /** R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 r3: hashe faz generatora (tylko ?civTest=1). */
  diagPhases?: boolean;
};

export type GenWorkerResponse =
  | { type: 'progress'; faza: string; pct: number; phaseNum?: number; phaseTotal?: number }
  | { type: 'done'; map: GameMapWithStarts; phaseLog?: unknown[] }
  | { type: 'error'; message: string };

self.onmessage = (ev: MessageEvent<GenWorkerRequest>) => {
  const msg = ev.data;
  if (msg.type !== 'generate') return;
  try {
    const phaseLog: unknown[] = [];
    if (msg.diagPhases) {
      const fnv = (strs: string[]): number => { let h = 0x811c9dc5; for (const s of strs) for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
      (globalThis as { __mapPhaseHook?: unknown }).__mapPhaseHook = (k: string, hexes: Record<string, Record<string, unknown>>) => {
        const keys = Object.keys(hexes).sort();
        const row: Record<string, unknown> = { k, n: keys.length };
        for (const f of ['terenBazowy', 'nakladka', 'rzeka']) row[f] = fnv(keys.map((kk) => kk + ':' + JSON.stringify(hexes[kk]![f])));
        phaseLog.push(row);
      };
    }
    if (msg.diagPhases) {
      const fnv2 = (str: string): number => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
      (globalThis as { __riverTraceHook?: unknown }).__riverTraceHook = (label: string, randN: number, paths: unknown) => {
        phaseLog.push({ k: label, randN, rp: fnv2(JSON.stringify(paths)), nPaths: (paths as unknown[]).length });
      };
    }
    setRiverGenEnabledOverride(msg.riverGenEnabled ?? null);
    setRiverGenPhaseOverride(msg.riverGenPhase ?? null);
    const map = generujSwiat(msg.seed, msg.rozmiar, msg.typ, msg.genOpts, (faza, pct, phaseNum, phaseTotal) => {
      const out: GenWorkerResponse = { type: 'progress', faza, pct, phaseNum, phaseTotal };
      self.postMessage(out);
    });
    const done: GenWorkerResponse = { type: 'done', map, phaseLog: msg.diagPhases ? phaseLog : undefined };
    self.postMessage(done);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const out: GenWorkerResponse = { type: 'error', message };
    self.postMessage(out);
  }
};
