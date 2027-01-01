/**
 * controller/hexInfoSlot.ts: the hex panel of the main window. A click on the map picks the hex and fills the panel;
 * a right click drops the pick and puts the hint back (web `hideHexContextPanel`, `main.ts:13700`, called from the
 * `contextmenu` handler at `main.ts:32229`). Answers for a hex that is no longer picked are dropped by `isCurrent`.
 */
import { attachHexSelection } from './hexSelection.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';

export type HexInfoSlotOptions = {
  width: number;
  height: number;
  /** Element whose content is the hex panel; it shows `hint` until a hex is picked. */
  container: HTMLElement;
  hint: Node;
  /** Fills the panel for `hex`; `isCurrent` turns `false` once another hex is picked or the pick is dropped. */
  fill: (hex: MapCoord, container: HTMLElement, isCurrent: () => boolean) => Promise<void>;
  /** Called after a hex is picked (e.g. the city founding target follows the pick). */
  onPicked?: (hex: MapCoord) => void;
  /** Passed to the map selection: while it returns true a right click drops nothing (web `contextmenu` gate). */
  isBlocked?: () => boolean;
  /** Web `dismissPlayerUnitSelectionIfAny` on the right click and right button release. */
  onDismissSelection?: () => void;
};

export type HexInfoSlot = {
  /** The hex picked now, or `null`. */
  picked(): MapCoord | null;
  /** Fills the panel again for the picked hex; the old panel stays until the new one is complete. */
  refill(): void;
  /**
   * Picks `hex` as a map click does, except that `onPicked` is not called: the panel fills, but the found-city target
   * stays as it was. Used by the "information" choice at a foreign city (web `showForeignCityHexContext`,
   * `main.ts:13284`, which only shows the hex panel).
   */
  pick(hex: MapCoord): void;
};

export function attachHexInfoSlot(svg: SVGSVGElement, options: HexInfoSlotOptions): HexInfoSlot {
  const { container, hint, fill } = options;
  let picked: MapCoord | null = null;
  const isCurrentFor = (hex: MapCoord) => () => picked === hex;

  // Shows the hex in the panel only; `onPicked` is not called here (see `pick`).
  const showAt = (hex: MapCoord) => {
    picked = hex;
    void fill(hex, container, isCurrentFor(hex));
  };

  const pickAt = (hex: MapCoord) => {
    showAt(hex);
    options.onPicked?.(hex);
  };

  const selection = attachHexSelection(svg, {
    width: options.width,
    height: options.height,
    onHexSelected: pickAt,
    isBlocked: options.isBlocked,
    onDismissSelection: options.onDismissSelection,
    onHexCleared: () => {
      picked = null;
      container.replaceChildren(hint);
    },
  });

  return {
    picked: () => picked,
    refill: () => {
      if (!picked) return;
      // A copy: answers still due for the previous panel are dropped by `isCurrent`.
      const hex = { ...picked };
      const next = container.ownerDocument.createElement('div');
      picked = hex;
      void fill(hex, next, isCurrentFor(hex)).then(() => {
        if (picked === hex) container.replaceChildren(next);
      });
    },
    pick: (hex) => {
      selection.select(hex);
      showAt(hex);
    },
  };
}
