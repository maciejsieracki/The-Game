/**
 * Kill-switch generowania rzek w mapgen.
 * FALA 174 — domyślnie główne + średnie (gen phase main+medium + render stage 2).
 * Tylko główne: ?riverGenPhase=main&riverStage=1 · pełny tor: ?riverGenPhase=all&riverStage=5.
 * Wyłączenie gen: ?riverGen=0 lub localStorage civ-river-gen=0.
 * Render: getRiverRenderStage() w scene.ts (osobny przełącznik).
 */

export const RIVER_GEN_STORAGE_KEY = 'civ-river-gen';
export const RIVER_GEN_PHASE_STORAGE_KEY = 'civ-river-gen-phase';

export type RiverGenPhase = 'main' | 'main+medium' | 'all';

let _override: boolean | null = null;
let _phaseOverride: RiverGenPhase | null = null;

/** Worker nie ma localStorage — main thread przekazuje wartość przed startem. */
export function setRiverGenEnabledOverride(enabled: boolean | null): void {
  _override = enabled;
}

export function setRiverGenPhaseOverride(phase: RiverGenPhase | null): void {
  _phaseOverride = phase;
}

function parse01(raw: string | null): boolean | null {
  if (raw === '0' || raw === 'false') return false;
  if (raw === '1' || raw === 'true') return true;
  return null;
}

function parsePhase(raw: string | null): RiverGenPhase | null {
  if (raw === 'main' || raw === 'main+medium' || raw === 'all') return raw;
  return null;
}

/** Czy mapgen ma generować rzeki (ścieżki + oznaczenia hex). */
export function getRiverGenEnabled(): boolean {
  if (_override !== null) return _override;

  if (typeof location !== 'undefined') {
    const fromUrl = parse01(new URLSearchParams(location.search).get('riverGen'));
    if (fromUrl !== null) return fromUrl;
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const fromStore = parse01(localStorage.getItem(RIVER_GEN_STORAGE_KEY));
      if (fromStore !== null) return fromStore;
    }
  } catch { /* private mode / worker */ }

  return true;
}

/** Etap generacji: main = tylko główne · main+medium = główne+średnie · all = pełny tor. */
export function getRiverGenPhase(): RiverGenPhase {
  if (_phaseOverride !== null) return _phaseOverride;

  if (typeof location !== 'undefined') {
    const fromUrl = parsePhase(new URLSearchParams(location.search).get('riverGenPhase'));
    if (fromUrl !== null) return fromUrl;
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const fromStore = parsePhase(localStorage.getItem(RIVER_GEN_PHASE_STORAGE_KEY));
      if (fromStore !== null) return fromStore;
    }
  } catch { /* private mode / worker */ }

  // FALA 174 — główne + średnie (bez krótkich/dekoracyjnych); pełny tor: ?riverGenPhase=all.
  return 'main+medium';
}

export function isRiverGenMainOnly(): boolean {
  return getRiverGenPhase() === 'main';
}

/** Pełny tor: krótkie dopływy + dekoracyjne tributary (etap 3+). */
export function isRiverGenFull(): boolean {
  return getRiverGenPhase() === 'all';
}

/**
 * RIVERS3B seria 2 (decyzja właściciela 37A/40A, 2026-11-28): tryb „drzewo” — rzeki jako drzewa
 * (główna → ≥4 średnie → ≥4 małe na średnią). Wyłącznik testowy służy mutacji czerwonej testu
 * proporcji (stary generator MUSI łamać proporcję 1:4:16).
 */
let _treeOverride: boolean | null = null;

export function setRiverTreeModeOverride(enabled: boolean | null): void {
  _treeOverride = enabled;
}

export function isRiverTreeMode(): boolean {
  if (_treeOverride !== null) return _treeOverride;
  return true;
}

/**
 * Q47=B (decyzja właściciela 2026-12-03, ECHO „Q40C-LARGE-MASS-DECISION-Q47 - b”): na lądach
 * od 57 pól wzwyż dokładane są dodatkowe krótkie rzeki do morza (poza hierarchią 1:4:16).
 * Wyłącznik służy pomiarowi bazy (wyłączony = jak przed Q47=B) i mutacji testu.
 */
let _coastStreamsLargeOverride: boolean | null = null;

export function setRiverCoastStreamsLargeOverride(enabled: boolean | null): void {
  _coastStreamsLargeOverride = enabled;
}

export function isRiverCoastStreamsLarge(): boolean {
  if (_coastStreamsLargeOverride !== null) return _coastStreamsLargeOverride;
  return true;
}

/**
 * Q55=C z modyfikacją (decyzja właściciela 2026-12-04): od tej wielkości lądu (hexy) wraca pełny
 * układ drzewa rzek (główne/średnie/dopływy); poniżej zostają tylko krótkie samodzielne rzeki do morza.
 * Domyślnie 57 = stan sprzed zmiany (Q40=C). Nadpisanie służy wyłącznie pomiarowi progu.
 */
export const RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57;
let _treeMinMassOverride: number | null = null;

export function setRiverTreeMinMassOverride(mass: number | null): void {
  _treeMinMassOverride = mass;
}

export function riverTreeMinMass(): number {
  if (_treeMinMassOverride !== null) return _treeMinMassOverride;
  return RIVER_TREE_FULL_MIN_MASS_DEFAULT;
}
