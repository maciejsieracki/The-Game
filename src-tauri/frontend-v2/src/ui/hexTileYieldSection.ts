/**
 * ui/hexTileYieldSection.ts: yields part of the tile panel (R-CLAUDE-TILE-YIELD-B-20261222).
 *
 * Layout and texts copy web `buildHexContextTooltipHtml` / `formatCityYieldBreakdownHtml` /
 * `formatImprovementDesc` / `formatTerrainMagazynWorkedNotes` (pin `07d2fbd72`, `gra/src/ui/hexContextTooltip.ts`).
 * All numbers come from `HexYieldDto` (Rust). Texts are `tile-*` keys of `locales/<lang>/common.ftl`; the translator
 * and the icons are injected so that this module runs under node tests.
 */
import type { HexYieldDeltaDto, HexYieldDto, HexYieldLineDto } from '../controller/bridgeTypes.ts';
import type { MessageArgs } from '../i18n/core.ts';

export type Translate = (key: string, args?: MessageArgs) => string;

/** Icon ids: the three city yields, otherwise a territory resource key. */
export type TileIconId = 'food' | 'labor' | 'tax' | (string & {});
/** Returns trusted local SVG markup (brand assets). */
export type TileIcon = (id: TileIconId) => string;

export interface TileYieldSectionOptions {
  data: HexYieldDto;
  t: Translate;
  icon?: TileIcon;
  /** Improvement layers of the hex as the render frame lists them (`hexState.ulepszenia` / `ulepszenie`). */
  improvementKeys: readonly string[];
  /** A city stands on the hex: web `hexWorkedForMagazyn` (the port state has no worked tiles outside the centre). */
  cityCenter: boolean;
}

type CityYieldId = keyof HexYieldDeltaDto;
const CITY_YIELDS: readonly CityYieldId[] = ['food', 'labor', 'tax'];
/** Web `formatTerrainMagazynWorkedNotes` order. */
const TERRAIN_RESOURCES = [['wood', 'drewno'], ['stone', 'kamien'], ['clay', 'glina']] as const;

type Piece = string | Node;

/** Web `?? key`: an unknown name falls back to the raw key instead of `[missing-key]`. */
function named(t: Translate, prefix: string, key: string): string {
  const id = `${prefix}-${key}`;
  const text = t(id);
  return text === `[${id}]` ? key : text;
}

function iconPieces(doc: Document, icon: TileIcon | undefined, id: TileIconId): Piece[] {
  if (!icon) return [];
  const span = doc.createElement('span');
  span.className = 'cp-yield-ic';
  span.style.cssText = 'display:inline-block;width:16px;height:16px;vertical-align:-3px;';
  span.innerHTML = icon(id);
  return [span, ' '];
}

function block(doc: Document, role: string, ...pieces: Piece[]): HTMLDivElement {
  const div = doc.createElement('div');
  div.dataset.role = role;
  div.append(...pieces);
  return div;
}

function bold(doc: Document, text: string): HTMLElement {
  const b = doc.createElement('b');
  b.textContent = text;
  return b;
}

function head(doc: Document, role: string, text: string): HTMLDivElement {
  const div = block(doc, role, bold(doc, text));
  div.style.marginTop = '6px';
  return div;
}

/** Web `formatCityYieldLine`: only positive values, joined with a middle dot. */
function cityLine(doc: Document, icon: TileIcon | undefined, t: Translate, y: HexYieldDeltaDto, empty: string): Piece[] {
  const out: Piece[] = [];
  for (const id of CITY_YIELDS) {
    if (!(y[id] > 0)) continue;
    if (out.length > 0) out.push(' · ');
    // Without icons (tests) the yield name keeps the number readable.
    out.push(...(icon ? iconPieces(doc, icon, id) : [`${t(`tile-yield-${id}`)} `]), String(y[id]));
  }
  return out.length > 0 ? out : [empty];
}

function partLabel(t: Translate, part: HexYieldLineDto): string {
  if (part.kind !== 'improvement') return t(`tile-yield-part-${part.kind}`);
  return t('tile-yield-part-improvement', { name: named(t, 'tile-improvement', part.key ?? '') });
}

function improvementBlocks(doc: Document, options: TileYieldSectionOptions): HTMLElement[] {
  const { data, t, icon } = options;
  const keys = [...new Set([
    ...options.improvementKeys,
    ...data.parts.flatMap((p) => (p.kind === 'improvement' && p.key ? [p.key] : [])),
    ...data.production.map((p) => p.improvementKey),
  ])];
  if (keys.length === 0) {
    return [block(doc, 'hex-no-improvement', `${t('tile-improvement-none-label')}: ${t('tile-improvement-none')}`)];
  }
  const out: HTMLElement[] = [head(doc, 'hex-built-head', `${t('tile-improvements-built')}:`)];
  for (const key of keys) {
    const bonus = data.parts.find((p) => p.kind === 'improvement' && p.key === key)?.delta ?? { food: 0, labor: 0, tax: 0 };
    const rows = data.production.filter((p) => p.improvementKey === key);
    const pieces: Piece[] = [bold(doc, named(t, 'tile-improvement', key)), ` (${t('tile-improvement-built-tag')})`];
    for (const row of rows) {
      pieces.push(doc.createElement('br'), ...iconPieces(doc, icon, row.resourceKey),
        t('tile-resource-produced', { amount: String(row.amount), resource: named(t, 'tile-resource', row.resourceKey) }));
    }
    pieces.push(rows.length > 0 ? doc.createElement('br') : ' ', `${t('tile-improvement-city-yields')} `,
      ...cityLine(doc, icon, t, bonus, '—'));
    out.push(block(doc, 'hex-built-improvement', ...pieces));
  }
  return out;
}

/** Web breakdown: `sum (name: base +modifier label ... · per worker)` for food, labor, tax. */
function breakdownRows(doc: Document, options: TileYieldSectionOptions): HTMLElement[] {
  const { data, t, icon } = options;
  const rows: HTMLElement[] = [];
  for (const id of CITY_YIELDS) {
    const name = t(`tile-yield-${id}`);
    const base = data.parts[0]?.delta[id] ?? 0;
    const mods = data.parts.slice(1).filter((p) => p.delta[id] !== 0);
    const sum = data.total[id];
    if (sum === 0 && base === 0 && mods.length === 0) continue;
    let detail = `${name}: ${base}`;
    for (const m of mods) detail += ` ${m.delta[id] > 0 ? '+' : ''}${m.delta[id]} ${partLabel(t, m)}`;
    rows.push(block(doc, `hex-yield-${id}`, ...iconPieces(doc, icon, id), `${name} `, bold(doc, String(sum)),
      ' (', ...iconPieces(doc, icon, id), `${detail} · ${t('tile-yield-per-worker')})`));
  }
  if (rows.length === 0) rows.push(block(doc, 'hex-yield-none', `${t('tile-yield-none-label')} ${t('tile-yield-none')}`));
  return rows;
}

export function renderTileYieldSection(doc: Document, options: TileYieldSectionOptions): HTMLElement {
  const { data, t, icon } = options;
  const section = doc.createElement('div');
  section.dataset.role = 'hex-yields';
  section.append(...improvementBlocks(doc, options));

  const worked = options.cityCenter ? TERRAIN_RESOURCES.filter(([field]) => data.total[field] > 0) : [];
  if (worked.length > 0) {
    section.append(head(doc, 'hex-terrain-resources-head', t('tile-terrain-resources-head')));
    for (const [field, resource] of worked) {
      section.append(block(doc, 'hex-terrain-resource', ...iconPieces(doc, icon, resource),
        t('tile-resource-worked', { amount: String(data.total[field]), resource: named(t, 'tile-resource', resource) })));
    }
  }

  section.append(head(doc, 'hex-yield-head', t('tile-yield-head')), ...breakdownRows(doc, options));
  const total: HexYieldDeltaDto = { food: data.total.food, labor: data.total.labor, tax: data.total.tax };
  section.append(block(doc, 'hex-yield-total', `${t('tile-yield-total')} `, ...cityLine(doc, icon, t, total, '0')));
  const foot = block(doc, 'hex-yield-foot', t('tile-yield-foot'));
  foot.style.cssText = 'opacity:0.7;font-size:11px;';
  section.append(foot);
  return section;
}
