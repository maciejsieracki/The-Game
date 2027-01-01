/**
 * hexSelection.ts — wybór heksa kliknięciem w mapę SVG (R-CLAUDE-MAPA-KLIK-A-20261221).
 *
 * Kontroler podpina `click` do elementu `<svg>` z `renderVisibleMapSvg`, wyznacza heks odwrotną projekcją
 * (`rendering/hexPick.ts`), rysuje obrys wybranego heksa (jedna `<path data-selected-hex>` na wierzchu, bez
 * udziału w trafianiu) i emituje zdarzenie `hexSelected` (CustomEvent na SVG, `detail = {q, r}`) oraz wywołuje `onHexSelected`.
 * Kliknięcie poza mapą nie zmienia zaznaczenia. Część B użyje tego do wyboru stolicy i panelu kafla.
 */
import { clientToHex, parseViewBox } from '../rendering/hexPick.ts';
import { HEX_SIZE, center } from '../rendering/visibleMap.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';

export const HEX_SELECTED_EVENT = 'hexSelected';
const SVG_NS = 'http://www.w3.org/2000/svg';

export type HexSelectionOptions = {
  width: number;
  height: number;
  onHexSelected?: (hex: MapCoord) => void;
  /**
   * Web `contextmenu` gate (`main.ts:32220-32221`): while it returns true a right click only cancels the browser menu
   * (the web `return` comes after `preventDefault`), nothing is dropped.
   */
  isBlocked?: () => boolean;
  /** Right click on the map (web `contextmenu`, `main.ts:32218-32230`): the hex panel closes. */
  onHexCleared?: () => void;
  /**
   * Web `dismissPlayerUnitSelectionIfAny` (`main.ts:7138`): called on the right click (`contextmenu`, `:32227`) and on
   * the right button release (`mouseup`, `:32354-32356`), as the web does; the `contextmenu` path respects `isBlocked`.
   */
  onDismissSelection?: () => void;
};

export type HexSelection = {
  selected(): MapCoord | null;
  select(hex: MapCoord | null): void;
  dispose(): void;
};

/** Obrys heksa (6 wierzchołków, pointy-top) wokół środka — ta sama geometria co kafle. */
export function hexOutlinePath(hex: MapCoord): string {
  const [cx, cy] = center(hex);
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (-90 + i * 60);
    return `${Math.round((cx + HEX_SIZE * Math.cos(a)) * 100) / 100} ${Math.round((cy + HEX_SIZE * Math.sin(a)) * 100) / 100}`;
  });
  return `M${pts.join('L')}Z`;
}

export function attachHexSelection(svg: SVGSVGElement, options: HexSelectionOptions): HexSelection {
  const doc = svg.ownerDocument;
  const outline = doc.createElementNS(SVG_NS, 'path');
  outline.setAttribute('data-selected-hex', '');
  outline.setAttribute('fill', 'none');
  outline.setAttribute('stroke', '#ffd54a');
  outline.setAttribute('stroke-width', '3');
  outline.setAttribute('pointer-events', 'none');
  outline.setAttribute('visibility', 'hidden');
  svg.append(outline);
  let current: MapCoord | null = null;

  const select = (hex: MapCoord | null) => {
    current = hex;
    if (hex) {
      outline.setAttribute('d', hexOutlinePath(hex));
      outline.setAttribute('data-q', String(hex.q));
      outline.setAttribute('data-r', String(hex.r));
      outline.removeAttribute('visibility');
    } else {
      outline.removeAttribute('d');
      outline.setAttribute('visibility', 'hidden');
    }
  };

  const onClick = (event: MouseEvent) => {
    const viewBox = parseViewBox(svg.getAttribute('viewBox'));
    if (!viewBox) return;
    const hex = clientToHex(svg.getBoundingClientRect(), viewBox, options.width, options.height, event.clientX, event.clientY);
    if (!hex) return;
    select(hex);
    const View = doc.defaultView;
    if (View) svg.dispatchEvent(new View.CustomEvent(HEX_SELECTED_EVENT, { detail: { q: hex.q, r: hex.r } }));
    options.onHexSelected?.(hex);
  };
  // Right button: the browser menu stays off; unless blocked, the selection drops, as the web `contextmenu` handler does.
  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault();
    if (options.isBlocked?.()) return;
    select(null);
    options.onDismissSelection?.();
    options.onHexCleared?.();
  };
  // Right button release: web `mouseup` with button 2 dismisses the player's unit selection (no gate there).
  const onMouseUp = (event: MouseEvent) => {
    if (event.button === 2) options.onDismissSelection?.();
  };
  svg.addEventListener('click', onClick);
  svg.addEventListener('contextmenu', onContextMenu);
  svg.addEventListener('mouseup', onMouseUp);
  svg.style.cursor = 'crosshair';

  return {
    selected: () => current,
    select,
    dispose: () => {
      svg.removeEventListener('click', onClick);
      svg.removeEventListener('contextmenu', onContextMenu);
      svg.removeEventListener('mouseup', onMouseUp);
      outline.remove();
    },
  };
}
