/**
 * battlePanels/battleLayer.ts - what lies over the field of the 3D battle and never takes the mouse
 * (R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225): the two signs of the pause, the numbers of damage and the card of the
 * unit under the cursor.
 *
 * Port of `gra/src/battle/battleScene.ts` @07d2fbd72: `pauseHud` (`:2898-2909`), the top bar up to `_topPauseBadge`
 * (`:2963-3046`), `_spawnDamageLabel` (`:9940`), `_spawnWallLabel` (`:7814`), `_tickFloatLabels` (`:9366`),
 * `worldToScreen` (`:20697`), `_hoverTooltip` (`:3398-3404`), `_unitTooltipHtml` (`:12035`) and `_showHoverTooltip`
 * (`:12111`). The values come from Rust (`battle_layer.rs`), which also decides when a card opens and closes.
 *
 * A label comes once, with its place on the field. This page moves it in each of its own frames, as the web does, and
 * takes the camera from Rust when it has moved.
 */
import { t, tryT } from '../i18n';
import {
  BATTLE_FONT, BATTLE_FONT_TITLE, BATTLE_GOLD, BATTLE_GOLD_DIM, BATTLE_TEXT, applyTopBar1E,
} from '../ui/battleHudTheme';
import { dataSlug, dataText } from '../ui/dataText';

/** `:866-869`. */
const BATTLE_TOP_BAR_H = 68;
const BATTLE_HEADER_H = BATTLE_TOP_BAR_H + 38;

/** `:9967`, `:9969`, `:7826`, `:7828`. */
const LABEL_MS = 2000;
const LABEL_RISE = 0.00012;

/** `Labels` in `battle_layer.rs`. */
export interface LabelsState {
  now: number;
  list: readonly {
    id: number;
    kind: 'own' | 'enemy' | 'wall' | 'wallFallen';
    loss: string | null;
    at: readonly [x: number, y: number, z: number];
    start: number;
  }[];
}

/** `projectionMatrix * matrixWorldInverse`, column by column. */
export type CameraState = readonly number[];

/** `TerrainPart` in `battle_layer.rs`. */
type TerrainPart =
  | { kind: 'ford' | 'shore' }
  | { kind: 'defence'; pct: number; ranged: boolean }
  | { kind: 'range'; delta: number }
  | { kind: 'blocked'; mounted: boolean }
  | { kind: 'cost'; cost: number; mult: number | null };

/** `Card` in `battle_layer.rs`. */
export interface CardState {
  name: string;
  category: string;
  role: 'mounted' | 'ranged' | 'front' | null;
  hp: number;
  hpMax: number;
  hpPct: number;
  moralePct: number;
  ammoPct: number | null;
  stance: 'out' | 'routed' | 'noOrder';
  terrain: readonly TerrainPart[];
}

export interface BattleLayer {
  /** What the window has to show where a window cannot be transparent; the numbers move too fast for that. */
  shown(): HTMLElement[];
  /** Another battle. */
  reset(): void;
  drawPause(paused: boolean, turn: number, speedMul: number): void;
  drawLabels(labels: LabelsState, camera: CameraState | null): void;
  moveCamera(camera: CameraState | null): void;
  /** New texts for the labels that are there. */
  translate(): void;
  drawCard(card: CardState | null): void;
  moveCard(cursor: readonly [x: number, y: number] | null): void;
}

type Label = LabelsState['list'][number];

/**
 * `battleLossTextColor` (web `battleHudTheme.ts:33-43`): losses of the player red, of the enemy yellow. Not in
 * `ui/battleHudTheme.ts`, which is a checked copy of an older pin.
 */
const LABEL_COLOR = { own: '#ff7070', enemy: '#ffd54a', wall: '#ff8800', wallFallen: '#ff4400' } as const;

const RED = '#e08a8a';
const GREEN = '#7ad0a0';
const YELLOW = '#e8c878';
const DIM = '#8a8070';

const ICON_HP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 6v12M6 12h12"/></svg>';
const ICON_MORALE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 21V4l12 2v9l-12-2"/></svg>';
const ICON_AMMO = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 19 19 5M15 5h4v4"/><path d="M9 5H5v4"/></svg>';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** `buildTerrainTerenTooltipParts` (`battleTerrainTooltip.ts:36-89`): the text and the colour of one part. */
function terrainPart(part: TerrainPart): { text: string; color: string } {
  switch (part.kind) {
    case 'ford': return { text: t('bpan-terrain-ford'), color: RED };
    case 'shore': return { text: t('bpan-terrain-shore'), color: GREEN };
    case 'defence': return {
      text: t(part.ranged ? 'bpan-terrain-defence-ranged' : 'bpan-terrain-defence', { pct: part.pct }),
      color: GREEN,
    };
    case 'range': return {
      text: t('bpan-terrain-range', { delta: `${part.delta > 0 ? '+' : ''}${part.delta}` }),
      color: part.delta > 0 ? GREEN : RED,
    };
    case 'blocked': return { text: t(part.mounted ? 'bpan-terrain-blocked-mounted' : 'bpan-terrain-blocked'), color: RED };
    case 'cost': return {
      text: part.mult === null
        ? t('bpan-terrain-cost', { cost: String(part.cost) })
        : t('bpan-terrain-cost-mounted', { cost: String(part.cost), mult: String(part.mult) }),
      color: YELLOW,
    };
  }
}

const ROLE = { mounted: 'bpan-role-mounted', ranged: 'bpan-role-ranged', front: 'bpan-role-front' } as const;
const STANCE = { out: 'bpan-stance-out', routed: 'bpan-stance-routed', noOrder: 'bpan-stance-no-order' } as const;

/** `_unitTooltipHtml`. */
function cardHtml(card: CardState): string {
  const role = card.role ? t(ROLE[card.role]) : t('bpan-no-data');
  const subtitle = card.category ? dataText(tryT, `bpan-category-${card.category}`, card.category) + ' \u00B7 ' + role : role;
  const terrain = card.terrain.map(terrainPart);
  // `terrainTerenTooltipColor`.
  const terrainColor = [RED, YELLOW].find((color) => terrain.some((part) => part.color === color)) ?? GREEN;

  const row = (label: string, value: string, color = '#e8e0c8'): string =>
    '<div style="display:flex;align-items:flex-start;gap:10px;font-size:12px;line-height:1.35;">' +
    '<span style="color:#8a8070;min-width:58px;letter-spacing:.04em;text-transform:uppercase;font-size:10px;font-weight:700;padding-top:1px;">' + escapeHtml(label) + '</span>' +
    '<span style="color:' + color + ';flex:1;">' + escapeHtml(value) + '</span></div>';
  const statCell = (color: string, icon: string, label: string, pct: number): string =>
    '<div class="tnum" style="display:flex;align-items:center;gap:6px;font-size:12px;">' +
    '<span style="color:' + color + ';display:inline-flex;line-height:0;">' + icon + '</span>' +
    '<span style="color:#8a8070;">' + escapeHtml(label) + '</span>' +
    '<b style="margin-left:auto;color:#e8e0c8;">' + pct + '%</b></div>';
  const cells = [
    statCell('#4caf50', ICON_HP, t('bpan-health'), card.hpPct),
    statCell('#ffd54a', ICON_MORALE, t('bpan-morale'), card.moralePct),
  ];
  if (card.ammoPct !== null) cells.push(statCell('#c8a878', ICON_AMMO, t('bpan-ammo'), card.ammoPct));

  return (
    '<div style="padding:11px 14px 9px;border-bottom:1px solid rgba(232,216,138,0.2);background:linear-gradient(90deg,rgba(58,106,208,0.14),transparent);border-radius:10px 10px 0 0;">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
    '<span style="font-family:' + BATTLE_FONT_TITLE + ';font-size:15px;color:#cfe0f4;">' + escapeHtml(dataText(tryT, `data-unit-${dataSlug(card.name)}`, card.name)) + '</span>' +
    '<span class="tnum" style="font-size:12px;font-weight:700;color:' + BATTLE_GOLD + ';white-space:nowrap;">' + card.hp + ' / ' + card.hpMax + '</span>' +
    '</div>' +
    '<div style="font-size:11px;color:#8a8070;margin-top:2px;">' + escapeHtml(subtitle) + '</div>' +
    '</div>' +
    '<div style="padding:10px 14px;display:flex;flex-direction:column;gap:8px;">' +
    row(t('bpan-stance'), t(STANCE[card.stance])) +
    // No unit is in a group: only a commander makes groups.
    row(t('bpan-group'), '\u2014', DIM) +
    (terrain.length > 0 ? row(t('bpan-terrain'), terrain.map((part) => part.text).join(' \u00B7 '), terrainColor) : '') +
    '</div>' +
    '<div style="padding:9px 12px;border-top:1px solid rgba(232,216,138,0.16);display:grid;grid-template-columns:1fr 1fr;gap:7px 12px;">' +
    cells.join('') +
    '</div>'
  );
}

/** `overlay` = the layer of the web battle. */
export function mountBattleLayer(overlay: HTMLElement): BattleLayer {
  const pauseHud = document.createElement('div');
  Object.assign(pauseHud.style, {
    position: 'absolute', top: BATTLE_HEADER_H + 4 + 'px', left: '50%', transform: 'translateX(-50%)',
    padding: '5px 16px', background: 'rgba(60,20,20,0.85)', color: '#ffd54a',
    fontFamily: 'sans-serif', fontSize: '17px', fontWeight: 'bold',
    borderRadius: '6px', border: '1px solid rgba(255,213,74,0.6)',
    textShadow: '0 1px 3px #000', letterSpacing: '0.05em',
    pointerEvents: 'none', zIndex: '10006', display: 'none',
  });
  overlay.appendChild(pauseHud);

  // The left part of the top bar. The rest of the bar is not in the port yet; the turn and the speed keep the place
  // of the second sign and are not seen.
  const topBar = document.createElement('div');
  Object.assign(topBar.style, {
    position: 'fixed', top: '8px', left: '20px', right: '88px', height: BATTLE_TOP_BAR_H + 'px', display: 'flex',
    alignItems: 'center', justifyContent: 'space-between', padding: '8px 18px', zIndex: '10010',
    pointerEvents: 'none', gap: '8px', fontFamily: BATTLE_FONT, boxSizing: 'border-box',
  });
  applyTopBar1E(topBar);
  Object.assign(topBar.style, {
    background: 'transparent', backdropFilter: 'none', border: 'none', boxShadow: 'none', borderRadius: '0',
  });
  overlay.appendChild(topBar);
  const topLeft = document.createElement('div');
  Object.assign(topLeft.style, { display: 'flex', alignItems: 'center', gap: '12px', minWidth: '220px' });
  topBar.appendChild(topLeft);
  const turnLbl = document.createElement('span');
  Object.assign(turnLbl.style, {
    color: BATTLE_GOLD, fontFamily: BATTLE_FONT_TITLE, fontSize: '18px', fontWeight: 'bold', letterSpacing: '0.04em',
    textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.6)', visibility: 'hidden',
  });
  topLeft.appendChild(turnLbl);
  const speedLbl = document.createElement('span');
  Object.assign(speedLbl.style, {
    color: BATTLE_TEXT, fontFamily: BATTLE_FONT, fontSize: '13px', fontWeight: 'bold',
    background: 'rgba(0,0,0,0.35)', padding: '4px 10px', borderRadius: '8px',
    border: '1px solid ' + BATTLE_GOLD_DIM, visibility: 'hidden',
  });
  topLeft.appendChild(speedLbl);
  const pauseBadge = document.createElement('span');
  Object.assign(pauseBadge.style, {
    display: 'none', color: BATTLE_GOLD, fontFamily: BATTLE_FONT, fontSize: '11px', fontWeight: 'bold',
    background: 'rgba(80,30,30,0.75)', padding: '2px 8px', borderRadius: '4px',
    border: '1px solid ' + BATTLE_GOLD_DIM, letterSpacing: '0.06em',
  });
  topLeft.appendChild(pauseBadge);

  // `_hoverTooltip`, on the page itself.
  const tip = document.createElement('div');
  Object.assign(tip.style, {
    position: 'fixed', display: 'none', pointerEvents: 'none', zIndex: '100020', fontFamily: BATTLE_FONT,
  });
  document.body.appendChild(tip);

  /** `this.floatLabels`; `since` on the clock of this page. */
  const labels = new Map<number, { label: Label; since: number; el: HTMLDivElement }>();
  let camera: CameraState | null = null;
  /** The frame of the browser that will move them. */
  let next = 0;

  const write = (el: HTMLElement, label: Label): void => {
    el.textContent = label.kind === 'wallFallen' ? t('bpan-wall-fallen')
      : label.kind === 'wall' ? t('bpan-wall-loss-tile', { loss: label.loss ?? '' }) : label.loss;
  };
  const spawn = (label: Label): HTMLDivElement => {
    const wall = label.kind === 'wall' || label.kind === 'wallFallen';
    const el = document.createElement('div');
    write(el, label);
    Object.assign(el.style, {
      position: 'absolute', pointerEvents: 'none', color: LABEL_COLOR[label.kind],
      fontFamily: 'sans-serif', fontSize: wall ? '13px' : '15px', fontWeight: 'bold',
      textShadow: '0 0 6px #000, 1px 1px 2px #000',
      whiteSpace: 'nowrap', transform: 'translate(-50%, -50%)', zIndex: '10010',
    });
    return overlay.appendChild(el);
  };
  /** `_tickFloatLabels` at this moment. */
  const tick = (): void => {
    const now = performance.now();
    for (const [id, { label, since, el }] of labels) {
      const age = now - since;
      const p = Math.min(1, age / LABEL_MS);
      if (p >= 1) {
        el.remove();
        labels.delete(id);
        continue;
      }
      if (!camera) continue;
      const m = camera;
      const [x, y0, z] = label.at;
      const y = y0 + age * LABEL_RISE;
      const along = (i: number): number => m[i]! * x + m[i + 4]! * y + m[i + 8]! * z + m[i + 12]!;
      const w = along(3);
      el.style.left = ((along(0) / w + 1) / 2) * window.innerWidth + 'px';
      el.style.top = ((-along(1) / w + 1) / 2) * window.innerHeight + 'px';
      el.style.opacity = String(1 - p * p);
    }
    if (labels.size && !next) next = requestAnimationFrame(() => { next = 0; tick(); });
  };

  return {
    shown: () => [pauseHud, pauseBadge, tip].filter((el) => el.style.display !== 'none'),
    reset(): void {
      for (const { el } of labels.values()) el.remove();
      labels.clear();
      // A battle can end while paused; the next state may not draw the signs (a message of the map).
      pauseHud.style.display = 'none';
      pauseBadge.style.display = 'none';
    },
    drawPause(paused, turn, speedMul): void {
      pauseHud.textContent = t('bpan-paused-key');
      pauseHud.style.display = paused ? 'block' : 'none';
      turnLbl.textContent = t('bpan-turn', { turn: String(turn) });
      speedLbl.textContent = 'x' + speedMul;
      pauseBadge.textContent = t('bpan-paused');
      pauseBadge.style.display = paused ? 'inline' : 'none';
    },
    drawLabels({ now, list }, view): void {
      camera = view;
      const alive = new Set(list.map(({ id }) => id));
      for (const [id, { el }] of labels) {
        if (alive.has(id)) continue;
        el.remove();
        labels.delete(id);
      }
      const here = performance.now();
      for (const label of list) {
        if (!labels.has(label.id)) labels.set(label.id, { label, since: here - (now - label.start), el: spawn(label) });
      }
      tick();
    },
    moveCamera(view): void {
      camera = view;
      tick();
    },
    translate(): void {
      for (const { label, el } of labels.values()) write(el, label);
    },
    drawCard(card): void {
      if (!card) {
        tip.style.display = 'none';
        return;
      }
      tip.innerHTML = cardHtml(card);
      Object.assign(tip.style, {
        display: 'block', padding: '0', width: '300px',
        background: 'linear-gradient(180deg,rgba(22,28,38,0.99),rgba(8,10,16,0.99))',
        border: '2px solid rgba(232,216,138,0.5)', borderRadius: '12px', boxShadow: '0 18px 44px rgba(0,0,0,0.75)',
        color: BATTLE_TEXT, overflow: 'hidden',
      });
    },
    moveCard(cursor): void {
      if (!cursor) return;
      tip.style.left = (cursor[0] + 14) + 'px';
      tip.style.top = (cursor[1] + 14) + 'px';
    },
  };
}
