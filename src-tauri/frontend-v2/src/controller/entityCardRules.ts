/**
 * controller/entityCardRules.ts — building card values computed by the engine (P5.4, P5-0 §6.11
 * `EntityCardDto::Building`; the values depend on the difficulty and pace of the session).
 *
 * The web computed them in the card adapter (`gra/src/ui/entityCards/buildingAdapter.ts`, pin `07d2fbd72`)
 * with `game/**` functions. Here they come from the Rust engine through the `get_building_card_rules`
 * command (R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231).
 *
 * The card is built synchronously (on hover), so the engine answers are read from a cache, filled two ways:
 * - `controller/cityPanelMount.ts` prefetches them for every catalog building and display level before the city
 *   panel is shown and on every refresh, and stores them with `setBuildingCardRulesCache`;
 * - a card opened anywhere else (link from a technology card, dialog, hover, side card) misses the cache; the miss
 *   itself fetches that one query through the installed `BuildingCardRulesSource` and then redraws the card. Every
 *   entry builds the card through the adapter, which reads this module, so no entry can skip the fetch.
 *
 * No entry = `null` ("no value"). The adapter then shows an explicit unknown marker and never a number or a
 * zero standing in for the value; it stays when the engine gives no answer. The cache is cleared when the panel
 * closes (`clearBuildingCardRulesCache`), replaced as a whole after each prefetch for the current state, and dropped
 * when the game session changes.
 */
import type { BuildingCardRulesDto, BuildingCardStateDto } from '../viewmodel/types';
import { getBuildingCardRules, type EngineCommand } from './bridgeTypes.ts';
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

/** Where a missed card gets its values from. Installed once per window (`cityPanelHost.ts`). */
export interface BuildingCardRulesSource {
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  send(command: EngineCommand): Promise<unknown>;
  /** Draws the values again in a card that is on the screen; the cache holds the answer for `state`. */
  redraw(card: Element, buildingId: string, state: BuildingCardStateDto): Promise<void>;
}

let cache = new Map<string, BuildingCardRulesDto>();
let source: BuildingCardRulesSource | null = null;
/** Session generation the cache entries belong to. */
let cacheGeneration = 0;
/** Fetches of missed cards that are still running, by generation and cache key. */
const pending = new Map<string, Promise<BuildingCardRulesDto | null>>();

export function installBuildingCardRulesSource(next: BuildingCardRulesSource | null): void {
  source = next;
  cacheGeneration = 0;
  pending.clear();
  clearBuildingCardRulesCache();
}

/** Drops the entries of another game. */
function syncGeneration(): void {
  if (!source || source.sessionGeneration() === cacheGeneration) return;
  cacheGeneration = source.sessionGeneration();
  cache = new Map<string, BuildingCardRulesDto>();
}

/** One engine query; `null` = the engine refused it or answered for another session. */
export async function requestBuildingCardRules(
  send: BuildingCardRulesSource['send'], generation: number, query: BuildingCardRulesQuery,
): Promise<BuildingCardRulesDto | null> {
  try {
    const response = await send(getBuildingCardRules(query)) as {
      sessionGeneration?: number; buildingCardRules?: BuildingCardRulesDto;
    };
    return response.sessionGeneration === generation ? response.buildingCardRules ?? null : null;
  } catch (error) {
    console.warn('building card rules:', query.buildingId, error);
    return null;
  }
}

/** A card built without its values carries this mark: the session generation and the query it was built with. */
const WAIT_ATTRIBUTE = 'data-rules-wait';

function engineQuery(buildingId: string, state: BuildingCardStateDto): BuildingCardRulesQuery {
  return { buildingId, hasCity: state.hasCity, displayLevel: state.displayLevel, ownerId: engineOwnerId(state.ownerId) };
}

function waitId(generation: number, query: BuildingCardRulesQuery): string {
  return `${generation}|${buildingCardRulesKey(query)}`;
}

/** A card was built without its values: fetch them, then draw them into the cards built with the same query. */
function fetchOnOpen(query: BuildingCardRulesQuery, state: BuildingCardStateDto): void {
  const from = source;
  const generation = from?.sessionGeneration() ?? 0;
  if (!from || generation === 0) return;
  const id = waitId(generation, query);
  if (pending.has(id)) return; // the running fetch draws every card with this mark
  const answer = requestBuildingCardRules((command) => from.send(command), generation, query);
  pending.set(id, answer);
  // The caller puts the card on the screen in the same task, so it is there when the answer arrives.
  void answer.then(async (rules) => {
    pending.delete(id);
    if (source !== from || from.sessionGeneration() !== generation) return;
    if (!rules) return; // the unknown marker and the mark stay; the next opening of the same query asks again
    syncGeneration();
    cache.set(buildingCardRulesKey(query), rules); // kept also when the card was closed meanwhile
    if (typeof document === 'undefined') return;
    for (const mark of Array.from(document.querySelectorAll(`[${WAIT_ATTRIBUTE}="${id}"]`))) {
      const card = mark.closest('.entity-card');
      if (card) await from.redraw(card, query.buildingId, state).catch((error: unknown) => console.warn('building card:', error));
    }
  });
}

/** Default provider: reads the cache; a missing entry gives `null` and starts its fetch. */
const fromCache: BuildingCardRulesProvider = (buildingId, state) => {
  syncGeneration();
  const query = engineQuery(buildingId, state);
  const hit = cache.get(buildingCardRulesKey(query));
  if (hit) return hit;
  fetchOnOpen(query, { ...state });
  return null;
};

let provider: BuildingCardRulesProvider = fromCache;

export function installBuildingCardRulesProvider(p: BuildingCardRulesProvider): void {
  provider = p;
}

/**
 * HTML the card adapter puts into the card it builds: inert, and empty unless the card gets no value from the cache.
 * It binds the card to its own query, so an answer is never drawn into a card built with another state.
 */
export function buildingCardRulesWaitMarker(buildingId: string, state: BuildingCardStateDto): string {
  const generation = source?.sessionGeneration() ?? 0;
  if (provider !== fromCache || generation === 0) return '';
  const query = engineQuery(buildingId, state);
  if (cache.has(buildingCardRulesKey(query))) return '';
  return `<template ${WAIT_ATTRIBUTE}="${waitId(generation, query)}"></template>`;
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
  cacheGeneration = source?.sessionGeneration() ?? 0;
}

/** Invalidates the cache (panel closed, new game, load, or before a new prefetch for a changed state). */
export function clearBuildingCardRulesCache(): void {
  cache = new Map<string, BuildingCardRulesDto>();
}
