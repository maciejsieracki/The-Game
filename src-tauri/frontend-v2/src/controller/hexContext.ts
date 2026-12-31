/**
 * controller/hexContext.ts: the hex context panel of the 3D map in `main`
 * (R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231).
 *
 * Web (pin `07d2fbd72`): a double click on a hex opens the card of the clicked hex in the left dock
 * (`main.ts:32721-32732`, `showHexContextPanel` `:13688`, `ui/sidePanelHud.ts` `buildContextCardHtml`); a single
 * left click on the map (not beside it, `:32384-32421`), the right button and other panels close it
 * (`hideHexContextPanel` `:13700`); it is rebuilt with every new state. There is no delay and nothing opens on hover.
 *
 * The map window reports the double click and the clicks which close the panel
 * (`src-tauri/src/gpu3d/hex_context.rs`); the data comes from the command `get_hex_context`.
 */
import { t } from '../i18n';
import { buildHexContextTooltipHtml } from '../ui/hexContextTooltip';
import { CIV_BRAND_SCOPE_VARS, ensureBrandRootTokens } from '../ui/brandTokenVars';
import { dataLabelText, localizeCityLabels, localizeHexView, type HexContextDto } from '../ui/hexContextText';
import { unitCardDockBottomCss, unitCardDockWidthCss, unitCardSafeTopCss } from '../ui/minimapLayout';
import { SIDE_PANEL_LEFT } from '../ui/sidePanelLayout';
import type { MapView } from './mapView';
import type { Transport } from './transport';

/** `HEX_CONTEXT_EVENT` in `hex_context.rs`. */
export const EVENT_HEX_CONTEXT = 'map3d://hex-context';
export const COMMAND_HEX_CONTEXT = 'get_hex_context';

/** `HexContextMessage` in `hex_context.rs`. */
type HexContextMessage =
  | { kind: 'show'; sessionGeneration: number; q: number; r: number }
  | { kind: 'hide'; sessionGeneration: number };

export interface HexContextDeps {
  transport: Pick<Transport, 'invoke' | 'listen'>;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** Web `isWorldMapUnitMode()`: false while the city panel or another window covers the map. */
  canShow(): boolean;
}

export interface HexContextPanel {
  /** The panel is open or being read. */
  readonly active: boolean;
  /** Web `hideHexContextPanel`. */
  close(): void;
  /** The map view was set: the card belongs to the 3D map, so it closes with any other view. */
  mapViewChanged(view: MapView): void;
  /** Call after every new state of the shown game. */
  refresh(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

const STYLE_ID = 'civ-hex-context-css';

/**
 * The rules of the web dock and card (`ui/sidePanelHud.ts` `ensureStyles`, pin
 * `07d2fbd72`). The port does not mount that HUD, so its style sheet is not there.
 */
function ensureStyles(): void {
  ensureBrandRootTokens();
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  const dock = '[data-hex-context]';
  style.textContent = `
${dock}{position:fixed;left:${SIDE_PANEL_LEFT};top:${unitCardSafeTopCss()};bottom:${unitCardDockBottomCss()};
  z-index:316;width:${unitCardDockWidthCss()};pointer-events:none;${CIV_BRAND_SCOPE_VARS}
  font:13px var(--civ-font-ui);}
${dock} .sp-ctx-scroll{pointer-events:auto;height:max-content;max-height:100%;overflow-y:auto;overflow-x:hidden;
  overscroll-behavior:contain;scrollbar-gutter:stable;}
${dock} .sp-ctx-card{padding:14px 16px 16px;border-radius:10px;
  background:linear-gradient(180deg,rgba(24,30,42,.98),rgba(10,12,18,.96));
  border:1px solid rgba(212,175,90,.38);box-shadow:0 6px 18px rgba(0,0,0,.45);}
${dock} .sp-ctx-head{font-size:10px;color:var(--civ-text-muted,#a09880);text-transform:uppercase;
  letter-spacing:.22em;margin-bottom:8px;text-align:right;}
${dock} .cp-msg{font-size:12px;color:var(--civ-text-primary,#e8e0c8);line-height:1.55;text-align:left;}
${dock} .cp-hero-names{font-size:15px;font-weight:700;color:var(--civ-gold-primary,#e8d88a);line-height:1.4;margin-bottom:4px;}
${dock} .cp-hero-sub{font-size:10px;color:var(--civ-text-muted,#a09880);margin-bottom:8px;}
${dock} .cp-sub{margin-top:0.35em;font-size:11px;color:var(--civ-text-muted,#a09880);line-height:1.45;}
${dock} .cp-lbl{color:var(--civ-text-secondary,#c4b890);font-weight:600;}
${dock} .cp-total{margin-top:0.5em;font-size:12px;color:var(--civ-text-primary,#e8e0c8);}
${dock} .cp-yield-head{margin-top:0.65em;font-size:10px;text-transform:uppercase;letter-spacing:.18em;
  color:var(--civ-gold-primary,#c4b890);font-weight:600;}
${dock} .cp-yield-row{margin-top:0.25em;font-size:11px;color:var(--civ-text-primary,#e8e0c8);line-height:1.45;}
${dock} .cp-yield-lbl{color:var(--civ-text-secondary,#c4b890);font-weight:600;}
${dock} .cp-yield-detail{color:var(--civ-text-muted,#a09880);font-size:10px;}
${dock} .cp-magazyn-line{color:#9ec8e8;font-size:10px;}
${dock} .cp-magazyn-block{color:#b8d4ec;font-size:11px;line-height:1.5;}
${dock} .cp-yield-foot{margin-top:0.35em;font-size:9px;color:var(--civ-text-muted,#8a8070);line-height:1.4;}
${dock} .cp-possible{margin-top:0.2em;font-size:10px;line-height:1.4;}
`;
  document.head.appendChild(style);
}

/**
 * The resource line of `buildHexContextTooltipHtml` keeps the data names (its
 * icons come from them), so the names are translated in the built card: the text
 * after each icon is `"<name>"` or `"<name> · "`.
 */
function translateResourceNames(card: HTMLElement): void {
  for (const icon of Array.from(card.querySelectorAll('.cp-res-ic'))) {
    const text = icon.nextSibling;
    if (!text?.nodeValue) continue;
    text.nodeValue = text.nodeValue.replace(/^(.*?)( · )?$/, (_all: string, name: string, separator = '') =>
      dataLabelText(name) + separator);
  }
}

const esc = (raw: string): string =>
  raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Call once per window. */
export function createHexContextPanel(deps: HexContextDeps): HexContextPanel {
  let hex: { q: number; r: number; generation: number } | null = null;
  let data: HexContextDto | null = null;
  let dock: HTMLElement | null = null;
  /** Number of the newest request; older answers are dropped. */
  let request = 0;

  const close = (): void => {
    request += 1;
    hex = null;
    data = null;
    dock?.remove();
    dock = null;
  };

  const draw = (): void => {
    if (!data) return;
    if (!dock) {
      ensureStyles();
      dock = document.createElement('div');
      dock.className = 'civ-side-ctx-dock open';
      dock.setAttribute('data-hex-context', '');
      document.body.appendChild(dock);
    }
    const html = buildHexContextTooltipHtml({
      q: data.q,
      r: data.r,
      view: localizeHexView(data.view),
      cityName: data.cityName,
      ...localizeCityLabels(data),
      cityPopulation: data.cityPopulation,
      hexWorkedForMagazyn: data.hexWorkedForMagazyn,
      daninaLabel: 'Podatek',
      esc,
    });
    dock.innerHTML = '<div class="sp-ctx-scroll"><div class="sp-ctx-card">'
      + `<div class="sp-ctx-head">${esc(t('sphd-pole-mapy-klikniety-heks'))}</div>`
      + `<div class="cp-msg">${html}</div></div></div>`;
    translateResourceNames(dock);
  };

  const load = (): void => {
    const wanted = hex;
    if (!wanted) return;
    const mine = ++request;
    deps.transport.invoke<HexContextDto>(COMMAND_HEX_CONTEXT, {
      sessionGeneration: wanted.generation,
      q: wanted.q,
      r: wanted.r,
    }).then((answer) => {
      if (mine !== request) return;
      data = answer;
      draw();
    }).catch((error: unknown) => {
      if (mine !== request) return;
      console.error('hex context:', error);
      close();
    });
  };

  deps.transport.listen<HexContextMessage>(EVENT_HEX_CONTEXT, (message) => {
    if (message.sessionGeneration !== deps.sessionGeneration()) return;
    if (message.kind === 'hide') {
      close();
      return;
    }
    if (!deps.canShow()) return;
    hex = { q: message.q, r: message.r, generation: message.sessionGeneration };
    load();
  }).catch(() => {});

  return {
    get active() { return hex !== null; },
    close,
    mapViewChanged: (view) => { if (view !== '3d') close(); },
    refresh: () => {
      if (!hex) return;
      if (hex.generation !== deps.sessionGeneration()) close();
      else load();
    },
    redraw: draw,
  };
}
