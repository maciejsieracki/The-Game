/**
 * battlePanels/mapHint.ts — the message of a refused click over the 3D map
 * (R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230).
 *
 * Port of `#civ-hint-toast` (`main.ts:2126-2140`) and `showHintMessage` (`:17268-17326`) @07d2fbd72. `gpu3d/hint.rs`
 * sends which text, its values and how long it stays. Only the default layer of the web applies here: no menu, panel
 * or pre-battle window is drawn in this window, and a battle covers the message. The texts of a click are plain text,
 * so they are written with `textContent`.
 */
import { t } from '../i18n';

/** `Hint` of `gpu3d/hint.rs`, with the number of the message. */
export interface MapHint {
  id: number;
  key: string;
  args: Record<string, string | number>;
  ms: number;
}

const STYLE = [
  'position:fixed', 'bottom:24px', 'left:50%', 'transform:translateX(-50%)',
  'z-index:320', 'display:none', 'pointer-events:none',
  'max-width:min(560px,calc(100vw - 48px))', 'max-height:min(40vh,240px)', 'overflow-y:auto',
  'padding:8px 14px', 'border-radius:8px',
  'background:rgba(8,12,20,0.92)', 'color:#e8e0c8',
  'border:1px solid rgba(232,216,138,0.35)',
  'font:12px/1.45 Segoe UI,Tahoma,sans-serif', 'text-align:center',
  'box-shadow:0 6px 20px rgba(0,0,0,0.45)',
].join(';');

export interface MapHintView {
  /** Shows a new message in place of the last one; `null` takes it away. */
  update(hint: MapHint | null): void;
  /** The language has changed. */
  translate(): void;
  /** The element while it is on the screen. */
  shown(): HTMLElement[];
}

/** `changed` = the message went away by itself, so the window has new places. */
export function mountMapHint(parent: HTMLElement, changed: () => void): MapHintView {
  const element = parent.appendChild(document.createElement('div'));
  element.id = 'civ-hint-toast';
  element.style.cssText = STYLE;
  let current: MapHint | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const write = (hint: MapHint): void => {
    element.textContent = t(hint.key, hint.args);
  };
  const hide = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    element.style.display = 'none';
  };

  return {
    update(hint) {
      if (hint === null) {
        current = null;
        hide();
        return;
      }
      // A whole state sent again carries the same message: its time goes on.
      if (hint.id === current?.id) return;
      hide();
      current = hint;
      write(hint);
      element.style.display = 'block';
      timer = setTimeout(() => {
        hide();
        changed();
      }, hint.ms);
    },
    translate() {
      if (current) write(current);
    },
    shown: () => (element.style.display === 'none' ? [] : [element]),
  };
}
