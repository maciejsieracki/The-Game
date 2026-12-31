/**
 * battlePanels/tempoMinimap.ts - the web panel "Tempo + minimap" (R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224).
 *
 * Port of `_buildMinimapOverlay`, `_syncTempoPanelHighlight`, `_drawMinimap` and `_syncMinimapPosition`
 * (`gra/src/battle/battleScene.ts:11756-11965`, `:14523-14539` @07d2fbd72) with the styles of `battleHudTheme.ts` and
 * the canvas of `battleMinimap.ts`. The numbers come from Rust (`BattleField` in `battle_panels.rs`); clicks and drags go
 * back to Rust, which owns the camera, the pause and the speed.
 *
 * Differences:
 * - no header of the deployment: a storm in the 3D window has none;
 * - the AUTO button only shows the mode (always AUTO here) and is disabled: the manual command is not in the port.
 */
import { t } from '../i18n';
import {
  BATTLE_ENEMY, BATTLE_FONT, BATTLE_PLAYER, BATTLE_TEXT_DIM, TEMPO_SVG, applyMinimap1E, applyTempoBtn1E,
  applyTempoMinimapOuterPanel1E, applyTempoRow1E,
} from '../ui/battleHudTheme';
import { MINIMAP_H, MINIMAP_W, drawBattleMinimap, minimapPixelToTile } from '../ui/battleMinimap';
import type { BattleMinimapData, BattleMinimapViewport } from '../ui/battleMinimap';

/** `battleScene.ts:890`, `:11757`. */
const TEMPO_PANEL_W = 236;
const TEMPO_ROW_H = 42;

/** `Tempo` in `battle_panels.rs`. */
export interface TempoState {
  paused: boolean;
  speedIdx: number;
  speedMax: number;
  speedMul: number;
}

/** `Field` in `battle_panels.rs`: one digit of `terrain` is one tile. */
export interface FieldState {
  cols: number;
  rows: number;
  terrain: string;
}

/** `MapUnit` in `battle_panels.rs`: column, row, on the side of the player. */
export type MapUnit = readonly [q: number, r: number, player: boolean];

/** `PanelInput` in `panel_window.rs`. */
export type PanelInput =
  | { do: 'pause' | 'slower' | 'faster' | 'grab' }
  | { do: 'drag'; dx: number; dy: number }
  | { do: 'go'; col: number; row: number };

export interface TempoMinimap {
  readonly element: HTMLDivElement;
  /** Another battle: a drag of the last one is over. */
  reset(): void;
  drawTempo(tempo: TempoState): void;
  drawMinimap(field: FieldState, units: readonly MapUnit[], viewport: BattleMinimapViewport): void;
}

export function mountTempoMinimap(overlay: HTMLElement, send: (input: PanelInput) => void): TempoMinimap {
  const wrap = document.createElement('div');
  Object.assign(wrap.style, {
    position: 'absolute', right: '16px', bottom: '16px',
    width: TEMPO_PANEL_W + 'px', height: (TEMPO_ROW_H + MINIMAP_H) + 'px',
    zIndex: '10008', display: 'flex', flexDirection: 'column',
  });
  applyTempoMinimapOuterPanel1E(wrap);
  overlay.appendChild(wrap);

  const tempoRow = document.createElement('div');
  applyTempoRow1E(tempoRow);
  const tempoLbl = document.createElement('span');
  Object.assign(tempoLbl.style, {
    font: '700 9px ' + BATTLE_FONT, letterSpacing: '0.1em', textTransform: 'uppercase',
    color: BATTLE_TEXT_DIM, marginRight: '2px', flexShrink: '0',
  });
  tempoRow.appendChild(tempoLbl);
  const mkTempoBtn = (svg: string, onClick: (() => void) | null): HTMLButtonElement => {
    const b = document.createElement('button');
    applyTempoBtn1E(b);
    b.innerHTML = svg;
    b.onclick = onClick;
    tempoRow.appendChild(b);
    return b;
  };
  const pauseBtn = mkTempoBtn(TEMPO_SVG.pause, () => send({ do: 'pause' }));
  const minusBtn = mkTempoBtn(TEMPO_SVG.minus, () => send({ do: 'slower' }));
  const plusBtn = mkTempoBtn(TEMPO_SVG.plus, () => send({ do: 'faster' }));
  const tempoSpacer = document.createElement('span');
  tempoSpacer.style.flex = '1';
  tempoRow.appendChild(tempoSpacer);
  const autoBtn = mkTempoBtn(TEMPO_SVG.computer, null);
  autoBtn.disabled = true;
  wrap.appendChild(tempoRow);

  const canvasBox = document.createElement('div');
  Object.assign(canvasBox.style, {
    position: 'relative', flex: '1', cursor: 'crosshair', borderTop: 'none',
  });
  applyMinimap1E(canvasBox);
  canvasBox.style.borderTop = 'none';
  canvasBox.style.borderRadius = '0';
  const canvas = document.createElement('canvas');
  canvas.width = MINIMAP_W;
  canvas.height = MINIMAP_H;
  Object.assign(canvas.style, { display: 'block', width: '100%', height: '100%' });
  canvasBox.appendChild(canvas);
  wrap.appendChild(canvasBox);

  /** The drawn minimap. */
  let data: BattleMinimapData | null = null;
  let terrain = { text: '', tiles: [] as number[] };
  /** `_minimapDragStart`; the camera of that moment stays in Rust. */
  let dragStart: { x: number; y: number } | null = null;
  canvasBox.addEventListener('pointerdown', (e: PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragStart = { x: e.clientX, y: e.clientY };
    send({ do: 'grab' });
    canvasBox.setPointerCapture(e.pointerId);
  });
  canvasBox.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const rectW = canvas.clientWidth || MINIMAP_W;
    const rectH = canvas.clientHeight || MINIMAP_H;
    send({ do: 'drag', dx: dx / rectW, dy: dy / rectH });
  });
  canvasBox.addEventListener('pointerup', (e: PointerEvent) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    if (dx * dx + dy * dy < 36 && data) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const tile = minimapPixelToTile(px, py, data, canvas.clientWidth || MINIMAP_W, canvas.clientHeight || MINIMAP_H);
      if (tile) send({ do: 'go', ...tile });
    }
    dragStart = null;
    try { canvasBox.releasePointerCapture(e.pointerId); } catch { /* no-op */ }
  });

  // `_syncMinimapPosition` in the fight: no Reset/Start cluster under the panel.
  Object.assign(wrap.style, { left: 'auto', right: '16px', bottom: '16px', zIndex: '100060' });

  return {
    element: wrap,
    reset(): void {
      dragStart = null;
    },
    drawTempo({ paused, speedIdx, speedMax, speedMul }): void {
      const speed = '\u00D7' + speedMul;
      tempoLbl.textContent = t('bpan-tempo');
      applyTempoBtn1E(pauseBtn, { active: paused });
      pauseBtn.title = t('bpan-pause');
      pauseBtn.style.opacity = '1';
      applyTempoBtn1E(minusBtn, { active: false });
      minusBtn.title = t('bpan-slower', { speed });
      minusBtn.style.opacity = speedIdx === 0 ? '0.42' : '1';
      applyTempoBtn1E(plusBtn, { active: false });
      plusBtn.title = t('bpan-faster', { speed });
      plusBtn.style.opacity = speedIdx >= speedMax ? '0.42' : '1';
      applyTempoBtn1E(autoBtn, { active: true, auto: true });
      autoBtn.title = t('bpan-auto');
      autoBtn.style.cursor = 'default';
      autoBtn.style.opacity = '1';
    },
    drawMinimap(field, units, viewport): void {
      if (field.terrain !== terrain.text) terrain = { text: field.terrain, tiles: Array.from(field.terrain, Number) };
      data = {
        cols: field.cols,
        rows: field.rows,
        terrain: terrain.tiles,
        units: units.map(([q, r, player]) => ({ q, r, color: player ? BATTLE_PLAYER : BATTLE_ENEMY })),
        viewport,
      };
      const ctx = canvas.getContext('2d');
      if (ctx) drawBattleMinimap(ctx, data);
    },
  };
}
