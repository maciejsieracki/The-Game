/**
 * ui/hexInfoPanel.ts — panel informacji o wybranym kafelku (R-CLAUDE-MAPA-KLIK-B-20261221).
 *
 * Web (pin `07d2fbd72`, `gra/src/main.ts:6788-6835`, `buildHexContextPanelMessage`) po kliknięciu pokazuje: pole mapy
 * (teren, plon, złoże, ulepszenia), miasto na heksie (nazwa, ludność, właściciel) i jednostkę. Ten panel składa wyłącznie to,
 * co front ma już w DTO `render_session` (mapa statyczna, `frame.hexState/fog/cities/units/owners/territory`) oraz w stanie
 * sesji (`cities[].name`). Pól, których DTO nie niesie (nazwy właścicieli bez `displayName`),
 * NIE zgadujemy — są wypisane jako braki engine w raporcie tematu. Bez logiki gry: tylko odczyt i etykiety.
 * Tile yields (R-CLAUDE-TILE-YIELD-B) and field power come from the engine (`controller/hexInfoPresenter.ts`).
 * Texts are `hex-*`/`terrain-*` keys of `locales/<lang>/session.ftl` through the injected `t()`.
 */
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';
import type { FieldPowerDto } from '../viewmodel/types.ts';
import type { HexTileYieldState } from '../controller/hexTileYield.ts';
import { errorMessage } from '../controller/localizedError.ts';
import type { TryTranslate } from './dataText.ts';
import { unitTypeDisplay } from './engineTextKeys.ts';
import { renderTileYieldSection, type TileIcon, type Translate } from './hexTileYieldSection.ts';

/** Stan Mocy pola jednostek heksa: pobrana z silnika (`GetFieldPower`) albo komunikat błędu (bez crasha). */
export type HexFieldPowerState =
  | { status: 'ok'; byUnit: ReadonlyMap<number, FieldPowerDto> }
  | { status: 'error'; message: string; error?: unknown };

/** Prezentacja jak web (`hexContextTooltip.ts:857`): „Atak A · Obrona D · Razem T”. */
export function formatFieldPower(power: FieldPowerDto, t: Translate): string {
  return t('hex-field-power-value', { attack: String(power.attack), defense: String(power.defense), total: String(power.total) });
}

/** Terrain id (`terenBazowy`) → message key; names copy web `map/terrain-names.ts`. */
const TERRAIN_KEYS: Record<string, string> = {
  laka: 'terrain-laka',
  rownina: 'terrain-rownina',
  wzgorza: 'terrain-wzgorza',
  gory: 'terrain-gory',
  plytkie_morze: 'terrain-plytkie_morze',
  morze: 'terrain-morze',
  pustynia: 'terrain-pustynia',
  polarny: 'terrain-polarny',
};

const FOG_KEYS = ['hex-fog-unseen', 'hex-fog-explored', 'hex-fog-visible'];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameHex = (a: unknown, hex: MapCoord): boolean => isObj(a) && a.q === hex.q && a.r === hex.r;

/** Fragment stanu sesji potrzebny do nazwy miasta (`cities[].position` = {x, y} = {q, r}). */
export interface HexInfoState {
  cities?: ReadonlyArray<{ name?: unknown; position?: unknown }> | null;
}

export interface HexInfoOptions {
  hex: MapCoord;
  rendered: RenderSessionSnapshot;
  state?: HexInfoState | null;
  /** Moc pola jednostek z silnika; brak = jeszcze nie pobrana (panel nie zgaduje wartości). */
  fieldPower?: HexFieldPowerState | null;
  /** Yields of the hex from `get_tile_yield`. */
  tileYield?: HexTileYieldState | null;
  t: Translate;
  /** Current-language lookup for the unit type names (`data-unit-*`); PL and unknown types show the typeId. */
  tryT: TryTranslate;
  icon?: TileIcon;
}

/** On the map and not under full fog (fog code 0). */
export function isHexExplored(rendered: RenderSessionSnapshot, hex: MapCoord): boolean {
  const { width, height } = rendered.map;
  if (!(hex.q >= 0 && hex.q < width && hex.r >= 0 && hex.r < height)) return false;
  return rendered.frame.fog?.state?.[hex.r * width + hex.q] !== 0;
}

/** Improvement layers of a dynamic hex: `ulepszenia` when present, else the single `ulepszenie`. */
function improvementLayers(dyn: unknown): string[] {
  if (!isObj(dyn)) return [];
  const layers: unknown[] = Array.isArray(dyn.ulepszenia) && dyn.ulepszenia.length > 0 ? dyn.ulepszenia : [dyn.ulepszenie];
  return layers.filter((k): k is string => typeof k === 'string' && k !== '' && k !== 'brak');
}

/** Wiersz etykieta/wartość (dt/dd w jednej liście). */
function row(doc: Document, list: HTMLElement, role: string, label: string, value: string): void {
  const dt = doc.createElement('dt');
  dt.textContent = label;
  const dd = doc.createElement('dd');
  dd.dataset.role = role;
  dd.textContent = value;
  list.append(dt, dd);
}

function ownerText(t: Translate, owners: unknown, ownerId: unknown): string {
  const found = Array.isArray(owners) ? owners.find((o) => isObj(o) && o.ownerId === ownerId) : undefined;
  const name = isObj(found) && typeof found.displayName === 'string' && found.displayName ? found.displayName : null;
  return name ? t('hex-owner', { name, id: String(ownerId) }) : t('hex-owner-unnamed', { id: String(ownerId) });
}

/** Zwraca sekcję z danymi kafla albo komunikat, gdy heks jest poza mapą. */
export function renderHexInfoPanel(doc: Document, options: HexInfoOptions): HTMLElement {
  const { hex, rendered, state, fieldPower, tileYield, t, tryT, icon } = options;
  const section = doc.createElement('section');
  section.dataset.role = 'hex-info';
  const title = doc.createElement('h3');
  title.textContent = t('hex-title', { q: String(hex.q), r: String(hex.r) });
  section.append(title);

  const { width, height } = rendered.map;
  if (!(hex.q >= 0 && hex.q < width && hex.r >= 0 && hex.r < height)) {
    const p = doc.createElement('p');
    p.textContent = t('hex-off-map');
    section.append(p);
    return section;
  }
  const index = hex.r * width + hex.q;
  const frame = rendered.frame;
  const list = doc.createElement('dl');
  const fogCode = frame.fog?.state?.[index];
  const fogKnown = typeof fogCode === 'number' && fogCode >= 0 && fogCode <= 2;
  row(doc, list, 'hex-visibility', t('hex-visibility'), t(fogKnown ? FOG_KEYS[fogCode as number] as string : 'hex-fog-missing'));
  section.append(list);
  // Nieodkryty kafel nie zdradza zawartości (web też nie pokazuje szczegółów pod pełną mgłą).
  if (fogCode === 0) return section;

  const tile = rendered.map.hexes[index];
  const terrain = tile?.terenBazowy;
  const terrainKey = typeof terrain === 'string' ? TERRAIN_KEYS[terrain] : undefined;
  row(doc, list, 'hex-terrain', t('hex-terrain'), terrainKey ? t(terrainKey) : typeof terrain === 'string' ? terrain : t('hex-data-missing'));
  const edges = Array.isArray(tile?.rzekaKrawedzie) ? tile.rzekaKrawedzie : [];
  row(doc, list, 'hex-river', t('hex-river'), edges.length > 0 ? t('hex-river-edges', { edges: edges.join(', ') }) : t('hex-none'));

  const dyn = frame.hexState?.[index];
  if (isObj(dyn)) {
    if (typeof dyn.nakladka === 'string' && dyn.nakladka !== 'brak') row(doc, list, 'hex-overlay', t('hex-overlay'), dyn.nakladka);
    if (typeof dyn.zloze === 'string' && dyn.zloze) row(doc, list, 'hex-deposit', t('hex-deposit'), dyn.zloze);
    // Złoże ukryte przed epoką fotela głównego: gotowa podpowiedź z silnika (web `hexContextTooltip.ts:355`).
    else if (typeof dyn.zlozeUkryte === 'string' && dyn.zlozeUkryte) row(doc, list, 'hex-deposit', t('hex-deposit'), dyn.zlozeUkryte);
    // With engine yields the improvements get their own web-style block below.
    if (tileYield?.status !== 'ok' && typeof dyn.ulepszenie === 'string' && dyn.ulepszenie !== 'brak') {
      row(doc, list, 'hex-improvement', t('hex-improvement'), dyn.ulepszenie);
    }
    if (dyn.villagePresent === true) row(doc, list, 'hex-village', t('hex-village'), t('hex-yes'));
    if (typeof dyn.roadMask === 'number' && dyn.roadMask > 0) row(doc, list, 'hex-road', t('hex-road'), t('hex-yes'));
  }

  const territory = isObj(frame.territory) && Array.isArray(frame.territory.byOwner) ? frame.territory.byOwner : [];
  const holder = territory.find((own) => isObj(own) && Array.isArray(own.hexes) && own.hexes.some((h) => sameHex(h, hex)));
  row(doc, list, 'hex-territory', t('hex-territory'), isObj(holder) ? ownerText(t, frame.owners, holder.ownerId) : t('hex-nobody'));

  const city = (Array.isArray(frame.cities) ? frame.cities : []).find((c) => isObj(c) && sameHex(c.hex, hex));
  if (isObj(city)) {
    const named = (state?.cities ?? []).find((c) => isObj(c.position) && c.position.x === hex.q && c.position.y === hex.r);
    const name = typeof named?.name === 'string' && named.name ? named.name : t('hex-city-fallback', { id: String(city.id) });
    const pop = typeof city.population === 'number' ? t('hex-city-population', { population: String(city.population) }) : '';
    row(doc, list, 'hex-city', t('hex-city'), `${name} — ${ownerText(t, frame.owners, city.ownerId)}${pop}`);
  }
  const units = (Array.isArray(frame.units) ? frame.units : []).filter((u) => isObj(u) && sameHex(u.hex, hex));
  if (units.length > 0) {
    const text = units.map((u) => {
      const o = u as Obj;
      const hp = typeof o.hp === 'number' ? ` HP ${o.hp}${typeof o.hpMax === 'number' ? `/${o.hpMax}` : ''}` : '';
      return `${unitTypeDisplay(tryT, String(o.typeId))} (${ownerText(t, frame.owners, o.ownerId)})${hp}`;
    }).join('; ');
    row(doc, list, 'hex-units', t('hex-units'), text);
    if (fieldPower?.status === 'error') {
      row(doc, list, 'hex-field-power-error', t('hex-field-power'), t('hex-field-power-failed', { message: errorMessage(fieldPower.error ?? fieldPower.message, t) }));
    } else if (fieldPower?.status === 'ok') {
      for (const u of units) {
        const o = u as Obj;
        const power = typeof o.id === 'number' ? fieldPower.byUnit.get(o.id) : undefined;
        if (power) row(doc, list, 'hex-field-power', t('hex-field-power-unit', { unit: unitTypeDisplay(tryT, String(o.typeId)) }), formatFieldPower(power, t));
      }
    }
  }
  if (tileYield?.status === 'ok') {
    section.append(renderTileYieldSection(doc, {
      data: tileYield.data, t, icon, improvementKeys: improvementLayers(dyn), cityCenter: isObj(city),
    }));
  } else if (tileYield?.status === 'error') {
    const failed = doc.createElement('p');
    failed.dataset.role = 'hex-yield-error';
    failed.textContent = t('tile-yield-error', { message: tileYield.message });
    section.append(failed);
  }
  return section;
}
