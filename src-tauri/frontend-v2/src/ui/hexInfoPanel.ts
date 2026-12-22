/**
 * ui/hexInfoPanel.ts — panel informacji o wybranym kafelku (R-CLAUDE-MAPA-KLIK-B-20261221).
 *
 * Web (pin `07d2fbd72`, `gra/src/main.ts:6788-6835`, `buildHexContextPanelMessage`) po kliknięciu pokazuje: pole mapy
 * (teren, plon, złoże, ulepszenia), miasto na heksie (nazwa, ludność, właściciel) i jednostkę. Ten panel składa wyłącznie to,
 * co front ma już w DTO `render_session` (mapa statyczna, `frame.hexState/fog/cities/units/owners/territory`) oraz w stanie
 * sesji (`cities[].name`). Pól, których DTO nie niesie (nazwy właścicieli bez `displayName`),
 * NIE zgadujemy — są wypisane jako braki engine w raporcie tematu. Bez logiki gry: tylko odczyt i etykiety.
 * Tile yields (R-CLAUDE-TILE-YIELD-B) and field power come from the engine (`controller/hexInfoPresenter.ts`).
 */
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';
import type { FieldPowerDto } from '../viewmodel/types.ts';
import type { HexTileYieldState } from '../controller/hexTileYield.ts';
import { renderTileYieldSection, type TileIcon, type Translate } from './hexTileYieldSection.ts';

/** Stan Mocy pola jednostek heksa: pobrana z silnika (`GetFieldPower`) albo komunikat błędu (bez crasha). */
export type HexFieldPowerState =
  | { status: 'ok'; byUnit: ReadonlyMap<number, FieldPowerDto> }
  | { status: 'error'; message: string };

/** Prezentacja jak web (`hexContextTooltip.ts:857`): „Atak A · Obrona D · Razem T”. */
export function formatFieldPower(power: FieldPowerDto): string {
  return `Atak ${power.attack} · Obrona ${power.defense} · Razem ${power.total}`;
}

const TERRAIN_LABELS: Record<string, string> = {
  laka: 'Łąka',
  rownina: 'Równina',
  wzgorza: 'Wzgórza',
  gory: 'Góry',
  plytkie_morze: 'Płytkie morze',
  morze: 'Morze',
  pustynia: 'Pustynia',
  polarny: 'Polarny',
};

const FOG_LABELS = ['Nieodkryty', 'Odkryty (poza zasięgiem wzroku)', 'Widoczny'];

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
  /** Yields of the hex from `get_tile_yield`; drawn only together with `t`. */
  tileYield?: HexTileYieldState | null;
  t?: Translate;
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

function ownerText(owners: unknown, ownerId: unknown): string {
  const found = Array.isArray(owners) ? owners.find((o) => isObj(o) && o.ownerId === ownerId) : undefined;
  const name = isObj(found) && typeof found.displayName === 'string' && found.displayName ? found.displayName : null;
  return name ? `${name} (id ${String(ownerId)})` : `gracz o id ${String(ownerId)}`;
}

/** Zwraca sekcję z danymi kafla albo komunikat, gdy heks jest poza mapą. */
export function renderHexInfoPanel(doc: Document, options: HexInfoOptions): HTMLElement {
  const { hex, rendered, state, fieldPower, tileYield, t, icon } = options;
  const section = doc.createElement('section');
  section.dataset.role = 'hex-info';
  const title = doc.createElement('h3');
  title.textContent = `Kafel q=${hex.q}, r=${hex.r}`;
  section.append(title);

  const { width, height } = rendered.map;
  if (!(hex.q >= 0 && hex.q < width && hex.r >= 0 && hex.r < height)) {
    const p = doc.createElement('p');
    p.textContent = 'Heks poza mapą.';
    section.append(p);
    return section;
  }
  const index = hex.r * width + hex.q;
  const frame = rendered.frame;
  const list = doc.createElement('dl');
  const fogCode = frame.fog?.state?.[index];
  const fogKnown = typeof fogCode === 'number' && fogCode >= 0 && fogCode <= 2;
  row(doc, list, 'hex-visibility', 'Widoczność', fogKnown ? FOG_LABELS[fogCode as number] as string : 'brak danych mgły w DTO');
  section.append(list);
  // Nieodkryty kafel nie zdradza zawartości (web też nie pokazuje szczegółów pod pełną mgłą).
  if (fogCode === 0) return section;

  const tile = rendered.map.hexes[index];
  const terrain = tile?.terenBazowy;
  row(doc, list, 'hex-terrain', 'Teren', typeof terrain === 'string' ? (TERRAIN_LABELS[terrain] ?? terrain) : 'brak danych');
  const edges = Array.isArray(tile?.rzekaKrawedzie) ? tile.rzekaKrawedzie : [];
  row(doc, list, 'hex-river', 'Rzeka', edges.length > 0 ? `tak (krawędzie: ${edges.join(', ')})` : 'brak');

  const dyn = frame.hexState?.[index];
  if (isObj(dyn)) {
    if (typeof dyn.nakladka === 'string' && dyn.nakladka !== 'brak') row(doc, list, 'hex-overlay', 'Nakładka', dyn.nakladka);
    if (typeof dyn.zloze === 'string' && dyn.zloze) row(doc, list, 'hex-deposit', 'Złoże', dyn.zloze);
    // With engine yields the improvements get their own web-style block below.
    if (!(tileYield?.status === 'ok' && t) && typeof dyn.ulepszenie === 'string' && dyn.ulepszenie !== 'brak') {
      row(doc, list, 'hex-improvement', 'Ulepszenie', dyn.ulepszenie);
    }
    if (dyn.villagePresent === true) row(doc, list, 'hex-village', 'Wioska', 'tak');
    if (typeof dyn.roadMask === 'number' && dyn.roadMask > 0) row(doc, list, 'hex-road', 'Droga', 'tak');
  }

  const territory = isObj(frame.territory) && Array.isArray(frame.territory.byOwner) ? frame.territory.byOwner : [];
  const holder = territory.find((t) => isObj(t) && Array.isArray(t.hexes) && t.hexes.some((h) => sameHex(h, hex)));
  row(doc, list, 'hex-territory', 'Terytorium', isObj(holder) ? ownerText(frame.owners, holder.ownerId) : 'niczyje');

  const city = (Array.isArray(frame.cities) ? frame.cities : []).find((c) => isObj(c) && sameHex(c.hex, hex));
  if (isObj(city)) {
    const named = (state?.cities ?? []).find((c) => isObj(c.position) && c.position.x === hex.q && c.position.y === hex.r);
    const name = typeof named?.name === 'string' && named.name ? named.name : `miasto #${String(city.id)}`;
    const pop = typeof city.population === 'number' ? `, ludność ${city.population}` : '';
    row(doc, list, 'hex-city', 'Miasto', `${name} — ${ownerText(frame.owners, city.ownerId)}${pop}`);
  }
  const units = (Array.isArray(frame.units) ? frame.units : []).filter((u) => isObj(u) && sameHex(u.hex, hex));
  if (units.length > 0) {
    const text = units.map((u) => {
      const o = u as Obj;
      const hp = typeof o.hp === 'number' ? ` HP ${o.hp}${typeof o.hpMax === 'number' ? `/${o.hpMax}` : ''}` : '';
      return `${String(o.typeId)} (${ownerText(frame.owners, o.ownerId)})${hp}`;
    }).join('; ');
    row(doc, list, 'hex-units', 'Jednostki', text);
    if (fieldPower?.status === 'error') {
      row(doc, list, 'hex-field-power-error', 'Moc pola', `nie udało się pobrać: ${fieldPower.message}`);
    } else if (fieldPower?.status === 'ok') {
      for (const u of units) {
        const o = u as Obj;
        const power = typeof o.id === 'number' ? fieldPower.byUnit.get(o.id) : undefined;
        if (power) row(doc, list, 'hex-field-power', `Moc pola: ${String(o.typeId)}`, formatFieldPower(power));
      }
    }
  }
  if (t && tileYield?.status === 'ok') {
    section.append(renderTileYieldSection(doc, {
      data: tileYield.data, t, icon, improvementKeys: improvementLayers(dyn), cityCenter: isObj(city),
    }));
  } else if (t && tileYield?.status === 'error') {
    const failed = doc.createElement('p');
    failed.dataset.role = 'hex-yield-error';
    failed.textContent = t('tile-yield-error', { message: tileYield.message });
    section.append(failed);
  }
  return section;
}
