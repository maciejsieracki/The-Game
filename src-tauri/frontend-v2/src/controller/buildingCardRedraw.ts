/**
 * controller/buildingCardRedraw.ts — draws the engine values into a building card that is already on the screen
 * (R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231): a card opened before its values arrived (`entityCardRules.ts`).
 */
import { buildEntityCardData, renderEntityCard } from '../ui/entityCards/renderer';
import type { BuildingCardStateDto } from '../viewmodel/types';

/** The sections of `buildingAdapter` that show engine values. */
const VALUE_SECTIONS = ['yield', 'cost-build', 'cost-upkeep'];

/** Replaces only those sections, so the header, the close buttons and the sections added by the host stay. */
export function redrawBuildingCard(card: Element, buildingId: string, state: BuildingCardStateDto): void {
  const data = buildEntityCardData('building', buildingId, { city: state });
  if (!data) return;
  const fresh = renderEntityCard(data);
  for (const key of VALUE_SECTIONS) {
    const selector = `[data-section-key="${key}"]`;
    const next = fresh.querySelector(selector);
    if (next) card.querySelector(selector)?.replaceWith(next);
  }
}
