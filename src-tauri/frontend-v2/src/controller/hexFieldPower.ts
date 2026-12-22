/**
 * controller/hexFieldPower.ts — żywy konsument `fetchFieldPower` (R-CLAUDE-FIELD-POWER-C-20261221).
 *
 * Po zaznaczeniu heksa z jednostkami front pyta silnik o Moc pola WSZYSTKICH jednostek heksa jednym wywołaniem
 * `get_field_power` (id ze `frame.units`) i oddaje wynik panelowi kafla. Pusty heks = zero wywołań. Błąd mostu
 * (odrzucenie silnika, zły kontrakt) = stan `error` z komunikatem i błędem źródłowym (panel tłumaczy go przy
 * rysowaniu), nigdy wyjątek ani ciche zero.
 * Bez logiki gry: moc liczy Rust.
 */
import type { HexFieldPowerState } from '../ui/hexInfoPanel.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';
import { fetchFieldPower, fieldPowerOf, type FieldPowerDeps } from './fieldPower.ts';
import type { FieldPowerDto } from '../viewmodel/types.ts';

/** Id jednostek stojących na heksie (kolejność ramki, bez duplikatów i wartości nieliczbowych). */
export function unitIdsOnHex(frame: { units?: unknown } | null | undefined, hex: MapCoord): number[] {
  const units: unknown[] = Array.isArray(frame?.units) ? frame.units : [];
  const ids: number[] = [];
  for (const u of units) {
    if (typeof u !== 'object' || u === null) continue;
    const rec = u as Record<string, unknown>;
    const at = rec.hex;
    const onHex = typeof at === 'object' && at !== null && (at as Record<string, unknown>).q === hex.q && (at as Record<string, unknown>).r === hex.r;
    if (onHex && typeof rec.id === 'number' && Number.isSafeInteger(rec.id) && rec.id >= 0 && !ids.includes(rec.id)) ids.push(rec.id);
  }
  return ids;
}

/** `null` = nic do pobrania (pusty heks, bez wywołania); inaczej `ok` albo `error`. */
export async function loadHexFieldPower(deps: FieldPowerDeps, unitIds: readonly number[]): Promise<HexFieldPowerState | null> {
  if (unitIds.length === 0) return null;
  try {
    const query = await fetchFieldPower(deps, unitIds);
    const byUnit = new Map<number, FieldPowerDto>();
    for (const id of unitIds) byUnit.set(id, fieldPowerOf(query, id));
    return { status: 'ok', byUnit };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : String(error), error };
  }
}
