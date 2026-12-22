/**
 * ui/hexTileYieldIcons.ts: brand icons of the tile yield panel, same assets as web `yieldIconSvg` /
 * `territoryResourceIconHtml` (`hexContextTooltip.ts`, pin `07d2fbd72`). Separate from the section because
 * `brandAssets.ts` needs Vite (`import.meta.glob`).
 */
import { brandIconSvg, mapResourceIconSvg } from './icons/brandAssets.ts';
import type { TileIconId } from './hexTileYieldSection.ts';

export function tileIcon(id: TileIconId): string {
  if (id === 'food') return brandIconSvg('res-food', 16);
  if (id === 'labor') return brandIconSvg('res-work', 16);
  if (id === 'tax') return brandIconSvg('res-treasury', 16);
  return mapResourceIconSvg(id === 'kamien' ? 'kamień' : id, 16);
}
