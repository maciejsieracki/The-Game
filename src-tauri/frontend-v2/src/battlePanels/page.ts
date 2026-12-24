/**
 * battlePanels/page.ts — page of the window over the 3D battle (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224).
 *
 * The window belongs to `src-tauri/src/gpu3d/panel_window.rs`. It sends the state of the panels (event `STATE`); this
 * page draws them with the ported panels of the web and answers where they are. The window is shown only after that
 * answer, and only the panels that take the mouse there keep it from the map. No rule of the game is counted here.
 */
import { createTauriTransport } from '../controller/transport.ts';
import { setLanguage, t } from '../i18n';
import { layoutSiegeHud1E, mountSiegeHud1E, setSiegeHudVisible, updateSiegeHud1E } from '../ui/siegeHud1E';
import type { SiegeHudState } from '../ui/siegeHud1E';

/** `STATE_EVENT` and `COMMAND` in `panel_window.rs`. */
const STATE = 'battle-panels://state';
const COMMAND = 'battle_panels';

/** `SiegeHud` in `battle_panels.rs`. */
type SiegeHud = Omit<SiegeHudState, 'cityName' | 'breachLabel'> & {
  cityName: string | null;
  wallState: 'gateBreached' | 'segmentDamaged' | 'whole';
};

/** `State` in `panel_window.rs`. */
interface PanelsState {
  seq: number;
  language: string | null;
  panels: { siege: SiegeHud };
}

const WALL_STATE = {
  gateBreached: 'bpan-gate-breached',
  segmentDamaged: 'bpan-segment-damaged',
  whole: 'bpan-city-wall',
} as const;

/**
 * Web `_syncSiegeHudLayout` (`battleScene.ts:13851-13870` @07d2fbd72) in a storm without a commander: no roster on the
 * left, `BATTLE_HEADER_H + 8` (`:866-869`, `:13846`) under the top bar.
 */
const LAYOUT = { rosterLeftPx: 16, railRightPx: 88, topPanelPx: 68 + 38 + 8, bottomReservePx: 0 };

const transport = createTauriTransport();
/** Number of the drawn state, 0 = none. */
let drawn = 0;

function answer(input: Readonly<Record<string, unknown>>): void {
  transport.invoke(COMMAND, { input }).catch((error: unknown) => console.error(`[battlePanels] ${String(error)}`));
}

/** Where the panels are and whether they take the mouse, as the browser sees them. */
function report(): void {
  if (!drawn) return;
  const rects = Array.from(document.querySelectorAll<HTMLElement>('[data-siege-panel]'), (panel) => {
    const { x, y, width, height } = panel.getBoundingClientRect();
    return { x, y, width, height, input: getComputedStyle(panel).pointerEvents !== 'none' };
  });
  answer({ kind: 'layout', seq: drawn, rects });
}

function show(state: PanelsState): void {
  setLanguage(state.language ?? navigator.languages);
  const { wallState, cityName, ...siege } = state.panels.siege;
  updateSiegeHud1E({ ...siege, cityName: cityName ?? t('bpan-no-data'), breachLabel: t(WALL_STATE[wallState]) });
  drawn = state.seq;
  report();
}

// The layer of the web battle (`this.overlay`, `battleScene.ts:2819-2829`), without its dark background.
const overlay = document.body.appendChild(document.createElement('div'));
Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '9999' });
mountSiegeHud1E(overlay, {});
layoutSiegeHud1E(LAYOUT);
setSiegeHudVisible(true);
window.addEventListener('resize', report);
transport
  .listen<PanelsState>(STATE, show)
  .then(() => answer({ kind: 'ready' }))
  .catch((error: unknown) => console.error(`[battlePanels] ${String(error)}`));
