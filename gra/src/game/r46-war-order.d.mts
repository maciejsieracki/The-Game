export type OpeningEraTag = 'stone' | 'bronze' | 'iron' | null;
export function openingEraTagForSavedStartEpoch(epochId: string | null | undefined): OpeningEraTag;
export function canDeclareWarAtR46(input: {
  turn: number; startTurn: number; requestedEraTag: OpeningEraTag;
  openingEraTag: OpeningEraTag; openingEraWarStarted: boolean;
}): boolean;
export function canCreateAllianceAtTurn(turn: number, openingEraWarStarted: boolean, startTurn?: number, openingEraTag?: OpeningEraTag): boolean;
export function allianceLimitAllows(
  counts: ReadonlyMap<number, number>, a: number, b: number, limitedCivs: ReadonlySet<number>,
): boolean;
export function hasOpeningEraWarStarted(
  openingEraTag: OpeningEraTag,
  declaredByTag: ReadonlyMap<string, number>,
  activeByTag?: Partial<Record<Exclude<OpeningEraTag, null>, boolean>>,
): boolean;

export function maxAlliancesForEra(epoch: number, caps?: { stone: number; bronze: number; iron: number; later: number }): number;
export function allianceEraLimitAllows(
  counts: ReadonlyMap<number, number>, a: number, b: number, epochForOwner: (ownerId: number) => number,
  caps?: { stone: number; bronze: number; iron: number; later: number },
): boolean;
