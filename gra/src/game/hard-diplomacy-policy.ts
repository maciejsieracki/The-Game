/** Narrow policies for the owner-approved Hard alliance exceptions. */
export type AllianceMode = 'latwy' | 'normalny' | 'trudny';

/** Existing alliance acceptance gates run before this policy. Hard keeps only exceptional AI→player offers. */
export function hardAllianceOfferAllowed(
  mode: AllianceMode,
  isHumanTarget: boolean,
  veryGoodRelations: boolean,
  seriousThreat: boolean,
): boolean {
  return mode !== 'trudny' || !isHumanTarget || veryGoodRelations || seriousThreat;
}

/** Hard shared-war offers to the player stay rare: retain the existing offer path only against a confirmed leader. */
export function hardSharedWarOfferAllowed(mode: AllianceMode, targetIsConfirmedLeader: boolean): boolean {
  return mode !== 'trudny' || targetIsConfirmedLeader;
}
