/**
 * battlePanels/veteranTip.ts — the tooltip of the veteran stars over the 3D map
 * (R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231).
 *
 * Port of `veteranBadgeTip` (`main.ts:2141-2163`) with the text of `veteranStarsTooltipText`
 * (`game/veteran.ts:189-205`) @07d2fbd72. `gpu3d/runtime.rs` sends the key of the level name, the percent and the
 * cursor; the words are in `locales/*\/ui-cards2.ftl`. It takes no mouse.
 */
import { t } from '../i18n';

/** `VeteranTip` of `gpu3d/hint.rs`. */
export interface VeteranTip {
  level: string;
  pct: number;
  x: number;
  y: number;
}

/** The web puts the tooltip this far right and below the cursor. */
const OFFSET = 14;

const STYLE = [
  'display:none', 'position:fixed', 'z-index:325', 'pointer-events:none',
  'max-width:280px', 'padding:6px 10px', 'border-radius:6px',
  'background:rgba(12,14,20,.94)', 'border:1px solid rgba(244,211,94,.35)',
  'color:#e8e0c8', 'font:12px/1.35 var(--civ-font-ui,"Segoe UI",Tahoma,sans-serif)',
  'box-shadow:0 4px 16px rgba(0,0,0,.55)',
].join(';');

export interface VeteranTipView {
  /** Shows the tooltip at the cursor; `null` takes it away. */
  update(tip: VeteranTip | null): void;
  /** The language has changed. */
  translate(): void;
  /** The element while it is on the screen. */
  shown(): HTMLElement[];
}

export function mountVeteranTip(parent: HTMLElement): VeteranTipView {
  const element = parent.appendChild(document.createElement('div'));
  element.id = 'civ-veteran-badge-tip';
  element.style.cssText = STYLE;
  let current: VeteranTip | null = null;

  const write = (tip: VeteranTip): void => {
    element.textContent = t('veteran-stars-tooltip', { level: t(tip.level), pct: tip.pct });
  };

  return {
    update(tip) {
      current = tip;
      if (tip === null) {
        element.style.display = 'none';
        return;
      }
      write(tip);
      element.style.display = 'block';
      element.style.left = `${tip.x + OFFSET}px`;
      element.style.top = `${tip.y + OFFSET}px`;
    },
    translate() {
      if (current) write(current);
    },
    shown: () => (element.style.display === 'none' ? [] : [element]),
  };
}
