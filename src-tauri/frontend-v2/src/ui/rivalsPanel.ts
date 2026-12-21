/**
 * ui/rivalsPanel.ts — lista rywali AI i miast-państw po założeniu miasta (R-CLAUDE-SESJA-AI-B2-B-20261221).
 *
 * Web (pin `07d2fbd72`): rejestr AI = `aiOwnerCivMap` + `ownerDisplayName` (`main.ts:10936-10943`);
 * miasta-państwa klastra gracza = `simplifiedDiplomacyOwners` / `pendingSameTypeRivalOwnerIds`; kolor
 * proporczyka = `kolorHex` cywilizacji z katalogu (`diploUiSkin.ts`). Rust oddaje to w DTO:
 * `startPlan.aiOwners` (ownerId, civId, displayName), `startPlan.simplifiedDiplomacyOwners`,
 * `startPlan.pendingSameTypeRivalOwnerIds` oraz `cities[]` (ownerId, name, position).
 * Moduł jest wyłącznie widokiem: nic nie liczy poza grupowaniem miast po właścicielu.
 */
import { safeKolorHex } from './kolorHex.ts';

export interface RivalsState {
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
export function buildRivalRows(state: RivalsState | null | undefined, colors: ReadonlyMap<string, string>): RivalRow[] {
  const plan = state?.startPlan;
  if (!plan) return [];
  const cityStates = new Set([...ownerIds(plan.simplifiedDiplomacyOwners), ...ownerIds(plan.pendingSameTypeRivalOwnerIds)]);
  const rows = new Map<number, RivalRow>();
  const ensure = (ownerId: number, name: string, civId: string | null): RivalRow => {
    const existing = rows.get(ownerId);
    if (existing) return existing;
    const row: RivalRow = {
      ownerId,
      name,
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
    const name = typeof entry.displayName === 'string' && entry.displayName ? entry.displayName : (civId ?? `Gracz ${entry.ownerId}`);
    ensure(entry.ownerId, name, civId);
  }
  for (const ownerId of cityStates) ensure(ownerId, `Miasto-państwo ${ownerId}`, null);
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
): HTMLElement | null {
  const rows = buildRivalRows(state, colors);
  if (rows.length === 0) return null;
  const section = doc.createElement('section');
  section.dataset.role = 'rivals';
  const heading = doc.createElement('h2');
  const aiCount = rows.filter((r) => r.kind === 'ai').length;
  heading.textContent = `Rywale AI (${aiCount}) i miasta-państwa (${rows.length - aiCount})`;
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
    const kind = row.kind === 'ai' ? 'rywal AI' : 'miasto-państwo';
    const cities = row.cityNames.length > 0 ? `miasta: ${row.cityNames.join(', ')}` : 'jeszcze bez miast';
    item.append(swatch, doc.createTextNode(` ${row.name} — ${kind}, ${cities}`));
    list.append(item);
  }
  section.append(list);
  return section;
}
