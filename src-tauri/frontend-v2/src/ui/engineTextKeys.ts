/**
 * R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (round 3, P2): translation keys for engine (Rust) texts that the
 * new-game wizard DTOs return in Polish. The key is built from the PL value (`dataSlug`), like the `data-civ-*`
 * keys; a missing locale key shows the engine text (K4). Value list: tools/i18n-engine-values.json.
 * Texts composed with variables (e.g. `{parametr}`) are NOT handled here (K3 list for D3/D6).
 */
import { dataSlug, dataText } from './dataText.ts';
import type { TryTranslate } from './dataText.ts';

/** Nazwa parametru macierzy (`CivMatrixCellDto.paramLabel`), klucz po `parameterId`. */
export const matrixParamKey = (parameterId: string): string => `data-matrix-param-${dataSlug(parameterId)}`;

/** Cell status label (`CivMatrixCellDto.statusLabelPl`), key by the PL value. */
export const matrixStatusKey = (labelPl: string): string => `data-matrix-status-${dataSlug(labelPl)}`;

/** Reason sentences that contain code names (parameter identifiers): a short identifier replaces the sentence slug in the key. */
const REASON_KEY_IDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["Brak potwierdzonego live konsumenta dla dip_nastawienie_bazowe; inicjalizator klastra nie używa tego pola, a kontrakt właściciela dla aktora i warunku pozostaje nierozstrzygnięty.", "unwired-wyjatek-dip-nastawienie"],
  ["Runda 2: potwierdzono ponownie brak żywego konsumenta — pomocnik nastawienieBazoweZaufanieDelta jest wołany wyłącznie z czystego initialRelation, a initialRelation nie ma żadnego wywołania runtime w main.ts/cluster-start.ts (żywy start klastra używa startRelationForPair, który tego pola nie czyta). Decyzja właściciela (aktor, warunek, precedencja) wymagana przed jakimkolwiek wiringiem — patrz pakiet A/B/C.", "decision-wyjatek-dip-nastawienie"],
  ["Runda 2: potwierdzono ponownie brak jakiegokolwiek wywołania runtime dla dip_agresja_archetyp w gra/src poza samym klasyfikatorem/danymi macierzy; istniejący konsument agresji (resolveArchetypeAggression) czyta wyłącznie ai_agresywnosc. Decyzja właściciela (aktor, warunek, relacja wobec ai_agresywnosc) wymagana przed jakimkolwiek wiringiem — patrz pakiet A/B/C.", "decision-wyjatek-dip-agresja"],
]);

/** Fixed status reason sentence (`CivMatrixCellDto.statusReasonPl`), key by the PL sentence (or by the short identifier). */
export const matrixReasonKey = (reasonPl: string): string =>
  `data-matrix-reason-${REASON_KEY_IDS.get(reasonPl) ?? dataSlug(reasonPl)}`;

/** Menu hint for the number of city-states / civ types / rivals (`NewGameMenuBundleDto.descs`). */
export const menuDescKey = (descPl: string): string => `data-menu-desc-${dataSlug(descPl)}`;

/** Wyznanie cywilizacji z civs.json (`Religia`, pole `CivOption.religia`). */
export const civReligionKey = (religionPl: string): string => `data-civ-religion-${dataSlug(religionPl)}`;

/** Key of a civilization name from civs.json (`Cywilizacja`, PL value): `data-civ-name-<slug>`. */
export const civNameKey = (civPl: string): string => `data-civ-name-${dataSlug(civPl)}`;

/**
 * Civilization name in the UI language. Shared by the new-game wizard (newGameFlow.ts) and the rivals list
 * (rivalsPanel.ts), so both use the same key. Without a key (PL, or an unknown name) the data value is returned (K4).
 */
export const civNameDisplay = (tryT: TryTranslate, civPl: string): string => dataText(tryT, civNameKey(civPl), civPl);

/** City-state suffix of an owner label (`etykieta_miasto_panstwo` in display-names-params.json, PL value); key `data-city-state`. */
export const cityStateDisplay = (tryT: TryTranslate, suffixPl: string): string => dataText(tryT, 'data-city-state', suffixPl);

/**
 * Key of a unit type name: `typeId` is the units.json `Jednostka` value (PL display name), key `data-unit-<slug>`.
 * The typeId itself stays the engine value (sent to the engine, used as icon and miniature key).
 */
export const unitTypeKey = (typeId: string): string => `data-unit-${dataSlug(typeId)}`;

/**
 * Unit type name in the UI language: army list, hex panel and city attack window (D5 lista-armii). Without a key
 * (PL, or a type unknown to the locale) the typeId is returned unchanged (K4).
 */
export const unitTypeDisplay = (tryT: TryTranslate, typeId: string): string => dataText(tryT, unitTypeKey(typeId), typeId);
