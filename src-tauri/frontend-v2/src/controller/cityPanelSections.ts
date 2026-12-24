/**
 * controller/cityPanelSections.ts — the sections of the city panel painted from `GetCityPanel`
 * (R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224). It takes the place of `paintCityPanelSections` (K09A, web
 * `gra/src/ui/cityPanel.ts` @07d2fbd72) and keeps its containers, ids and classes.
 *
 * The renderers of the web need `computeView`, the order state, the production queue and so on. The engine gives none of
 * them, and the ported renderers answer a missing value with 0, 100 % or sample buildings. So they are not called here:
 * a value either comes from the engine or reads "no data", a button without an order in the engine is off and says why.
 *
 * Every value carries its source: `data-source="engine:<field>"`, or `data-source="gap:<name>"` for "no data".
 * To turn a section on, give it the data and call its renderer in place of `section(...)`.
 */
import { t } from '../i18n';
import { attachInteractiveDetail, setHoverDetailDocks } from '../ui/hoverDetailDock';
import type { CityPanelUxMounts } from '../ui/cityPanelUxBridge';
import { cityPanelChipIcon, cityPanelChipIconWrap } from '../ui/cityPanel/k01a-fundament';
import { el } from '../ui/cityPanel/k01b-dom';
import { ensureCityPanelStyles } from '../ui/cityPanel/k02-styles';
import type { GameMap } from '../ui/cityPanel/k05a-fundament';
import { cfg, daninaLabelGenitive, type City } from '../ui/cityPanel/k05b-host';
import { getK06aState, setK06aActive, type CityK06 } from '../ui/cityPanel/k06a-fundament';
import { clearGarrisonPanel } from '../ui/cityPanel/k06b-garnizon';
import {
  getK07aScalePx, setK07aActiveCity, setK07aUxSectionRefresh, w3CityChipK07, type CityK07,
} from '../ui/cityPanel/k07a-fundament';
import {
  appendBudowaToolbarProfiles, appendOkolicaToolbarProfiles, appendPanel, setOkolicaProfileButtonContent,
} from '../ui/cityPanel/k07b-p2';
import { getK08aActiveCityPanelTab, isProductionPanelTab, type CityPanelCityParamTab } from '../ui/cityPanel/k08a-fundament';
import { renderCityIconLeftRail, renderCivMapChrome, withW4TabCard } from '../ui/cityPanel/k08b-rail';
import { renderCivResourceTopBar } from '../ui/cityPanel/k08e-topbar';
import { renderCityIconRightRail } from '../ui/cityPanel/k09a-rerender';
import { valueLabel } from '../ui/i18nValues';
import type { CityPanelBridgeDto } from './bridgeTypes.ts';
import {
  GAP_BUDYNKI_BUDOWA, GAP_KOLEJKA_PRODUKCJI, GAP_KULTURA, GAP_PLONY_BILANS, GAP_POPULACJA_W_TURZE, GAP_RELIGIA,
  GAP_ZYWNOSC_WZROST,
} from './cityPanel.ts';

/** Values of the web panel that `GetCityPanel` does not even name in `gaps`. */
const NOT_IN_DTO = {
  order: 'porzadek', health: 'zdrowie', wealth: 'zamoznosc', fields: 'okolica', recruits: 'rekruci',
  garrison: 'jednostkiGarnizonu',
} as const;

type FieldOf = keyof CityPanelBridgeDto;

/** One line of a section; `field` = the value comes from this field of the engine, otherwise there is no data. */
interface Row {
  label: string;
  value?: { field: FieldOf; text: string };
}

interface Section {
  /** Name of the gap, for `data-source`. */
  gap: string;
  title: string;
  /** The title shows the value of this field. */
  titleField?: FieldOf;
  why: string;
  rows: Row[];
  /** Labels of the buttons of the web section; all off, with `offWhy` as the reason. */
  buttons?: string[];
  offWhy?: string;
}

const fromEngine = (node: HTMLElement, field: FieldOf): HTMLElement => {
  node.dataset.source = `engine:${field}`;
  return node;
};

function noData(gap: string, why: string): HTMLElement {
  const node = el('span', 'muted', t('city-panel-no-data'));
  node.dataset.source = `gap:${gap}`;
  node.title = why;
  return node;
}

function offButton(label: string, why: string): HTMLButtonElement {
  const button = el('button', 'btn btn-sm');
  button.type = 'button';
  button.textContent = label;
  turnOff(button, why);
  return button;
}

function turnOff(button: HTMLButtonElement, why: string): void {
  button.disabled = true;
  button.title = why;
  button.setAttribute('aria-disabled', 'true');
}

function note(text: string): HTMLElement {
  const node = el('div', 'muted');
  node.style.cssText = 'font-size:0.72em;line-height:1.35;margin-top:0.4em;';
  node.textContent = text;
  return node;
}

function title(mount: HTMLElement, text: string, field?: FieldOf): HTMLElement {
  const head = el('div', 'ptitle');
  const label = el('span');
  label.textContent = text;
  if (field) fromEngine(label, field);
  head.append(label);
  mount.append(head);
  return head;
}

function section(mount: HTMLElement, { gap, title: heading, titleField, why, rows, buttons = [], offWhy = why }: Section): void {
  title(mount, heading, titleField);
  for (const { label, value } of rows) {
    const line = el('div', 'rsb');
    line.style.cssText = 'font-size:0.82em;margin:0.18em 0;';
    const name = el('span');
    name.textContent = label;
    let shown: HTMLElement;
    if (value) {
      shown = fromEngine(el('b', 'gold'), value.field);
      shown.textContent = value.text;
    } else {
      shown = noData(gap, why);
    }
    line.append(name, shown);
    mount.append(line);
  }
  mount.append(note(why));
  if (buttons.length === 0) return;
  const actions = el('div');
  actions.style.cssText = 'margin-top:0.35em;display:flex;gap:0.3em;flex-wrap:wrap;';
  actions.append(...buttons.map((label) => offButton(label, offWhy)));
  mount.append(actions);
  if (offWhy !== why) mount.append(note(offWhy));
}

// ─── Top bar ─────────────────────────────────────────────────────────────────

/** Six chips of `buildCityOnlyW3FlankChips` with the order and classes of the web. */
function topChips(mount: HTMLElement): void {
  const chip = (icon: string, label: string, stat: string) =>
    w3CityChipK07(cityPanelChipIcon(icon, 20), label, t('city-panel-no-data'), 'muted', stat, '');
  const sides: Array<[string, Array<[string, string, string, string, string]>]> = [
    ['.civ-v-w3-chips-left', [
      ['res-work', t('k07a-fundament-praca'), 'praca', GAP_PLONY_BILANS, t('city-panel-why-yields')],
      ['res-food', t('k07a-fundament-zywnosc'), 'zywnosc', GAP_ZYWNOSC_WZROST, t('city-panel-why-food')],
      ['res-treasury', t('k07a-fundament-skarbiec'), 'zloto', GAP_PLONY_BILANS, t('city-panel-why-yields')],
    ]],
    ['.civ-v-w3-chips-right', [
      ['res-science', t('k07a-fundament-nauka'), 'nauka', GAP_PLONY_BILANS, t('city-panel-why-yields')],
      ['res-culture', t('k07a-fundament-kultura'), 'kultura', GAP_KULTURA, t('city-panel-why-culture')],
      ['res-religion', t('k07a-fundament-religia'), 'religia', GAP_RELIGIA, t('city-panel-why-religion')],
    ]],
  ];
  for (const [side, chips] of sides) {
    const flank = mount.querySelector<HTMLElement>(side);
    if (!flank) continue;
    flank.innerHTML = chips.map(([icon, label, stat]) => chip(icon, label, stat)).join('');
    flank.querySelectorAll<HTMLElement>('.civ-v-w3-chip').forEach((button, i) => {
      const [, label, , gap, why] = chips[i]!;
      button.title = why;
      button.setAttribute('aria-label', `${label}: ${t('city-panel-no-data')}. ${why}`);
      const value = button.querySelector<HTMLElement>('.civ-v-w3-chip-val')!;
      value.dataset.source = `gap:${gap}`;
      value.style.fontSize = '0.8em';
    });
  }
}

/** Source of the garrison in the bar. The web label calls an unknown list an empty garrison. */
function garrison(scope: HTMLElement, city: City): void {
  const count = scope.querySelector<HTMLElement>('.civ-v-garrison-count')!;
  if (cfg.getUnitsAt?.(city.q, city.r) !== undefined) {
    count.dataset.source = 'engine:frame.units';
    return;
  }
  const why = t('city-panel-why-garrison');
  const label = scope.querySelector<HTMLElement>('.civ-v-garrison-label')!;
  label.title = why;
  label.setAttribute('aria-label', `${t('k06b-garnizon-garnizon')}: ${t('city-panel-no-data')}. ${why}`);
  count.textContent = t('city-panel-no-data');
  count.dataset.source = `gap:${NOT_IN_DTO.garrison}`;
}

function topBar(mount: HTMLElement, city: City, dto: CityPanelBridgeDto, map: GameMap, onClose?: () => void): void {
  mount.innerHTML = '';
  const scope = el('div', 'civ-cs civ-ux-panel-scope');
  mount.append(scope);
  renderCivResourceTopBar(scope, city, null, map, null, onClose);
  topChips(scope);
  const population = scope.querySelector<HTMLElement>('.civ-v-w3-city-pop')!;
  fromEngine(population, 'population');
  if (dto.gaps.includes(GAP_POPULACJA_W_TURZE)) population.title = t('city-panel-population-state');
  garrison(scope, city);
  if (!scope.querySelector('.civ-v-w3-capital-badge')) {
    const button = el('button', 'civ-v-w3-capital-btn');
    button.type = 'button';
    button.textContent = t('k08e-topbar-ustaw-jako-stolice');
    turnOff(button, t('city-panel-why-capital'));
    scope.querySelector('.civ-v-w3-city-badge')?.append(button);
  }
}

// ─── Fields around the city ──────────────────────────────────────────────────

function fieldsDetail(dto: CityPanelBridgeDto): HTMLElement {
  const card = el('div', 'detail-card okolica-detail-card');
  const head = el('div', 'dc-h');
  head.textContent = t('k07b-p1-zarzadzanie-polami');
  const grid = el('div', 'dc-grid');
  const row = (label: string, value: HTMLElement) => {
    const name = el('span', 'dc-l');
    name.textContent = label;
    value.classList.add('dc-v');
    grid.append(name, value);
  };
  const range = fromEngine(el('span'), 'rangeRadius');
  range.textContent = String(dto.rangeRadius);
  row(t('k07b-p1-zasieg-roboczy'), range);
  row(t('k07b-p1-pol-obrabianych'), noData(NOT_IN_DTO.fields, t('city-panel-why-fields')));
  row(t('k07b-p1-granica-kultury'), noData(GAP_KULTURA, t('city-panel-why-culture')));
  card.append(head, grid);
  return card;
}

function fields(mount: HTMLElement, city: City, dto: CityPanelBridgeDto): void {
  const why = t('city-panel-why-fields');
  const head = mount.querySelector<HTMLElement>('#cs-okhead-ux')!;
  head.className = 'ptitle';
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;gap:0.35em;';
  const label = el('span');
  label.textContent = t('k07b-p1-zarzadzanie-polami');
  const info = el('button', 'okolica-info-link gold');
  info.type = 'button';
  info.textContent = `ℹ ${t('k07b-p1-szczegoly')}`;
  info.setAttribute('aria-label', t('k07b-p1-pokaz-szczegoly-okolicy'));
  head.append(label, info);
  attachInteractiveDetail(info, () => fieldsDetail(dto), { delayMs: 220, sideHint: 'right' });

  const profiles = el('div', 'okolica-toolbar-profiles');
  // Mode "manual" marks none of the profiles; the mode of the city is unknown.
  appendOkolicaToolbarProfiles(profiles, city as unknown as CityK07, 'zrownowazone', 'reczny');
  const manual = el('button', 'reczny');
  setOkolicaProfileButtonContent(manual, 'chip-manpower', t('k07b-p2-reczny'));
  profiles.append(manual);
  profiles.querySelectorAll('button').forEach((button) => turnOff(button, why));
  const toolbar = mount.querySelector<HTMLElement>('#cs-oktoolbar-ux')!;
  toolbar.className = 'okolica-toolbar';
  const mode = noData(NOT_IN_DTO.fields, why);
  mode.style.cssText = 'font-size:0.72em;margin-left:0.4em;';
  toolbar.append(profiles, mode);
}

// ─── Left column ─────────────────────────────────────────────────────────────

function production(mount: HTMLElement, city: City): void {
  const why = t('city-panel-why-queue');
  section(mount, {
    gap: GAP_KOLEJKA_PRODUKCJI,
    title: t('k07b-p1-produkcja'),
    why,
    rows: [{ label: t('city-panel-in-production') }],
    buttons: [t('city-panel-buy-out'), t('k07b-p1-wstrzymaj'), `✕ ${t('k07b-p1-usun')}`],
  });
  const toolbar = el('div', 'okolica-toolbar budowa-toolbar');
  toolbar.style.cssText = 'margin:0.06em 0 0.18em;';
  const profiles = el('div', 'okolica-toolbar-profiles');
  appendBudowaToolbarProfiles(profiles, city as unknown as CityK07, [], 'priorytet', []);
  profiles.querySelectorAll('button').forEach((button) => turnOff(button, why));
  toolbar.append(profiles);
  mount.querySelector('.ptitle')!.after(toolbar);
}

function leftTab(mount: HTMLElement, tab: 'budowa' | 'rekrutacja', city: City): void {
  mount.classList.add('civ-v-left-main-split');
  if (tab === 'budowa') {
    const pane = el('div', 'civ-v-build-pane');
    const column = el('div', 'civ-v-build-main');
    section(appendPanel(column, 'cs-build'), {
      gap: GAP_KOLEJKA_PRODUKCJI,
      title: t('k06b-kolejki-dostepne-do-budowy'),
      why: t('city-panel-why-queue'),
      rows: [{ label: t('city-panel-available') }],
      buttons: [t('city-panel-buy'), t('city-panel-build')],
    });
    pane.append(column);
    mount.append(pane);
    return;
  }
  withW4TabCard(mount, 'cs-units', city, (body) => {
    body.classList.add('civ-v-recruit-body');
    section(body, {
      gap: NOT_IN_DTO.recruits,
      title: t('k08b-purchase-rekrutacja'),
      why: t('city-panel-why-recruit'),
      rows: [{ label: t('k08b-purchase-rekruci-dostepne') }, { label: t('k08b-purchase-skarb') }],
      buttons: [t('city-panel-recruit')],
    });
  }, { scrollable: true });
}

// ─── Right column ────────────────────────────────────────────────────────────

function buildings(body: HTMLElement, dto: CityPanelBridgeDto): void {
  const partial = dto.gaps.includes(GAP_BUDYNKI_BUDOWA);
  const head = title(body, t('k08b-owned-budynki-w-miescie'));
  if (!partial) {
    const count = fromEngine(el('span', 'gold'), 'builtBuildingIds');
    count.textContent = `(${dto.builtBuildingIds.length})`;
    head.append(count);
  }
  for (const id of dto.builtBuildingIds) {
    const row = fromEngine(el('div', 'bld'), 'builtBuildingIds');
    row.innerHTML = cityPanelChipIconWrap('cp-buildings', 14);
    const name = el('span', 'bn');
    // The engine gives ids only; the names are in `buildings.json`, which this window does not have.
    name.textContent = id.replace(/_/g, ' ');
    row.append(name);
    body.append(row);
  }
  if (partial) {
    const why = t('city-panel-why-buildings');
    body.append(noData(GAP_BUDYNKI_BUDOWA, why), note(why));
  } else if (dto.builtBuildingIds.length === 0) {
    body.append(fromEngine(el('div', 'muted', t('k08b-owned-brak')), 'builtBuildingIds'));
  }
}

function rightSections(tab: CityPanelCityParamTab, dto: CityPanelBridgeDto): Section[] {
  const population = { field: 'population' as const, text: String(dto.population) };
  const rows = (...labels: string[]): Row[] => labels.map((label) => ({ label }));
  switch (tab) {
    case 'spichlerz':
      return [{
        gap: GAP_ZYWNOSC_WZROST,
        title: t('k08e-magazyn-wyzywienie-i-wzrost'),
        why: t('city-panel-why-food'),
        rows: [
          { label: t('k08e-magazyn-ludnosc'), value: population },
          ...rows(t('k08e-magazyn-produkcja'), t('k08e-magazyn-racje'), t('k08e-magazyn-bilans'), t('k08e-magazyn-wzrost'),
            t('k08e-magazyn-wyzywienie'), t('k08e-magazyn-wzrost-ludnosci')),
        ],
        buttons: [t('city-panel-change-rations'), t('k08e-magazyn-auto-wyzywienie')],
        offWhy: t('city-panel-why-rations'),
      }];
    case 'handel':
      return [{
        gap: GAP_PLONY_BILANS,
        title: `${t('k08d-slider-podzial')} ${valueLabel(daninaLabelGenitive())}`,
        why: t('city-panel-why-yields'),
        rows: rows(t('k08d-slider-pieniadz'), t('k08d-slider-nauka'), t('k08d-slider-kultura'), t('k08d-handel-korupcja-2')),
        buttons: [t('city-panel-change-split')],
        offWhy: t('city-panel-why-split'),
      }, {
        gap: NOT_IN_DTO.wealth,
        title: t('k08d-wealth-zamoznosc'),
        why: t('city-panel-why-wealth'),
        rows: rows(t('k08d-wealth-poziom-w'), t('k08d-wealth-pula-zamoznosci')),
      }];
    case 'praca':
      return [{
        gap: GAP_PLONY_BILANS,
        title: t('k08c-podzial-podzial-pracy'),
        why: t('city-panel-why-yields'),
        rows: rows(t('k08c-praca-praca'), t('k08c-podzial-budynki')),
        buttons: [t('city-panel-change-split')],
        offWhy: t('city-panel-why-split'),
      }];
    case 'porzadek':
      return [{
        gap: NOT_IN_DTO.order,
        title: t('k07b-p1-porzadek-population-mieszk', { population: String(dto.population) }),
        titleField: 'population',
        why: t('city-panel-why-order'),
        rows: [
          ...rows(t('k07b-p1-stan'), t('k07b-p1-efekt')),
          {
            label: t('k07b-p1-garnizon'),
            value: { field: 'garrisonCount', text: `${dto.garrisonCount} ${t('k07b-p1-jedn')}` },
          },
          ...rows(t('k07b-p1-szczescie'), t('k08e-magazyn-zaopatrzenie-obywateli'), t('k07b-p1-prawo'), t('k07b-p1-porzadek-lacznie')),
        ],
      }];
    case 'zdrowie':
      return [{
        gap: NOT_IN_DTO.health,
        title: t('k07b-p1-zdrowie-miasta'),
        why: t('city-panel-why-health'),
        rows: rows(t('k07b-p1-razem'), t('k07b-p1-plusy'), t('k07b-p1-minusy')),
      }];
    case 'kultura':
      return [{
        gap: GAP_KULTURA,
        title: t('k07b-p1-kultura'),
        why: t('city-panel-why-culture'),
        rows: rows(t('k07b-p1-przyrost'), t('k07b-p1-progi'), t('k07b-p1-zasieg'), t('k07b-p1-sklad-kultury')),
      }];
    case 'religia':
      return [{
        gap: GAP_RELIGIA,
        title: t('k08d-religia-religia'),
        why: t('city-panel-why-religion'),
        rows: rows(t('k08d-religia-dominujaca'), t('k08d-religia-udzial'), t('k08d-religia-wierni'), t('city-panel-spread')),
      }];
  }
}

const RIGHT_CARD_ID: Partial<Record<CityPanelCityParamTab, string>> = {
  spichlerz: 'cs-magazyn', praca: 'cs-praca', porzadek: 'cs-spoleczenstwo', zdrowie: 'cs-zdrowie', kultura: 'cs-kultura',
  religia: 'cs-religia',
};

// ─── Panel ───────────────────────────────────────────────────────────────────

/** `paintCityPanelSections` of K09A with the values of `dto()`; the containers are those of `ui/cityUxFrame.ts`. */
export function createCityPanelPainter(dto: () => CityPanelBridgeDto) {
  return (mounts: CityPanelUxMounts, city: City, map: GameMap, refresh: () => void, onClose?: () => void): void => {
    const data = dto();
    const state = getK06aState();
    if (state.pinnedGarrisonCityId !== null && state.pinnedGarrisonCityId !== city.id) clearGarrisonPanel();
    setK07aUxSectionRefresh(refresh);
    setK07aActiveCity(city as unknown as CityK07);
    setK06aActive(city as unknown as CityK06, map, onClose ?? state.activeOnClose);
    ensureCityPanelStyles();
    setHoverDetailDocks({ left: mounts.leftDetailDock ?? null, right: mounts.detailDock ?? null });
    for (const mount of Object.values(mounts) as HTMLElement[]) {
      if (mount !== mounts.mapChrome) mount.style.fontSize = `${getK07aScalePx()}px`;
    }

    topBar(mounts.top, city, data, map, onClose);
    if (mounts.leftIconRail) renderCityIconLeftRail(mounts.leftIconRail);
    if (mounts.rightIconRail) renderCityIconRightRail(mounts.rightIconRail, city);
    if (mounts.mapChrome) {
      renderCivMapChrome(mounts.mapChrome, city, onClose);
      fields(mounts.mapChrome, city, data);
    }

    const tab = getK08aActiveCityPanelTab();
    const left = el('div', 'civ-cs civ-ux-panel-scope civ-v-left-col');
    left.style.cssText = 'display:flex;flex-direction:column;min-height:0;height:100%;';
    mounts.left.replaceChildren(left);
    production(appendPanel(left, 'cs-prod'), city);
    const leftMain = el('div', 'civ-v-left-main');
    leftMain.id = 'cs-left-main';
    left.append(leftMain);

    const right = el('div', 'civ-cs civ-ux-panel-scope civ-v-right-col');
    mounts.right.replaceChildren(right);
    const rightMain = el('div', 'civ-v-right-main');
    rightMain.id = 'cs-right-main';
    rightMain.style.flex = '1 1 auto';
    right.append(rightMain);

    if (isProductionPanelTab(tab)) {
      leftTab(leftMain, tab, city);
      if (tab === 'budowa') {
        withW4TabCard(rightMain, 'cs-owned-right', city, (body) => buildings(body, data), { scrollable: true });
      } else {
        rightMain.style.display = 'none';
      }
      return;
    }
    leftMain.style.display = 'none';
    withW4TabCard(rightMain, RIGHT_CARD_ID[tab], city, (body) => {
      for (const part of rightSections(tab, data)) section(body, part);
    }, { scrollable: tab === 'handel' });
  };
}
