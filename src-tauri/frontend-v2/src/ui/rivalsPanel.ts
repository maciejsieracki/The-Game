/**
 * ui/rivalsPanel.ts — lista rywali AI i miast-państw po założeniu miasta (R-CLAUDE-SESJA-AI-B2-B-20261221).
 *
 * Web (pin `07d2fbd72`): rejestr AI = `aiOwnerCivMap` + `ownerDisplayName` (`main.ts:10936-10943`);
 * miasta-państwa klastra gracza = `simplifiedDiplomacyOwners` / `pendingSameTypeRivalOwnerIds`; kolor
 * proporczyka = `kolorHex` cywilizacji z katalogu (`diploUiSkin.ts`). Rust oddaje to w DTO:
 * `startPlan.aiOwners` (ownerId, civId, displayName), `startPlan.simplifiedDiplomacyOwners`,
 * `startPlan.pendingSameTypeRivalOwnerIds` oraz `cities[]` (ownerId, name, position).
 * Etykiety właścicieli (`state.ownerLabels`, = web `ownerDiploLabel` `main.ts:10500`, np.
 * „Sparta · Grecy · miasto-państwo”) liczy silnik; front używa `label` 1:1, bez doklejania sufiksu.
 * Moduł jest wyłącznie widokiem: nic nie liczy poza grupowaniem miast po właścicielu.
 * Texts are `rivals-*` keys of `locales/<lang>/session.ftl` through the injected `t()`; names and labels come from Rust.
 */
import type { Translate } from './hexTileYieldSection.ts';
import { safeKolorHex } from './kolorHex.ts';

export interface RivalsState {
  ownerLabels?: ReadonlyArray<{ ownerId?: unknown; baseName?: unknown; label?: unknown; isCityState?: unknown }> | null;
  cities?: ReadonlyArray<{ ownerId?: unknown; name?: unknown }> | null;
  startPlan?: {
    aiOwners?: ReadonlyArray<{ ownerId?: unknown; civId?: unknown; displayName?: unknown }> | null;
    simplifiedDiplomacyOwners?: ReadonlyArray<unknown> | null;
    pendingSameTypeRivalOwnerIds?: ReadonlyArray<unknown> | null;
  } | null;
}

export interface RivalRow {
  ownerId: number;
  name: string;
  kind: 'ai' | 'city-state';
  civId: string | null;
  color: string | undefined;
  cityNames: string[];
  /** True when `name` is the engine-provided label (already contains the city-state suffix). */
  fromLabel: boolean;
}

export interface OwnerLabel {
  label: string;
  isCityState: boolean;
}

const MAX_LABEL_LENGTH = 120;

/** Runtime validation of `state.ownerLabels`: drops malformed entries, first entry per owner wins. */
export function ownerLabelsFromState(raw: unknown): Map<number, OwnerLabel> {
  const out = new Map<number, OwnerLabel>();
  if (!Array.isArray(raw)) return out;
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue;
    const row = entry as Record<string, unknown>;
    const ownerId = row['ownerId'];
    const label = row['label'];
    if (typeof ownerId !== 'number' || !Number.isInteger(ownerId) || out.has(ownerId)) continue;
    if (typeof label !== 'string') continue;
    const text = label.trim();
    if (!text || text.length > MAX_LABEL_LENGTH) continue;
    out.set(ownerId, { label: text, isCityState: row['isCityState'] === true });
  }
  return out;
}

/** Mapa `ikonaId`/nazwa cywilizacji → bezpieczny `kolorHex` z katalogu Rust (`civs.cywilizacje`). */
export function civColorsFromCatalog(civs: unknown): Map<string, string> {
  const colors = new Map<string, string>();
  const list = (civs as { cywilizacje?: unknown } | null | undefined)?.cywilizacje;
  if (!Array.isArray(list)) return colors;
  for (const raw of list) {
    if (raw === null || typeof raw !== 'object') continue;
    const row = raw as Record<string, unknown>;
    const color = safeKolorHex(typeof row['kolorHex'] === 'string' ? row['kolorHex'] : undefined);
    if (!color) continue;
    for (const key of [row['ikonaId'], row['Cywilizacja']]) {
      if (typeof key === 'string' && key && !colors.has(key)) colors.set(key, color);
    }
  }
  return colors;
}

function ownerIds(values: ReadonlyArray<unknown> | null | undefined): number[] {
  return (values ?? []).filter((v): v is number => typeof v === 'number' && Number.isInteger(v));
}

/** Wiersze rywali: rejestr AI + miasta-państwa, bez duplikatów, w kolejności rejestru. */
export function buildRivalRows(state: RivalsState | null | undefined, colors: ReadonlyMap<string, string>, t: Translate): RivalRow[] {
  const plan = state?.startPlan;
  if (!plan) return [];
  const labels = ownerLabelsFromState(state?.ownerLabels);
  const cityStates = new Set([...ownerIds(plan.simplifiedDiplomacyOwners), ...ownerIds(plan.pendingSameTypeRivalOwnerIds)]);
  for (const [ownerId, entry] of labels) if (entry.isCityState) cityStates.add(ownerId);
  const rows = new Map<number, RivalRow>();
  const ensure = (ownerId: number, name: string, civId: string | null): RivalRow => {
    const existing = rows.get(ownerId);
    if (existing) return existing;
    const labelled = labels.get(ownerId);
    const row: RivalRow = {
      ownerId,
      name: labelled ? labelled.label : name,
      fromLabel: labelled !== undefined,
      kind: cityStates.has(ownerId) ? 'city-state' : 'ai',
      civId,
      color: civId ? colors.get(civId) : undefined,
      cityNames: [],
    };
    rows.set(ownerId, row);
    return row;
  };
  for (const entry of plan.aiOwners ?? []) {
    if (typeof entry.ownerId !== 'number' || !Number.isInteger(entry.ownerId)) continue;
    const civId = typeof entry.civId === 'string' && entry.civId ? entry.civId : null;
    const name = typeof entry.displayName === 'string' && entry.displayName ? entry.displayName : (civId ?? t('rivals-player-fallback', { id: String(entry.ownerId) }));
    ensure(entry.ownerId, name, civId);
  }
  for (const ownerId of cityStates) ensure(ownerId, t('rivals-city-state-fallback', { id: String(ownerId) }), null);
  for (const city of state?.cities ?? []) {
    if (typeof city.ownerId !== 'number') continue;
    const row = rows.get(city.ownerId);
    if (row && typeof city.name === 'string' && city.name) row.cityNames.push(city.name);
  }
  return [...rows.values()];
}

/** Sekcja z listą rywali; `null`, gdy sesja nie ma żadnych rywali. */
export function renderRivalsPanel(
  doc: Document,
  state: RivalsState | null | undefined,
  colors: ReadonlyMap<string, string>,
  t: Translate,
): HTMLElement | null {
  const rows = buildRivalRows(state, colors, t);
  if (rows.length === 0) return null;
  const section = doc.createElement('section');
  section.dataset.role = 'rivals';
  const heading = doc.createElement('h2');
  const aiCount = rows.filter((r) => r.kind === 'ai').length;
  heading.textContent = t('rivals-title', { ai: String(aiCount), cityStates: String(rows.length - aiCount) });
  section.append(heading);
  const list = doc.createElement('ul');
  for (const row of rows) {
    const item = doc.createElement('li');
    item.dataset.ownerId = String(row.ownerId);
    item.dataset.kind = row.kind;
    const swatch = doc.createElement('span');
    swatch.dataset.role = 'rival-color';
    swatch.textContent = '■';
    if (row.color) swatch.style.color = row.color;
    const cities = row.cityNames.length > 0 ? t('rivals-cities', { names: row.cityNames.join(', ') }) : t('rivals-no-cities');
    // Engine label already carries the city-state suffix; the kind word is added only for AI rows
    // and for the unlabelled fallback, never twice.
    const kind = row.kind === 'ai' ? ` — ${t('rivals-kind-ai')}` : (row.fromLabel ? '' : ` — ${t('rivals-kind-city-state')}`);
    item.append(swatch, doc.createTextNode(` ${row.name}${kind}, ${cities}`));
    list.append(item);
  }
  section.append(list);
  return section;
}
