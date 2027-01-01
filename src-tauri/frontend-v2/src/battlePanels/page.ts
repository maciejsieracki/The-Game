/**
 * battlePanels/page.ts — page of the window over the 3D battle (R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224).
 *
 * The window belongs to `src-tauri/src/gpu3d/panel_window.rs`. It sends the state of the panels (event `STATE`); this
 * page draws them with the ported panels of the web and answers where they are. The window is shown only after that
 * answer, and only the panels that take the mouse there keep it from the map. No rule of the game is counted here.
 *
 * A state carries only the parts of `panels` that changed (all of them for a new page and a new battle). Rust sends the
 * next one after the answer to the last one, so every state is answered. The same window shows the message of a
 * refused click on the map (`mapHint.ts`) and the tooltip of the veteran stars (`veteranTip.ts`), also without a
 * battle.
 */
import { createTauriTransport } from '../controller/transport.ts';
import { getLanguage, setLanguage, t } from '../i18n';
import { layoutSiegeHud1E, mountSiegeHud1E, setSiegeHudVisible, updateSiegeHud1E } from '../ui/siegeHud1E';
import type { SiegeHudState } from '../ui/siegeHud1E';
import type { BattleMinimapViewport } from '../ui/battleMinimap';
import { mountMapHint } from './mapHint';
import type { MapHint } from './mapHint';
import { mountVeteranTip } from './veteranTip';
import type { VeteranTip } from './veteranTip';
import { mountBattleLayer } from './battleLayer';
import type { CameraState, CardState, LabelsState } from './battleLayer';
import { mountTempoMinimap } from './tempoMinimap';
import type { FieldState, MapUnit, TempoState } from './tempoMinimap';

/** `STATE_EVENT` and `COMMAND` in `panel_window.rs`. */
const STATE = 'battle-panels://state';
const COMMAND = 'battle_panels';

/** `SiegeHud` in `battle_panels.rs`. */
type SiegeHud = Omit<SiegeHudState, 'cityName' | 'breachLabel'> & {
  cityName: string | null;
  wallState: 'gateBreached' | 'segmentDamaged' | 'whole';
};

/** `for_page` in `battle_panels.rs`. */
interface Panels {
  /** `null` = a battle without a wall. */
  siege: SiegeHud | null;
  /** Number of the battle, given back with each input. */
  battle: number;
  tempo: TempoState;
  field: FieldState;
  units: MapUnit[];
  viewport: BattleMinimapViewport;
  /** The message of a click on the map (`gpu3d/hint.rs`); `null` = none. */
  hint?: MapHint | null;
  /** The tooltip of the veteran stars under the cursor; `null` = none. */
  veteranTip?: VeteranTip | null;
  turn: number;
  labels: LabelsState;
  /** `null` = no label. */
  camera: CameraState | null;
  card: CardState | null;
  cursor: readonly [x: number, y: number] | null;
}

/** `State` in `panel_window.rs`. */
interface PanelsState {
  seq: number;
  language: string | null;
  panels: Partial<Panels>;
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
/** The parts received so far. */
const known: Partial<Panels> = {};
let language: string | null | undefined;

function answer(input: Readonly<Record<string, unknown>>): void {
  transport.invoke(COMMAND, { input }).catch((error: unknown) => console.error(`[battlePanels] ${String(error)}`));
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  input: boolean;
}

function box(element: HTMLElement, input: boolean): Rect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height, input };
}

/**
 * The rectangle of a panel, and of the parts inside a panel that does not take the mouse but whose own
 * `pointer-events` is set to take it (the web's `pointer-events: auto` inside a `none` bar, `battleScene.ts:3248`).
 * An empty value is not an explicit one: jsdom does not inherit `pointer-events`, a browser never leaves it empty.
 */
function rectsOf(panel: HTMLElement): Rect[] {
  const own = box(panel, getComputedStyle(panel).pointerEvents !== 'none');
  if (own.input) return [own];
  const inside = Array.from(panel.querySelectorAll<HTMLElement>('*'))
    .filter((element) => {
      const value = getComputedStyle(element).pointerEvents;
      return value !== '' && value !== 'none';
    })
    .map((element) => box(element, true));
  return [own, ...inside];
}

/** Where the panels are and whether they take the mouse, as the browser sees them. */
function report(): void {
  if (!drawn) return;
  const panels = known.siege ? Array.from(document.querySelectorAll<HTMLElement>('[data-siege-panel]')) : [];
  if (known.tempo) panels.push(minimap.element, ...layer.shown());
  panels.push(...hint.shown(), ...veteranTip.shown());
  answer({ kind: 'layout', seq: drawn, rects: panels.flatMap(rectsOf) });
}

function drawSiege(hud: SiegeHud | null): void {
  setSiegeHudVisible(hud !== null);
  if (!hud) return;
  const { wallState, cityName, ...siege } = hud;
  updateSiegeHud1E({ ...siege, cityName: cityName ?? t('bpan-no-data'), breachLabel: t(WALL_STATE[wallState]) });
}

/** Draws the changed parts; new texts change them all. */
function draw(news: Partial<Panels>, texts: boolean): void {
  if (texts) hint.translate();
  if (news.hint !== undefined) hint.update(news.hint);
  if (texts) veteranTip.translate();
  if (news.veteranTip !== undefined) veteranTip.update(news.veteranTip);
  if (news.battle !== undefined) {
    minimap.reset();
    layer.reset();
  }
  if (known.siege !== undefined && (texts || news.siege !== undefined)) drawSiege(known.siege);
  const { tempo, field, units, viewport, turn, labels, camera, card, cursor } = known;
  minimap.element.style.display = tempo ? 'flex' : 'none';
  if (tempo && (texts || news.tempo)) minimap.drawTempo(tempo);
  if (field && units && viewport && (news.field || news.units || news.viewport)) minimap.drawMinimap(field, units, viewport);
  if (tempo && turn !== undefined && (texts || news.tempo || news.turn !== undefined)) layer.drawPause(tempo.paused, turn, tempo.speedMul);
  if (texts) layer.translate();
  if (labels && news.labels) layer.drawLabels(labels, camera ?? null);
  else if (news.camera !== undefined) layer.moveCamera(news.camera);
  if (card !== undefined && (texts || news.card !== undefined)) layer.drawCard(card);
  if (cursor !== undefined && news.cursor !== undefined) layer.moveCard(cursor);
}

function show(state: PanelsState): void {
  Object.assign(known, state.panels);
  drawn = state.seq;
  try {
    const texts = state.language !== language;
    if (texts) {
      setLanguage(state.language ?? navigator.languages);
      document.documentElement.lang = getLanguage();
    }
    language = state.language;
    draw(state.panels, texts);
  } finally {
    report();
  }
}

// The layer of the web battle (`this.overlay`, `battleScene.ts:2819-2829`), without its dark background.
const overlay = document.body.appendChild(document.createElement('div'));
Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '9999' });
mountSiegeHud1E(overlay, {});
layoutSiegeHud1E(LAYOUT);
setSiegeHudVisible(true);
const minimap = mountTempoMinimap(overlay, (input) => answer({ kind: 'input', battle: known.battle, input }));
minimap.element.style.display = 'none';
const layer = mountBattleLayer(overlay);
// On <html> like the web, not in the layer of the battle.
const hint = mountMapHint(document.documentElement, report);
const veteranTip = mountVeteranTip(document.documentElement);
window.addEventListener('resize', report);
// The battle starts its sounds at the first press on its overlay (`battleScene.ts:3523`); `main` owns them. This
// window never has the keyboard (`focusable(false)` in `panel_window.rs`).
window.addEventListener('pointerdown', () => {
  if (known.battle !== undefined) answer({ kind: 'input', battle: known.battle, input: { do: 'gesture' } });
}, true);
transport
  .listen<PanelsState>(STATE, show)
  .then(() => answer({ kind: 'ready' }))
  .catch((error: unknown) => console.error(`[battlePanels] ${String(error)}`));
