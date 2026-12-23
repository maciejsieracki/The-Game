/**
 * controller/cameraKeys.ts — pan keys of the 3D map pressed in this window (R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223).
 *
 * The web camera listens for keys on `window` (`gra/src/render/camera.ts:222-231` @07d2fbd72), so the map pans
 * whichever element was clicked. Here the panels and the map are two windows: `public/map3d/input.js` sends the
 * keys of the map window, this module those of `main`. Rust accepts only the keys listed here
 * (`src-tauri/src/gpu3d/camera.rs`, `PAN_KEYS`) and releases all of them when the focus goes from one window to
 * the other. The open city panel and a battle are handled in Rust too, for both windows.
 */
import { TAURI_GPU3D_INPUT } from './cameraFocus.ts';
import type { Transport } from './transport.ts';

/** `camera.ts:278-281`, lower-cased like there. */
const PAN_KEYS: ReadonlySet<string> = new Set([
  'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
]);

/** Fields that need the letters and arrows themselves: the selector of web `cityUxKeyboardBlockedTarget` (`cityUxFrame.ts:125`). */
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';

const isEditable = (target: EventTarget | null): boolean => target instanceof Element && target.closest(EDITABLE) !== null;

/**
 * Call once per window. `canPan` = a game is on and the 3D map is the view in use; in the 2D view the keys only
 * scroll the page. The default action is never prevented, like in the web.
 */
export function attachCameraKeys(transport: Pick<Transport, 'invoke'>, canPan: () => boolean): void {
  /** Keys sent as pressed: their release is sent even when a text field has the focus by then. */
  const held = new Set<string>();
  const send = (kind: 'keyDown' | 'keyUp', key: string): void => {
    transport.invoke<void>(TAURI_GPU3D_INPUT, { input: { kind, key } }).catch(() => {});
  };
  window.addEventListener('keydown', ({ key, target }) => {
    const name = String(key).toLowerCase();
    if (!PAN_KEYS.has(name) || !canPan() || isEditable(target)) return;
    held.add(name);
    send('keyDown', key);
  });
  window.addEventListener('keyup', ({ key, target }) => {
    const name = String(key).toLowerCase();
    if (!PAN_KEYS.has(name)) return;
    // Also a key pressed in the map window, whose last repeat may arrive after the focus change.
    if (held.delete(name) || (canPan() && !isEditable(target))) send('keyUp', key);
  });
  window.addEventListener('blur', () => held.clear());
}
