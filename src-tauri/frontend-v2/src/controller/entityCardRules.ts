/**
 * controller/entityCardRules.ts — building card values computed by the engine (P5.4, P5-0 §6.11
 * `EntityCardDto::Building`; the values depend on the difficulty and pace of the session).
 *
 * The web computed them in the card adapter (`gra/src/ui/entityCards/buildingAdapter.ts`, pin `07d2fbd72`)
 * with `game/**` functions. Here they come from the Rust engine through the `get_building_card_rules`
 * command (R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231).
 *
 * The card is built synchronously (on hover), so the engine answers are fetched beforehand (prefetch):
 * `controller/cityPanelMount.ts` requests them for every catalog building and display level before the city
 * panel is shown and on every refresh, and stores them with `setBuildingCardRulesCache`. This module reads
 * the cache only.
 *
 * No entry = `null` ("no value"). The adapter then shows an explicit unknown marker and never a number or a
 * zero standing in for the value. The cache is cleared when the panel closes (`clearBuildingCardRulesCache`)
 * and replaced as a whole after each prefetch for the current state.
 */
import type { BuildingCardRulesDto, BuildingCardStateDto } from '../viewmodel/types';
import { HUMAN_OWNER_ID } from './foundFirstCity';

/** Owner id of the human seat in the web copies of the card (`HUMAN_OWNER_PRIMARY === 0`): the card adapter, pinned to
 * the web, passes it for the preview without a city. The engine numbers the human `HUMAN_OWNER_ID` (1); the translation
 * happens once, here, so the cache key and the engine query agree. The engine has no player 0 (see the Rust test
 * `owner_0_is_not_a_player_in_the_engine_and_stays_neutral`). */
const WEB_HUMAN_OWNER_ID = 0;

/** Engine owner id for a card's owner id (web 0 = human seat -> engine `HUMAN_OWNER_ID`; other ids unchanged). */
export function engineOwnerId(ownerId: number): number {
  return ownerId === WEB_HUMAN_OWNER_ID ? HUMAN_OWNER_ID : ownerId;
}

/** Fields of a `get_building_card_rules` query; difficulty and pace come from the session in the engine. */
export interface BuildingCardRulesQuery {
  buildingId: string;
  hasCity: boolean;
  displayLevel: number;
  ownerId: number;
}

/** One cache entry: the engine answer to one query. */
export interface BuildingCardRulesEntry extends BuildingCardRulesQuery {
  rules: BuildingCardRulesDto;
}

export type BuildingCardRulesProvider = (buildingId: string, state: BuildingCardStateDto) => BuildingCardRulesDto | null;

/** Cache key: exactly the fields that are sent to the engine. */
export function buildingCardRulesKey(query: BuildingCardRulesQuery): string {
  return `${query.buildingId}|${query.hasCity ? 1 : 0}|${query.displayLevel}|${query.ownerId}`;
}

let cache = new Map<string, BuildingCardRulesDto>();

/** Default provider: reads the cache; a missing entry gives `null`. */
const fromCache: BuildingCardRulesProvider = (buildingId, state) =>
  cache.get(buildingCardRulesKey({
    buildingId,
    hasCity: state.hasCity,
    displayLevel: state.displayLevel,
    ownerId: engineOwnerId(state.ownerId),
  })) ?? null;

let provider: BuildingCardRulesProvider = fromCache;

export function installBuildingCardRulesProvider(p: BuildingCardRulesProvider): void {
  provider = p;
}

/** Card values for the given state, or `null` when the engine has not given them. */
export function buildingCardRules(buildingId: string, state: BuildingCardStateDto): BuildingCardRulesDto | null {
  return provider(buildingId, state);
}

/** Replaces the WHOLE cache with the prefetch answers (entries outside the set disappear). */
export function setBuildingCardRulesCache(entries: readonly BuildingCardRulesEntry[]): void {
  const next = new Map<string, BuildingCardRulesDto>();
  for (const entry of entries) next.set(buildingCardRulesKey(entry), entry.rules);
  cache = next;
}

/** Invalidates the cache (panel closed, new game, load, or before a new prefetch for a changed state). */
export function clearBuildingCardRulesCache(): void {
  cache = new Map<string, BuildingCardRulesDto>();
}
