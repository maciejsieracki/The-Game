/** Pure entry guard for an audience: map discovery is required before opening it. */
export function diplomacyAudienceHasDiscoveredOwner(
  ownerId: number,
  discoveredOwners: ReadonlySet<number>,
): boolean {
  return discoveredOwners.has(ownerId);
}
