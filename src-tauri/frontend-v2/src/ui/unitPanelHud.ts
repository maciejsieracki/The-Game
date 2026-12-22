/**
 * unitPanelHud.ts — panel jednostki [H] (A-06 · 1E).
 * Dolny środek mapy strategicznej; statystyki od SILNIK/UNITS.
 */

import {
  ensureMapUnitBrandScope,
  mapUnitCloseBtnHtml,
  MAP_UNIT_1E_SHARED_CSS,
} from './mapUnitHudSkin';
import { unitIconSvg } from './icons/brandAssets';
import type { UnitCardBadgesDto } from '../viewmodel/types';
import {
  buildUnitCardStatusSectionHtml,
  pathStatusRowHasChips,
  UNIT_CARD_STATUS_CSS,
  pickUnitSufferingFields,
  type UnitCardStatusInput,
  type UnitSufferingStatusFields,
} from './unitCardStatus';
import { t } from '../i18n'; // i18n-overlay

export interface UnitPanelAction {
  id: string;
  label: string;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  /** Tryb włączony (fortyfikacja / czuwaj / zwiedzaj) — przycisk „wciśnięty”. */
  active?: boolean;
}

export interface UnitPanelState extends UnitSufferingStatusFields {
  name: string;
  subtitle: string;
  icon: string;
  ownerEmblemHtml?: string;
  atk: number;
  def: number;
  mov: number;
  rng: number;
  hp: number;
  hpMax: number;
  parametryPathPp?: number;
  pancerzPathPp?: number;
  actions: UnitPanelAction[];
  buildingBonusLabel?: string;
  veteranBadgeLabel?: string;
  veteranStarsTooltip?: string;
  veteranExperienceLine?: string;
  veteranPanelExplanation?: string;
  inGarnizon?: boolean;
  sentry?: boolean;
  ufortyfikowanyWPolu?: boolean;
  oblegaCityName?: string;
  /** P5.5: poziomy odznak ścieżek + gwiazdki weterana z Rust (`UnitCardDto.badges`, P5-0 §6.8; wymóg `unitCardStatus.ts` od P5.3). */
  badges: UnitCardBadgesDto;
}

export interface UnitPanelHudConfig {
  getUnit: () => UnitPanelState | null;
  onAction: (actionId: string) => void;
  onClose: () => void;
}

export interface UnitPanelHudApi {
  el: HTMLDivElement;
  update: () => void;
  destroy: () => void;
}

const STYLE_ID = 'civ-unit-panel-hud-css-v2-1e';

function ensureStyles(): void {
  ensureMapUnitBrandScope();
  if (document.getElementById(STYLE_ID)) return;
  const css = `
${MAP_UNIT_1E_SHARED_CSS}
.civ-unit-panel{position:fixed;bottom:65px;left:50%;transform:translateX(-50%);z-index:311;
  width:min(540px,calc(100vw - 24px));display:none;
  background:linear-gradient(180deg,rgba(18,24,32,.98),rgba(8,10,16,.96));
  border:2px solid rgba(232,216,138,.32);border-radius:12px;
  box-shadow:0 8px 40px rgba(0,0,0,.75);font-family:var(--civ-font-ui,'Segoe UI',Tahoma,sans-serif);
  color:var(--civ-text-primary,#e8e0c8);overflow:hidden;}
.civ-unit-panel.open{display:block;}
.civ-unit-panel .hdr{display:flex;align-items:center;gap:10px;padding:12px 14px;
  border-bottom:1px solid rgba(232,216,138,.18);background:rgba(8,10,16,.55);}
.civ-unit-panel .hdr .ic{font-size:28px;line-height:1;min-width:32px;text-align:center;}
.civ-unit-panel .hdr .info{flex:1;min-width:0;}
.civ-unit-panel .hdr h2{margin:0;font-family:var(--civ-font-title,Georgia,serif);font-size:1.05em;
  font-weight:400;color:var(--civ-gold-primary,#e8d88a);letter-spacing:.04em;}
.civ-unit-panel .hdr .sub{font-size:0.68em;color:var(--civ-text-muted,#8a8070);margin-top:3px;
  letter-spacing:.04em;text-transform:uppercase;}
.civ-unit-panel .body{padding:12px 14px 14px;}
.civ-unit-panel .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px;}
.civ-unit-panel .actions{display:flex;flex-wrap:wrap;gap:6px;}
.civ-unit-panel .act-danger{border-color:rgba(200,64,64,.45)!important;color:#ffb0b0!important;}
.civ-unit-panel .act-danger:hover:not(:disabled){border-color:rgba(200,64,64,.65)!important;color:#ffd0d0!important;}
.civ-unit-panel .unit-status{margin:8px 0 0;}
${UNIT_CARD_STATUS_CSS}
`;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = css;
  document.head.appendChild(s);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Panel [H] — pełna karta jednostki na dole mapy. */
export function createUnitPanelHud(config: UnitPanelHudConfig): UnitPanelHudApi {
  ensureStyles();
  const el = document.createElement('div');
  el.className = 'civ-unit-panel';

  function render(): void {
    const u = config.getUnit();
    if (u === null) {
      el.classList.remove('open');
      return;
    }
    el.classList.add('open');
    const hpPct = u.hpMax > 0 ? Math.round((u.hp / u.hpMax) * 100) : 0;
    const emblem = u.ownerEmblemHtml
      ? `<span class="uc-owner-emblem">${u.ownerEmblemHtml}</span>`
      : `<span class="ic">${u.icon || unitIconSvg(undefined)}</span>`;
    const statusInput: UnitCardStatusInput = {
      parametryPathPp: u.parametryPathPp,
      pancerzPathPp: u.pancerzPathPp,
      veteranBadgeLabel: u.veteranBadgeLabel,
      veteranStarsTooltip: u.veteranStarsTooltip,
      veteranExperienceLine: u.veteranExperienceLine,
      veteranPanelExplanation: u.veteranPanelExplanation,
      inGarnizon: u.inGarnizon,
      sentry: u.sentry,
      ufortyfikowanyWPolu: u.ufortyfikowanyWPolu,
      oblegaCityName: u.oblegaCityName,
      badges: u.badges,
      // R-STATUS-PRZYCZYNA-CIERPIENIA-Q1=C: głód wojska + deficyt Złota.
      ...pickUnitSufferingFields(u),
      esc,
    };
    const statusHtml = buildUnitCardStatusSectionHtml(statusInput);
    const showBuildingLabel = u.buildingBonusLabel && !pathStatusRowHasChips(statusInput);
    let html = '<div class="hdr">' + emblem
      + '<div class="info"><h2>' + esc(u.name) + '</h2><div class="sub">' + esc(u.subtitle) + '</div></div>'
      + mapUnitCloseBtnHtml(t('uph-close'))
      + '</div>'
      + '<div class="body"><div class="stats">'
      + /*q'*/`<div class="mu-stat"><div class="l">${t('uph-attack')}</div><div class="v">` + u.atk + '</div></div>'
      + /*q'*/`<div class="mu-stat"><div class="l">${t('uph-defense')}</div><div class="v">` + u.def + '</div></div>'
      + /*q'*/`<div class="mu-stat"><div class="l">${t('uph-move')}</div><div class="v">` + u.mov + '</div></div>'
      + /*q'*/`<div class="mu-stat"><div class="l">${t('uph-range')}</div><div class="v">` + u.rng + '</div></div>'
      + '</div>'
      + /*q'*/`<div class="mu-hp-lbl"><span>${t('uphd-hp')}</span><span>` + u.hp + ' / ' + u.hpMax + '</span></div>'
      + '<div class="mu-hp-bar"><i style="width:' + hpPct + '%"></i></div>'
      + (statusHtml ? '<div class="unit-status">' + statusHtml + '</div>' : '')
      + (showBuildingLabel
        ? '<div class="sub" style="margin:6px 0 0;">' + esc(u.buildingBonusLabel!) + '</div>'
        : '')
      + '<div class="actions">';
    for (const a of u.actions) {
      let cls = a.primary ? 'mu-gold-btn' : 'mu-muted-btn';
      if (a.danger) cls += ' act-danger';
      if (a.active) cls += ' mu-act-on';
      const ariaPressed = typeof a.active === 'boolean'
        ? ' aria-pressed="' + (a.active ? 'true' : 'false') + '"'
        : '';
      html += '<button type="button" class="' + cls + '" data-act="' + esc(a.id) + '"' + ariaPressed
        + (a.disabled ? ' disabled' : '') + '>' + esc(a.label) + '</button>';
    }
    html += '</div></div>';
    el.innerHTML = html;
    el.querySelector('.mu-close-btn')?.addEventListener('click', () => config.onClose());
    el.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).getAttribute('data-act');
        if (id !== null) config.onAction(id);
      });
    });
  }

  document.body.appendChild(el);
  render();
  return { el, update: render, destroy: () => el.remove() };
}
