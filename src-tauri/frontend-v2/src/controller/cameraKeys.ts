/**
 * controller/cameraKeys.ts — keys of the 3D map and of the battle pressed in this window
 * (R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223, R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224).
 *
 * The web listens for these keys on `window` (`gra/src/render/camera.ts:230-231`, `battle/battleScene.ts:3502-3512`
 * @07d2fbd72), so they work whichever element was clicked. Here the panels and the map are two windows:
 * `public/map3d/input.js` sends the keys of the map window, this module those of `main`, with the same payloads.
 * The map reads `key`, the pan of a battle `code`; Rust knows which of the two is on the screen. It accepts only the
 * keys listed here (`WindowInput::is_main_key`, `src-tauri/src/gpu3d/camera.rs`) and releases all of them when the focus
 * goes from one window to the other. The open city panel is handled in Rust too, for both windows.
 *
 * A battle keeps its keys from the page (`preventDefault`), so they do not scroll the panel with the focus. The map does
 * not: `camera.ts:222-223` only notes the key. The map window tells whether a battle is on (`EVENT_BATTLE`).
 */
import { TAURI_GPU3D_INPUT } from './cameraFocus.ts';
import type { Transport } from './transport.ts';

/** `BATTLE_EVENT` in `window_keys.rs`; payload: a battle covers the map (from its first frame until the map is back). */
export const EVENT_BATTLE = 'map3d://battle';

/** `camera.ts:278-281`, by `key`, lower-cased like there. */
const PAN_KEYS: ReadonlySet<string> = new Set([
  'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
]);

/** `battleScene.ts:10814-10825`, by `code`; its arrows have the same `key`. */
const PAN_CODES: ReadonlySet<string> = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const ARROW_CODES: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** `battleScene.ts:10802-10811`, by `key`: zoom of a battle, on the press only. */
const ZOOM_KEYS: ReadonlySet<string> = new Set(['+', '=', 'Add', '-', '_', 'Subtract']);

/** Fields that need the letters and arrows themselves: the selector of web `cityUxKeyboardBlockedTarget` (`cityUxFrame.ts:125`). */
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';

const isEditable = (target: EventTarget | null): boolean => target instanceof Element && target.closest(EDITABLE) !== null;

/** A key that pans a battle: the `code` alone, unlike the map (`_setPanKey`). */
const isBattlePan = (code: string): boolean => PAN_CODES.has(code) || ARROW_CODES.has(code);

const isPan = (key: string, code: string): boolean => PAN_KEYS.has(key.toLowerCase()) || PAN_CODES.has(code);

/** V speed, H bars, P pause (`battleScene.ts:10869-10919`), like `isBattleKey` of `input.js`. */
function isBattleKey(event: KeyboardEvent, key: string, code: string): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return ['v', 'h', 'p'].includes(key.toLowerCase()) || code === 'KeyV';
}

const replayed = new WeakSet<Event>();

/** Marks a key of the map window played again in this page: `input.js` has already sent it to Rust. */
export function markReplayed(event: KeyboardEvent): KeyboardEvent {
  replayed.add(event);
  return event;
}

/** The key was pressed in the map window. */
export function isReplayed(event: KeyboardEvent): boolean {
  return replayed.has(event);
}

/**
 * Call once per window. `canPan` = a game is on and the 3D map is the view in use; in the 2D view the keys only
 * scroll the page. `battleChanged` = whoever else in this window follows `EVENT_BATTLE`.
 */
export function attachCameraKeys(transport: Pick<Transport, 'invoke' | 'listen'>, canPan: () => boolean,
  battleChanged?: (open: boolean) => void): void {
  let battle = false;
  transport.listen<boolean>(EVENT_BATTLE, (open) => {
    battle = open;
    battleChanged?.(open);
  }).catch(() => {});
  const inBattle = (): boolean => battle && canPan();
  /**
   * Pan keys sent as pressed, physical key -> its `key`. Their release is sent even when a text field has the focus
   * by then or the key types another letter (layout switched, AltGr).
   */
  const held = new Map<string, string>();
  /** The fields as text, like in `input.js`. */
  const read = (event: KeyboardEvent): { key: string; code: string; id: string } => {
    const [key, code] = [String(event.key), String(event.code || '')];
    return { key, code, id: code || key.toLowerCase() };
  };
  const send = (input: { kind: string; key: string; code?: string }): void => {
    transport.invoke<void>(TAURI_GPU3D_INPUT, { input }).catch(() => {});
  };
  /** `cameraKey` of `input.js`: no `code` when there is none or it says the same as `key` (arrows). */
  const sendKey = (dir: 'Down' | 'Up', key: string, code: string): void => {
    send(!code || code === key ? { kind: `key${dir}`, key } : { kind: `code${dir}`, key, code });
  };
  window.addEventListener('keydown', (event) => {
    const { key, code, id } = read(event);
    const pan = isPan(key, code);
    const battleKey = isBattleKey(event, key, code);
    const zoom = ZOOM_KEYS.has(key);
    if (!pan && !battleKey && !zoom) return;
    if (replayed.has(event) || !canPan()) return;
    if (isEditable(event.target)) {
      // `_onKeyZoom` is the one listener of the battle that does not spare text fields. No `code`: it would pan.
      if (!zoom || !inBattle()) return;
      event.preventDefault();
      sendKey('Down', key, '');
      return;
    }
    if (inBattle() && (zoom || battleKey || isBattlePan(code))) event.preventDefault();
    if (pan) held.set(id, key);
    if (battleKey) send({ kind: 'battleKey', key, code });
    else sendKey('Down', key, code);
  });
  window.addEventListener('keyup', (event) => {
    const { key, code, id } = read(event);
    const pressed = held.get(id);
    held.delete(id);
    // `_onKeyPanUp`; the zoom, V, H and P have no `keyup` listener.
    if (inBattle() && isBattlePan(code) && !isEditable(event.target)) event.preventDefault();
    if (isPan(key, code)) {
      // Also a key pressed in the map window, whose last repeat may arrive after the focus change.
      if (pressed !== undefined || (canPan() && !isEditable(event.target))) sendKey('Up', key, code);
    } else if (pressed !== undefined) sendKey('Up', pressed, code);
  });
  window.addEventListener('blur', () => held.clear());
}
