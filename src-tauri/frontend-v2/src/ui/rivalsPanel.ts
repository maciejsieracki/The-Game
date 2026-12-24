/**
 * ui/rivalsPanel.ts — lista rywali AI i miast-państw po założeniu miasta (R-CLAUDE-SESJA-AI-B2-B-20261221).
 *
 * Web (pin `07d2fbd72`): rejestr AI = `aiOwnerCivMap` + `ownerDisplayName` (`main.ts:10936-10943`);
 * miasta-państwa klastra gracza = `simplifiedDiplomacyOwners` / `pendingSameTypeRivalOwnerIds`; kolor
 * proporczyka = `kolorHex` cywilizacji z katalogu (`diploUiSkin.ts`). Rust oddaje to w DTO:
 * `startPlan.aiOwners` (ownerId, civId, displayName), `startPlan.simplifiedDiplomacyOwners`,
 * `startPlan.pendingSameTypeRivalOwnerIds` oraz `cities[]` (ownerId, name, position).
 * Owner labels (`state.ownerLabels`, = web `ownerDiploLabel` `main.ts:10500`, e.g.
 * „Sparta · Grecy · miasto-państwo”) are built by the engine. The front uses `label` 1:1 with no suffix appended,
 * except that the civilization part and the city-state suffix go through `localizeOwnerLabel` (round 4, Q2 of
 * R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224): data names (`data-civ-name-*`) and key `data-city-state`. City names and unknown parts stay.
 * Moduł jest wyłącznie widokiem: nic nie liczy poza grupowaniem miast po właścicielu.
 * Texts are `rivals-*` keys of `locales/<lang>/session.ftl` through the injected `t()`; names and labels come from Rust.
 */
import type { Translate } from './hexTileYieldSection.ts';
import type { TryTranslate } from './dataText.ts';
import { cityStateDisplay, civNameDisplay } from './engineTextKeys.ts';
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
/** Separator between the parts of an engine-built label (display-names-params.json `separator`: U+00B7 with spaces). */
const LABEL_SEPARATOR = ' \u00b7 ';
/** City-state suffix in an engine label (display-names-params.json `etykieta_miasto_panstwo`, PL value). */
const CITY_STATE_SUFFIX_PL = 'miasto-państwo';
/** No data translation: engine values are shown unchanged (the default when no tryT is passed). */
const NO_DATA_TRANSLATION: TryTranslate = () => undefined;

/**
 * Owner label in the UI language (round 4, Q2). The engine's parts are split on LABEL_SEPARATOR: a civilization part
 * is translated with civNameDisplay (same key as the wizard); the last part, when it is the city-state suffix and
 * `isCityState` is set, goes through cityStateDisplay (key `data-city-state`). The owner's city names (`cityNames`) and any
 * unknown part stay unchanged. Part order and case are kept; in PL there are no such keys, so the result equals the engine label.
 */
export function localizeOwnerLabel(
  label: string,
  isCityState: boolean,
  cityNames: ReadonlyArray<string>,
  tryT: TryTranslate,
): string {
  const parts = label.split(LABEL_SEPARATOR);
  const last = parts.length - 1;
  return parts
    .map((part, index) => {
      if (cityNames.includes(part)) return part;
      if (isCityState && index > 0 && index === last && part === CITY_STATE_SUFFIX_PL) return cityStateDisplay(tryT, part);
      return civNameDisplay(tryT, part);
    })
    .join(LABEL_SEPARATOR);
}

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
export function buildRivalRows(
  state: RivalsState | null | undefined,
  colors: ReadonlyMap<string, string>,
  t: Translate,
  tryT: TryTranslate = NO_DATA_TRANSLATION,
): RivalRow[] {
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
    const name = typeof entry.displayName === 'string' && entry.displayName
      ? localizeOwnerLabel(entry.displayName, false, [], tryT)
      : (civId ?? t('rivals-player-fallback', { id: String(entry.ownerId) }));
    ensure(entry.ownerId, name, civId);
  }
  for (const ownerId of cityStates) ensure(ownerId, t('rivals-city-state-fallback', { id: String(ownerId) }), null);
  for (const city of state?.cities ?? []) {
    if (typeof city.ownerId !== 'number') continue;
    const row = rows.get(city.ownerId);
    if (row && typeof city.name === 'string' && city.name) row.cityNames.push(city.name);
  }
  // Engine labels are translated here, after the city names are known, so a city name is never translated.
  return [...rows.values()].map((row) => {
    const labelled = labels.get(row.ownerId);
    return labelled ? { ...row, name: localizeOwnerLabel(labelled.label, labelled.isCityState, row.cityNames, tryT) } : row;
  });
}

/** Sekcja z listą rywali; `null`, gdy sesja nie ma żadnych rywali. */
export function renderRivalsPanel(
  doc: Document,
  state: RivalsState | null | undefined,
  colors: ReadonlyMap<string, string>,
  t: Translate,
  tryT: TryTranslate = NO_DATA_TRANSLATION,
): HTMLElement | null {
  const rows = buildRivalRows(state, colors, t, tryT);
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
