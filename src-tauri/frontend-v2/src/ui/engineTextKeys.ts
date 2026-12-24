/**
 * R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (runda 3, P2): klucze tłumaczeń tekstów, które silnik (Rust)
 * zwraca po polsku w DTO kreatora nowej gry. Klucz powstaje z wartości PL (`dataSlug`), tak jak klucze
 * `data-civ-*`; brak klucza w locale daje tekst z silnika (K4). Lista wartości: tools/i18n-engine-values.json.
 * Teksty składane ze zmiennymi (np. `{parametr}`) NIE są tu obsługiwane (lista K3 dla D3/D6).
 */
import { dataSlug, dataText } from './dataText.ts';
import type { TryTranslate } from './dataText.ts';

/** Nazwa parametru macierzy (`CivMatrixCellDto.paramLabel`), klucz po `parameterId`. */
export const matrixParamKey = (parameterId: string): string => `data-matrix-param-${dataSlug(parameterId)}`;

/** Etykieta statusu komórki (`CivMatrixCellDto.statusLabelPl`), klucz po wartości PL. */
export const matrixStatusKey = (labelPl: string): string => `data-matrix-status-${dataSlug(labelPl)}`;

/** Zdania powodu zawierające nazwy z kodu (identyfikatory parametrów): krótki identyfikator klucza zamiast slugu zdania. */
const REASON_KEY_IDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["Brak potwierdzonego live konsumenta dla dip_nastawienie_bazowe; inicjalizator klastra nie używa tego pola, a kontrakt właściciela dla aktora i warunku pozostaje nierozstrzygnięty.", "unwired-wyjatek-dip-nastawienie"],
  ["Runda 2: potwierdzono ponownie brak żywego konsumenta — pomocnik nastawienieBazoweZaufanieDelta jest wołany wyłącznie z czystego initialRelation, a initialRelation nie ma żadnego wywołania runtime w main.ts/cluster-start.ts (żywy start klastra używa startRelationForPair, który tego pola nie czyta). Decyzja właściciela (aktor, warunek, precedencja) wymagana przed jakimkolwiek wiringiem — patrz pakiet A/B/C.", "decision-wyjatek-dip-nastawienie"],
  ["Runda 2: potwierdzono ponownie brak jakiegokolwiek wywołania runtime dla dip_agresja_archetyp w gra/src poza samym klasyfikatorem/danymi macierzy; istniejący konsument agresji (resolveArchetypeAggression) czyta wyłącznie ai_agresywnosc. Decyzja właściciela (aktor, warunek, relacja wobec ai_agresywnosc) wymagana przed jakimkolwiek wiringiem — patrz pakiet A/B/C.", "decision-wyjatek-dip-agresja"],
]);

/** Stałe zdanie powodu statusu (`CivMatrixCellDto.statusReasonPl`), klucz po zdaniu PL (albo krótki identyfikator). */
export const matrixReasonKey = (reasonPl: string): string =>
  `data-matrix-reason-${REASON_KEY_IDS.get(reasonPl) ?? dataSlug(reasonPl)}`;

/** Podpowiedź menu liczby miast-państw / typów cywilizacji / rywali (`NewGameMenuBundleDto.descs`). */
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
