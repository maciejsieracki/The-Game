/**
 * controller/mapWindowKeys.ts — Escape, N and the save keys of the game, and the keys pressed in the 3D map window
 * (R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223). Web: one `keydown` listener on `window`,
 * `gra/src/main.ts:43908-44040` @07d2fbd72; Space of the same listener is `cameraFocus.ts`.
 *
 * In the web the map and the panels are one page. Here `public/map3d/input.js` sends Space, Escape, N, Ctrl or Meta
 * with S or L, and the keys of the "city or unit?" window to Rust, which passes them on to this window (`src-tauri/src/gpu3d/window_keys.rs`).
 * They are replayed as a DOM event of this page, so an open panel and the handlers below see the same key once, in
 * the same order, whichever window had the focus. `main` sends back only an Escape that no panel took: the map
 * window drops the selection.
 */
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { isCityUnitPickOpen } from '../ui/cityUnitPick';
import { isEscapeOverlayStackActive } from '../ui/escapeOverlayStack';
import type { EngineCommand } from './bridgeTypes.ts';
import { isTextInput } from './cameraFocus.ts';
import { isReplayed, markReplayed } from './cameraKeys.ts';
import { foundFirstCityAvailability } from './foundFirstCity.ts';
import type { FirstCityState } from './foundFirstCity.ts';
import type { Transport } from './transport.ts';

/** `KEY_EVENT` in `window_keys.rs`. */
export const EVENT_MAP_KEY = 'map3d://key';

/** `MapKey` in `window_keys.rs`: the fields of the DOM event that the handlers read. */
interface MapKey {
  key: string;
  code: string;
  repeat: boolean;
  /** The modifiers, only with a save key. */
  ctrlKey?: boolean;
  metaKey?: boolean;
  /** Escape under a battle: only for an overlay of this window, never for the map. */
  overlayOnly?: boolean;
}

/** Keys the web listener handles before N; they matter where the layout puts another letter on the N key. */
const BEFORE_N: ReadonlySet<string> = new Set(['g', 'f', 'm', 'b']);

export interface GameKeyActions {
  /** Escape that no open panel took (`escapeOverlayStack.ts` stops it): `dismissPlayerUnitSelectionIfAny`, `:43925`. */
  dismissSelection(): void;
  /** `advanceSeat`, `:44034`. */
  endTurn(): void;
  /** `doQuickSave(true)`, `:44015`. */
  quickSave(): void;
  /** `openLoadGameDialog(true)`, `:44022`; `fromMap` = the key was pressed in the 3D window. */
  openLoadList(fromMap: boolean): void;
}

/** Call once per window. */
export function attachGameKeys(actions: GameKeyActions): void {
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!event.defaultPrevented) actions.dismissSelection();
      return;
    }
    const key = event.key.toLowerCase();
    // `:44012-44024`: before N, no look at repeats or text fields. The branches of F and M (`:43954-43977`) stand
    // before these and take their key codes whatever the letter, so a layout with S or L there never saves or loads.
    if ((event.ctrlKey || event.metaKey) && (key === 's' || key === 'l') && event.code !== 'KeyF' && event.code !== 'KeyM') {
      event.preventDefault();
      if (key === 's') actions.quickSave();
      else actions.openLoadList(isReplayed(event));
      return;
    }
    if ((event.code !== 'KeyN' && key !== 'n') || BEFORE_N.has(key) || isTextInput(document.activeElement)) return;
    event.preventDefault();
    // Repeats too, like in the web: `endTurn` refuses them while a turn is ending.
    actions.endTurn();
  });
}

/** Call once per window. `canUse` = a game is on and the 3D map is the view in use. */
export function listenMapKeys(transport: Pick<Transport, 'listen'>, canUse: () => boolean): void {
  transport.listen<MapKey>(EVENT_MAP_KEY, ({ key, code, repeat, ctrlKey, metaKey, overlayOnly }) => {
    // The stack of the web closes its top overlay and stops the key (`escapeOverlayStack.ts:59-66`); with no overlay
    // the listener of the game does nothing under a battle (`dismissPlayerUnitSelectionIfAny`, `main.ts:7138`).
    if (!canUse() || (overlayOnly && !isEscapeOverlayStackActive())) return;
    const init = { key, code, repeat, ctrlKey: !!ctrlKey, metaKey: !!metaKey, cancelable: true };
    const choosing = isCityUnitPickOpen();
    if (key.startsWith('Arrow')) {
      // From tile to tile (`ui/cityUnitPick.ts`, listener on `document`). It must not bubble to `cameraKeys.ts`: the
      // map window has already sent the key to the camera.
      if (choosing) document.dispatchEvent(new KeyboardEvent('keydown', init));
      return;
    }
    const focused = document.activeElement;
    const tile = choosing ? focused?.closest<HTMLElement>('.civ-cup button') : null;
    if (key === 'Enter' && !tile) return; // it belongs to no other control: the click on the map took the focus away
    // In the web the click on the map has taken the focus from a text field or a button.
    if (!tile && focused instanceof HTMLElement) focused.blur();
    const free = (tile ?? document.body).dispatchEvent(markReplayed(new KeyboardEvent('keydown', { ...init, bubbles: true })));
    // The browser presses the focused button only for its own keys, not for a replayed event. Now, not on release as
    // for Space of its own: by then the keyboard may be in the other window.
    if (free && (key === ' ' || key === 'Enter')) tile?.click();
  }).catch(() => {});
}

export interface EndTurnDeps<S> {
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** A saved game is being loaded: the engine may already hold it while the old session is still shown. */
  isLoading(): boolean;
  send(command: EngineCommand): Promise<{ result: { state?: S }; sessionGeneration?: number }>;
  /** `render_session` of the given session, decoded. */
  renderSession(sessionGeneration: number): Promise<RenderSessionSnapshot>;
  /** Shows the session view of the new turn. */
  present(state: S, rendered: RenderSessionSnapshot): void;
}

export interface EndTurn {
  run(): Promise<void>;
  /** Web `endTurnInProgress`. */
  readonly busy: boolean;
  /** Resolves when the running end of turn is over, also a refused one; `null` = none is running. */
  readonly running: Promise<void> | null;
}

/**
 * Web `advanceSeat` (`:43815`) for one human seat. The guards that need the engine (battle, game over) are its own:
 * it refuses `advance_turn` and nothing changes.
 */
export function createEndTurn<S extends FirstCityState>(deps: EndTurnDeps<S>): EndTurn {
  let running: Promise<void> | null = null;
  const advance = async (generation: number): Promise<void> => {
    const current = await deps.send({ kind: 'get_state' });
    // `advance_turn` names no session: it must not end a turn of a game that is not shown. Checked after the answer,
    // so a load begun before N or while the answer was on its way counts too.
    if (deps.isLoading() || current.sessionGeneration !== generation || deps.sessionGeneration() !== generation) {
      console.warn('[EndTurn] blocked: another session');
      return;
    }
    if (foundFirstCityAvailability(current.result.state).available) { // `isAwaitingFirstPlayerCity`, `:37972`
      console.warn('[EndTurn] blocked: awaitingFirstPlayerCity');
      return;
    }
    const { state } = (await deps.send({ kind: 'advance_turn' })).result;
    const rendered = await deps.renderSession(generation);
    if (state && generation === deps.sessionGeneration()) deps.present(state, rendered);
  };
  return {
    get busy() { return running !== null; },
    get running() { return running; },
    async run() {
      const generation = deps.sessionGeneration();
      if (running || generation === 0) return;
      running = advance(generation)
        .catch((error: unknown) => { console.warn('[EndTurn]', error); })
        .finally(() => { running = null; });
      await running;
    },
  };
}
