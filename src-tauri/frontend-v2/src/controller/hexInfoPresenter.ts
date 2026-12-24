/**
 * controller/hexInfoPresenter.ts: shows the panel of the selected hex and fills it with the engine values
 * (`get_tile_yield` for the hex, `get_field_power` for its units).
 *
 * Web builds the panel synchronously (`main.ts` `buildHexContextPanelMessage`, pin `07d2fbd72`); over the bridge the
 * panel is drawn at once and redrawn when each answer arrives. An answer for a selection that is no longer current is
 * dropped. An unexplored hex sends no query at all (its panel shows nothing but the visibility).
 */
import { isHexExplored, renderHexInfoPanel, type HexInfoState, type HexFieldPowerState } from '../ui/hexInfoPanel.ts';
import type { TileIcon, Translate } from '../ui/hexTileYieldSection.ts';
import type { TryTranslate } from '../ui/dataText.ts';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';
import type { EngineCommand } from './bridgeTypes.ts';
import { loadHexFieldPower, unitIdsOnHex } from './hexFieldPower.ts';
import { loadHexTileYield, type HexTileYieldState } from './hexTileYield.ts';

export interface HexInfoPresentation {
  doc: Document;
  /** Element whose content is replaced by the panel. */
  container: HTMLElement;
  hex: MapCoord;
  rendered: RenderSessionSnapshot;
  state?: HexInfoState | null;
  send: (command: EngineCommand) => Promise<unknown>;
  t: Translate;
  /** Current-language lookup for unit type names (see `renderHexInfoPanel`). */
  tryT: TryTranslate;
  icon?: TileIcon;
  /** `false` once another hex was selected. */
  isCurrent: () => boolean;
  /** Receives a redraw of the same data (no new engine query), e.g. after a language change. */
  registerRedraw?: (redraw: () => void) => void;
}

export async function presentHexInfo(p: HexInfoPresentation): Promise<void> {
  const { doc, container, hex, rendered, state, send, t, tryT, icon } = p;
  let fieldPower: HexFieldPowerState | null = null;
  let tileYield: HexTileYieldState | null = null;
  const draw = () => {
    container.replaceChildren(renderHexInfoPanel(doc, { hex, rendered, state, fieldPower, tileYield, t, tryT, icon }));
  };
  draw();
  p.registerRedraw?.(() => {
    if (p.isCurrent()) draw();
  });
  if (!isHexExplored(rendered, hex)) return;
  const unitIds = unitIdsOnHex(rendered.frame, hex);
  await Promise.all([
    loadHexTileYield({ send }, hex).then((result) => {
      if (!p.isCurrent()) return;
      tileYield = result;
      draw();
    }),
    loadHexFieldPower({ send }, unitIds).then((result) => {
      if (!result || !p.isCurrent()) return;
      fieldPower = result;
      draw();
    }),
  ]);
}
