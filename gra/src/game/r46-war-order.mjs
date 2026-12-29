/** R46 gates for opening epoch wars and alliance creation. Pure and deterministic. */
/** Only an explicit saved/new-game Stone start opts into R46; Bronze/Iron/legacy unknown keep old rules. */
export function openingEraTagForSavedStartEpoch(epochId) {
  return epochId === 'kamien' ? 'stone' : null;
}

export function canDeclareWarAtR46(input) {
  const { turn, startTurn, requestedEraTag, openingEraTag, openingEraWarStarted } = input;
  if (openingEraTag === null || openingEraTag === undefined) return true;
  if (!Number.isInteger(turn) || !Number.isInteger(startTurn) || turn < startTurn) return false;
  if (openingEraWarStarted === true) return true;
  return openingEraTag !== null && openingEraTag !== undefined && requestedEraTag === openingEraTag;
}

export function canCreateAllianceAtTurn(turn, openingEraWarStarted, startTurn = 40, openingEraTag = 'stone') {
  if (openingEraTag === null || openingEraTag === undefined) return true;
  return Number.isInteger(turn) && Number.isInteger(startTurn) && turn >= startTurn && openingEraWarStarted === true;
}

/** A Stone-era civilization may have one ally. Other eras are outside this cap. */
export function allianceLimitAllows(counts, a, b, limitedCivs) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) return false;
  return (!limitedCivs.has(a) || (counts.get(a) ?? 0) < 1)
    && (!limitedCivs.has(b) || (counts.get(b) ?? 0) < 1);
}

/** Read successful-declaration marker, with active pair state as the legacy-save fallback. */
export function hasOpeningEraWarStarted(openingEraTag, declaredByTag, activeByTag = {}) {
  if (openingEraTag === null || openingEraTag === undefined) return true;
  return (declaredByTag.get(openingEraTag) ?? 0) > 0 || activeByTag[openingEraTag] === true;
}

/** F1034: universal alliance capacity by each party's current era (Stone/Bronze/Iron/later). */
export const MAX_ALLIANCES_BY_ERA = Object.freeze({ stone: 1, bronze: 2, iron: 3, later: 3 });
export function maxAlliancesForEra(epoch, caps = MAX_ALLIANCES_BY_ERA) {
  if (epoch <= 1) return caps.stone;
  if (epoch === 2) return caps.bronze;
  if (epoch === 3) return caps.iron;
  return caps.later;
}
export function allianceEraLimitAllows(counts, a, b, epochForOwner, caps = MAX_ALLIANCES_BY_ERA) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b) return false;
  return (counts.get(a) ?? 0) < maxAlliancesForEra(epochForOwner(a), caps)
    && (counts.get(b) ?? 0) < maxAlliancesForEra(epochForOwner(b), caps);
}
