/**
 * hexContextTooltip.ts — treść panelu kontekstowego mapy (heks / jednostka, D17=A).
 */
// P5.6 (R-RUSTPORT-P5-6-PORT-CYKLE-C1235-Q1): typy heksa/mapy i reguły plonu, ulepszeń, złóż, bramek
// terenu oraz Mocy pola liczy Rust — panel dostaje `HexTooltipViewDto` (P5-0 §6.7) i `UnitCardDto`-owe pola (§6.8).
import type {
  FieldPowerDto,
  HexImprovementLineDto,
  HexTooltipViewDto,
  TerritoryResourceKeyDto as TerritoryResourceKey,
  TerritoryResourceYieldDto,
  TileYieldDto as TileYield,
  ImprovementBonusDto as ImprovementBonus,
  UnitCardBadgesDto,
  UnitCardCombatDisplayDto as UnitCardCombatDisplay,
  VeteranProgressDto as VeteranProgress,
} from '../viewmodel/types';
// R-ZETON-PASKI (Maciej 2026-07-29): kolory pasków Zdrowia i Ruchu były tu
// wpisane na sztywno w CSS. Wyciągnięte do JEDNEGO źródła prawdy, bo te same
// barwy niesie teraz tabliczka nad żetonem na mapie (render/unitStatPlate.ts) —
// „żeby mapa i panel nie mogły się rozjechać”. Moduł to czyste stałe, nie
// wciąga do UI ani grama THREE.
// P5.6: kopia bajtowa `gra/src/render/unitVitalsPalette.ts` → `ui/unitVitalsPalette.ts` (stałe wyglądu, klasa X —
// jak `battleHudTheme.ts` w P5.3).
import {
  VITALS_HP_DARK_CSS,
  VITALS_HP_FULL_CSS,
  VITALS_MOVE_DARK_CSS,
  VITALS_MOVE_FULL_CSS,
} from './unitVitalsPalette';
/** Web: `DaninaLabel` (`game/danina-nazwa.ts:15`) = zawsze `'Podatek'`. */
type DaninaLabel = 'Podatek';
import {
  buildPathLevelIconsRowHtml,
  buildUnitExtraStatusLinesHtml,
  buildUnitVeteranEducationHtml,
  pathStatusRowHasChips,
  unitCardAtkDefLineHtml,
  unitCardStatValueHtml,
  UNIT_CARD_STATUS_CSS,
  pickUnitSufferingFields,
  type UnitCardStatusInput,
  type UnitSufferingStatusFields,
} from './unitCardStatus';
import type { UnitPanelAction } from './unitPanelHud';
import { buildUnitActionBarHtml, UNIT_ACTION_BAR_CSS } from './unitActionBarHtml';
import { armyStackCardLabel, sortArmyStackGeneralsFirst } from './armyStackLabel';
import { valueLabel } from './i18nValues'; // i18n-overlay
import {
  brandIconSvg,
  mapResourceIconSvg,
  terrainIconSvg,
  unitIconSvg,
} from './icons/brandAssets';
import { t } from '../i18n'; // i18n-overlay

/** Ikona plonu jako inline-SVG (reskin emoji 🍞🔨💰🪵🪨 → brand). */
function yieldIconSvg(key: YieldKey): string {
  switch (key) {
    case 'zywnosc': return brandIconSvg('res-food', 16);
    case 'praca': return brandIconSvg('res-work', 16);
    case 'handel': return brandIconSvg('res-treasury', 16);
    case 'drewno': return mapResourceIconSvg('drewno', 16);
    case 'kamien': return mapResourceIconSvg('kamień', 16);
  }
}

/** Owija SVG plonu w span, by trzymał rozmiar i wyrównanie w linii tekstu. */
function yieldIconHtml(key: YieldKey): string {
  return `<span class="cp-yield-ic">${yieldIconSvg(key)}</span>`;
}

/** P5.6: wartości enumu `TerenBazowy` (`types/hex.ts:12-24`) — wyłącznie klucze etykiet (prezentacja). */
// REPIN UI-3-C (web `9b019a7d8` `:27-28`, R-WEB-TERRAIN-ID-NAME-MAP-UNIFY-Q1): web importuje `TEREN_LABEL_PL` z
// `map/terrain-names` (moduł `map/*` — zakaz `check-no-logic-imports`); `labelPl` tej tabeli = 8 etykiet poniżej
// (sprawdzone 1:1 w `run-repin-ui3c`), więc lokalna tabela zostaje.
const TerenBazowy = {
  Laka: 'laka',
  Rownina: 'rownina',
  Wzgorza: 'wzgorza',
  Gory: 'gory',
  PlytkieMorze: 'plytkie_morze',
  Morze: 'morze',
  Pustynia: 'pustynia',
  Polarny: 'polarny',
} as const;
type TerenBazowy = (typeof TerenBazowy)[keyof typeof TerenBazowy];

const TEREN_LABEL: Record<TerenBazowy, string> = {
  get [TerenBazowy.Laka]() { return t('hctp-laka'); },
  get [TerenBazowy.Rownina]() { return t('hctp-rownina'); },
  get [TerenBazowy.Wzgorza]() { return t('hctp-wzgorza'); },
  get [TerenBazowy.Gory]() { return t('hctp-gory'); },
  get [TerenBazowy.PlytkieMorze]() { return t('hctp-plytkie-morze'); },
  get [TerenBazowy.Morze]() { return t('hctp-morze'); },
  get [TerenBazowy.Pustynia]() { return t('hctp-pustynia'); },
  get [TerenBazowy.Polarny]() { return t('hctp-polarny'); },
};

type CityYieldKey = keyof Pick<TileYield, 'zywnosc' | 'praca' | 'handel'>;
type MagazynYieldKey = keyof Pick<TileYield, 'drewno' | 'kamien'>;
type YieldKey = CityYieldKey | MagazynYieldKey;

/**
 * Decyzja Macieja (2026-07-27): plon heksu strumienia podatkowego (klucz silnika
 * `handel`) nazywa się zawsze **Podatek**. Etykieta może być przekazana przez
 * wolającego (main.ts) — domyślnie też "Podatek".
 *
 * SUROW-TERYT-01: Żywność/Praca/Podatek → ekonomia miasta (workedTiles).
 * Magazyn państwa → ulepszenia `surowiec_ilosc_tura` (auto, bez 👤) PLUS drewno/kamień/
 * glina z tileYield na heksach obrabianych (centrum + 👤) — R-HEX-PLONY-MAGAZYN B.
 */
const CITY_YIELD_ROWS: ReadonlyArray<{ key: CityYieldKey; label: string }> = [
  { key: 'zywnosc', get label() { return t('hctp-zywnosc'); } },
  { key: 'praca', get label() { return t('hctp-praca'); } },
  { key: 'handel', get label() { return t('hctp-podatek'); } },
];

/** Etykiety surowców magazynowych (SUROW-TERYT-01 — `surowiec_ilosc_tura`). */
const TERRITORY_RESOURCE_LABEL: Record<TerritoryResourceKey, string> = {
  get drewno() { return t('hctp-drewno'); },
  get kamien() { return t('hctp-kamien'); },
  get glina() { return t('hctp-glina'); },
  get ruda() { return t('hctp-ruda'); },
  get ruda_zelaza() { return t('hctp-ruda-zelaza'); },
  get ruda_cyny() { return t('hctp-ruda-cyny'); },
  get sol() { return t('hctp-sol'); },
  get zloto() { return t('hctp-zloto'); },
  get kon() { return t('hctp-kon'); },
};

function territoryResourceIconHtml(key: TerritoryResourceKey): string {
  return `<span class="cp-yield-ic">${mapResourceIconSvg(key, 16)}</span>`;
}

/**
 * Produkcja surowca przez ulepszenie (ikona + „+50 Kamień/t"). Działa automatycznie, bez 👤 —
 * to reguła domyślna, więc nie dopisujemy „automatycznie"/„bez 👤" ani „magazyn państwa"
 * (R-WEB-HEX-TOOLTIP-IMPROVEMENT-PRODUCTION-TEXT-Q1).
 * P5.6: wiersz `territoryResourceYieldForImprovement` z Rust. REPIN UI-2-D (main `86d510c66` `:135-147`): web woła
 * `territoryResourceYieldForImprovement(key, zloze, ownerEra)` — skalowanie epoką właściciela liczy Rust w
 * `HexImprovementLineDto.magazyn` (ZAŁOŻENIE UI2D-Z1).
 */
function formatTerritoryMagazynPart(row: TerritoryResourceYieldDto | null): string | null {
  if (!row || !(row.amount > 0)) return null;
  const label = TERRITORY_RESOURCE_LABEL[row.resourceKey];
  const icon = territoryResourceIconHtml(row.resourceKey);
  return `${icon} +${row.amount} ${label}/t`;
}

/** Plony magazynowe z terenu (tileYield) — przy 👤 lub centrum miasta (R-HEX-PLONY-MAGAZYN B). */
function formatTerrainMagazynWorkedPart(
  key: 'drewno' | 'kamien' | 'glina',
  amount: number,
): string | null {
  if (!(amount > 0)) return null;
  const label = TERRITORY_RESOURCE_LABEL[key];
  const icon = territoryResourceIconHtml(key);
  return `${icon} ${t('hctp-amount-label-t-przy', { amount: String(amount), label: String(label) })} 👤`;
}

/** Drewno/kamień z terrain-yields — trafia do magazynu przy obrabianiu pola. */
function formatTerrainMagazynWorkedNotes(view: HexTooltipViewDto): string[] {
  const y = view.yieldFull;
  const notes: string[] = [];
  const drewno = formatTerrainMagazynWorkedPart('drewno', y.drewno ?? 0);
  if (drewno) notes.push(drewno);
  const kamien = formatTerrainMagazynWorkedPart('kamien', y.kamien ?? 0);
  if (kamien) notes.push(kamien);
  const glina = formatTerrainMagazynWorkedPart('glina', y.glina ?? 0);
  if (glina) notes.push(glina);
  return notes;
}

/**
 * R-WEB-HEX-TOOLTIP-UNLOCK-LABEL-DEDUP-Q1: etykieta odblokowania (`labelsForImprovementUnlock`)
 * nie powtarza surowca już podanego w wierszu produkcji ("+113 Drewno/t"). Zostają tylko
 * etykiety niosące dodatkową informację (inny surowiec niż w produkcji). Czysta prezentacja.
 * REPIN UI-3-C (web `9b019a7d8` `:166-178`, ZAŁOŻENIE U3C-Z1): web woła `labelsForImprovementUnlock(key)` i
 * `territoryResourceYieldForImprovement(key, zloze, ownerEra)` — w v2 oba wyniki są już w DTO wiersza
 * (`HexImprovementLineDto.unlockLabels` / `.magazyn`, P5.6); filtr (prezentacja) bez zmian.
 */
function unlockLabelsBeyondProduction(imp: HexImprovementLineDto): string[] {
  const unlocks = imp.unlockLabels;
  if (!unlocks.length) return unlocks;
  const row = imp.magazyn;
  if (!row || !(row.amount > 0)) return unlocks;
  const prod = TERRITORY_RESOURCE_LABEL[row.resourceKey].trim().toLowerCase();
  return unlocks.filter(u => u.trim().toLowerCase() !== prod);
}

function formatImprovementDesc(
  imp: HexImprovementLineDto,
  esc: (raw: string) => string,
  tag?: string,
): string {
  const name = esc(imp.name);
  const bonus = formatCityBonusParts(imp.bonus);
  const mag = formatTerritoryMagazynPart(imp.magazyn);
  const unlocks = unlockLabelsBeyondProduction(imp);
  let s = `<b>${name}</b>`;
  if (tag) s += ` (${esc(tag)})`;
  if (mag) {
    // Produkcja surowca NAJPIERW (pod nazwą), potem plony miasta.
    s += `<br><span class="cp-magazyn-line cp-prod-line">${mag}</span><br>→ ${t('hctp-plony-miasta')} ${bonus}`;
  } else {
    s += ` → ${t('hctp-plony-miasta')} ${bonus}`;
  }
  if (unlocks.length) s += ` · ${esc(unlocks.join(', '))}`;
  return s;
}

// REPIN UI-2-D: `formatHexMagazynSummary` (pin `:188-199`) usunięte w main `86d510c66` (`db8fabacc`) — produkcja
// ulepszeń jest w ich własnych wierszach (`formatImprovementDesc`).

function formatCityYieldLine(y: TileYield, empty = '—'): string {
  const parts: string[] = [];
  if ((y.zywnosc ?? 0) > 0) parts.push(`${yieldIconHtml('zywnosc')} ${y.zywnosc}`);
  if ((y.praca ?? 0) > 0) parts.push(`${yieldIconHtml('praca')} ${y.praca}`);
  if ((y.handel ?? 0) > 0) parts.push(`${yieldIconHtml('handel')} ${y.handel}`);
  return parts.length ? parts.join(' · ') : empty;
}

function bonusToTileYield(b: ImprovementBonus): TileYield {
  return {
    zywnosc: b.zywnosc ?? 0,
    praca: b.praca ?? 0,
    handel: (b.handel ?? 0) + (b.pieniadz ?? 0),
    drewno: b.drewno ?? 0,
    kamien: b.kamien ?? 0,
    glina: b.glina ?? 0,
    ruda: 0,
    ruda_zelaza: 0,
  };
}

function formatCityBonusParts(b: ImprovementBonus): string {
  return formatCityYieldLine(bonusToTileYield(b), '—');
}

function cityYieldOnly(y: TileYield): TileYield {
  return {
    zywnosc: y.zywnosc ?? 0,
    praca: y.praca ?? 0,
    handel: y.handel ?? 0,
    drewno: 0,
    kamien: 0,
    glina: 0,
    ruda: 0,
    ruda_zelaza: 0,
  };
}

function subLine(label: string, value: string): string {
  return `<div class="cp-sub"><span class="cp-lbl">${label}:</span> ${value}</div>`;
}

function yieldDetailLine(label: string, value: string): string {
  return `<div class="cp-yield-row"><span class="cp-yield-lbl">${label}</span> ${value}</div>`;
}

// P5.6: `builtImprovementKeys`/`terrainBaseYield`/`fullTileYield`/`yieldParts` (pin `:247-295`: `improvementKeysForHex`,
// `tileYield`, bonus lasu/rzeki, ulepszenia z niezerowym plonem miasta) → `HexTooltipViewDto.{built, yieldParts, yieldFull}` (Rust).

/** Rozbicie plonów miasta: baza + modyfikatory = suma (tylko Żywność/Praca/Podatek). */
function formatCityYieldBreakdownHtml(view: HexTooltipViewDto): string {
  const parts = view.yieldParts;
  const total = cityYieldOnly(view.yieldFull);
  const lines: string[] = [];

  for (const { key, label } of CITY_YIELD_ROWS) {
    const icon = yieldIconHtml(key);
    const baseVal = cityYieldOnly(parts[0]?.delta ?? { zywnosc: 0, praca: 0, handel: 0, drewno: 0, kamien: 0, glina: 0, ruda: 0, ruda_zelaza: 0 })[key] ?? 0;
    const mods = parts.slice(1)
      .map(p => ({ label: p.label, v: cityYieldOnly(p.delta)[key] ?? 0 }))
      .filter(m => m.v !== 0);
    const sumVal = total[key] ?? 0;
    if (sumVal === 0 && baseVal === 0 && mods.length === 0) continue;

    let text = `<b>${sumVal}</b>`;
    let modsTxt = '';
    for (const m of mods) {
      modsTxt += ` ${m.v > 0 ? '+' : ''}${m.v} ${m.label}`;
    }
    text += ` <span class="cp-yield-detail">${t('hctp-yield-detail', { icon, label, base: String(baseVal), mods: modsTxt })}</span>`;
    lines.push(yieldDetailLine(`${icon} ${label}`, text));
  }

  if (lines.length === 0) {
    return yieldDetailLine(t('hctp-plony'), t('hctp-0-nieuzyteczne'));
  }
  return lines.join('');
}

/**
 * REPIN UI-3-C (web `9b019a7d8` `:330-346`, ZAŁOŻENIE U3C-Z2): web deduplikuje etykiety surowców w
 * `collectResourceLabels` (P5.6 → Rust, `HexTooltipViewDto.resourceLabels`). Tu ten sam filtr (linie `:334-346`
 * bajtowo) stosowany do listy z Rust, w tej samej kolejności: lista po starym filtrze (małe litery) daje ten sam
 * wynik co surowa lista, a filtr jest idempotentny — wynik nie zależy od tego, czy Rust już stosuje nową regułę.
 */
function dedupResourceLabels(labels: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  // R-WEB-TOOLTIP-RESOURCES-LINE-DEDUP-Q1: dedup bez wrażliwości na diakrytyki; etykieta
  // ogólna ('Ruda') jest zbędna, gdy jest już doprecyzowana ('Ruda miedzi'), a 'Las (drewno)'
  // — gdy 'Drewno' już jest w linii (ta sama informacja dwa razy).
  const norm = (s: string): string =>
    s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  const push = (label: string): void => {
    const k = norm(label);
    if (seen.has(k)) return;
    if (k === 'las (drewno)' && seen.has('drewno')) return;
    for (const s of seen) if (s.startsWith(`${k} `)) return;
    seen.add(k);
    out.push(label);
  };
  for (const label of labels) push(label);
  return out;
}

// P5.6: `collectResourceLabels` (pin `:327-358`: widoczność złoża lamy wg cywilizacji, etykieta złoża i ukrytego złoża
// wg epoki, etykiety odblokowań ulepszeń, las, rzeka) → `HexTooltipViewDto.resourceLabels` (Rust).
// P5.6: `hexHasRiverAccess` + `listTerrainPossibleImprovements` (pin `:360-513`: bramki terenu/lasu/złoża/cywilizacji,
// rzeka na heksie lub u sąsiada, limit 10 pozycji) → `HexTooltipViewDto.possible` (Rust; ta sama reguła co
// `createQualifier` silnika). Panel tylko formatuje wiersz (jak pin `:503-509`).
function formatPossibleImprovementLine(p: HexImprovementLineDto): string {
    const bonus = formatCityBonusParts(p.bonus);
    const mag = formatTerritoryMagazynPart(p.magazyn);
    const unlocks = unlockLabelsBeyondProduction(p);
    let line = `<b>${p.name}</b> → ${mag ? `${mag} · ` : ''}${t('hctp-plony-miasta')} ${bonus}`;
    if (unlocks.length) line += ` · ${t('hctp-odblok')} ${unlocks.join(', ')}`;
    return line;
}

export interface HexContextTooltipInput {
  q: number;
  r: number;
  /**
   * P5.6: zamiast `hex`/`map`/`playerCivType`/`currentEra` (pin `:518,527,536,542`) — widok heksa policzony przez
   * Rust (`HexTooltipViewDto`, P5-0 §6.7) dla gracza (bramka lamy, epoka złóż, rzeka u sąsiada).
   */
  view: HexTooltipViewDto;
  cityName?: string | null;
  /**
   * P5.6: nazwa wyświetlana miasta z Rust (`display_name`, P5-0 §3.2; web `formatEntityDisplayName({ baseName:
   * cityName, isCityState })`, pin `:620` — dopisek miasta-państwa). Zastępuje `cityIsCityState`.
   */
  cityDisplayLabel?: string | null;
  /** Etykieta cywilizacji właściciela (obce miasto). */
  cityOwnerLabel?: string | null;
  /** Ludność miasta (gdy znana z odkrycia). */
  cityPopulation?: number | null;
  /**
   * R-HEX-PLONY-MAGAZYN B: plony drewno/kamień/glina z terenu trafiają do magazynu
   * tylko przy 👤 (lub centrum miasta). Bez tego — nie pokazuj „przy 👤" na gołym heksie.
   */
  hexWorkedForMagazyn?: boolean;
  /**
   * Etykieta strumienia podatkowego (zawsze "Podatek" od 2026-07-27); opcjonalna
   * dla kompatybilności wołających.
   */
  daninaLabel?: DaninaLabel;
  esc: (raw: string) => string;
}

export function buildHexContextTooltipHtml(input: HexContextTooltipInput): string {
  const { q, r, view, esc, cityName } = input;
  const teren = TEREN_LABEL[view.terrainBase as TerenBazowy] ?? esc(String(view.terrainBase));
  const resources = dedupResourceLabels(view.resourceLabels);
  const built = view.built;
  const implicitKeys = view.implicit;
  const possible = view.possible.map(formatPossibleImprovementLine);

  const lines: string[] = [];

  const terrainIc = `<span class="cp-terrain-ic">${terrainIconSvg(String(view.terrainBase), 18)}</span>`;
  lines.push(`<div class="cp-hero-names">${terrainIc}${esc(teren)}</div>`);
  lines.push(`<div class="cp-hero-sub">${t('hctp-heks-q-r', { q: String(q), r: String(r) })}</div>`);

  if (resources.length > 0) {
    const withIcons = resources.map((r) => {
      const ic = `<span class="cp-res-ic">${mapResourceIconSvg(r, 16)}</span>`;
      return `${ic}${esc(r)}`;
    });
    lines.push(subLine(t('hctp-surowce-zasoby'), withIcons.join(' · ')));
  } else {
    lines.push(subLine(t('hctp-surowce-zasoby'), t('hctp-brak-zloza')));
  }

  if (built.length > 0) {
    const builtDesc = built.map((imp) => formatImprovementDesc(imp, esc, t('hctp-postawione'))).join('<br>');
    lines.push(subLine(t('hctp-ulepszenia-postawione'), builtDesc));
  }

  if (implicitKeys.length > 0) {
    const impDesc = implicitKeys.map((imp) => {
      const bonus = formatCityBonusParts(imp.bonus);
      return `<b>${esc(imp.name)}</b> ${t('hctp-naturalne-plony-miasta')} ${bonus}`;
    }).join('<br>');
    lines.push(subLine(t('hctp-hodowla-zloze-aktywne'), impDesc));
  }

  if (built.length === 0 && implicitKeys.length === 0) {
    lines.push(subLine(t('hctp-ulepszenie'), t('hctp-brak-goly-teren')));
  }

  const terrainMagazyn = input.hexWorkedForMagazyn
    ? formatTerrainMagazynWorkedNotes(view)
    : [];
  // Produkcja ulepszeń jest w ich własnych wierszach (wyżej); tu zostaje tylko teren (przy 👤).
  if (terrainMagazyn.length > 0) {
    lines.push(/*q'*/`<div class="cp-yield-head">${t('hctp-surowce-z-terenu-przy')}</div>`);
    lines.push(`<div class="cp-sub cp-magazyn-block">${terrainMagazyn.map(n => `<span class="cp-magazyn-line">${n}</span>`).join('<br>')}</div>`);
  }

  lines.push(/*q'*/`<div class="cp-yield-head">${t('hctp-plony-miasta-rozbicie-przy')}</div>`);
  lines.push(formatCityYieldBreakdownHtml(view));
  lines.push(`<div class="cp-total">${t('hctp-razem-miasto')} ${formatCityYieldLine(cityYieldOnly(view.yieldFull), '0')}</div>`);
  lines.push(/*q'*/`<div class="cp-sub cp-yield-foot">${t('hctp-zywnosc-praca-podatek-ekonomia')}</div>`);

  if (possible.length > 0) {
    lines.push(/*q'*/`<div class="cp-yield-head">${t('hctp-mozliwe-ulepszenia-teren')}</div>`);
    for (const p of possible) {
      lines.push(`<div class="cp-sub cp-possible">${p}</div>`);
    }
  }

  if (cityName) {
    const label = input.cityDisplayLabel ?? cityName;
    lines.push(subLine(t('hctp-miasto'), esc(label)));
    if (input.cityOwnerLabel) {
      lines.push(subLine(t('hctp-wlasciciel'), esc(input.cityOwnerLabel)));
    }
    if (input.cityPopulation != null) {
      lines.push(subLine(t('hctp-ludnosc'), String(Math.round(input.cityPopulation))));
    }
  }

  return lines.join('');
}

export interface UnitContextTooltipInput extends UnitSufferingStatusFields {
  displayName: string;
  /** Podtytuł pod nazwą (np. „2 jednostki na heksie"). */
  headMeta?: string;
  /** Medalion portretu / sygnet właściciela (C-OBCE-JEDN-Q2). */
  ownerEmblemHtml?: string;
  q: number;
  r: number;
  ruchLeft: number;
  ruchMax: number;
  /** Efektywne staty bojowe (C-UNIT-CARD-Q1–Q3). */
  combat: UnitCardCombatDisplay;
  /**
   * P5.6: Moc pola (`fieldPower` z 8 pól `*Effective`, pin `:818-827`) liczy Rust — P5-0 §6.8 (`UnitCardDto.power`
   * rozpisane na atak/obronę/razem).
   */
  fieldPower: FieldPowerDto;
  /** P5.6: poziomy odznak ścieżek + gwiazdki weterana z Rust (`UnitCardDto.badges`; wymóg `unitCardStatus.ts` od P5.3). */
  badges: UnitCardBadgesDto;
  hp?: number;
  category?: string;
  inGarnizon?: boolean;
  /** Właściciel (obca jednostka) — etykieta cywilizacji / miasta-państwa. */
  ownerLabel?: string;
  /** Status relacji gracza z właścicielem (obca jednostka). */
  relationLabel?: string;
  /** Tylko odczyt — ukrywa ruch (podgląd obcej jednostki). */
  readOnly?: boolean;
  /**
   * Sciezki ulepszen jednostek (2026-07-25, game/unit-building-bonuses.ts):
   * etykieta typu "Pancerz +30% · Parametry +20%" (unitBuildingBonusLabel()),
   * lub pusty string / undefined gdy jednostka nie zdobyla jeszcze zadnego
   * bonusu budynkowego. Pokazuje graczowi SKAD wynikaja podniesione staty.
   */
  buildingBonusLabel?: string;
  /** % ścieżki B (parametry) — do ikon koszar w wierszu statusów. */
  parametryPathPp?: number;
  /** % ścieżki A (pancerz) — do ikon kuźni w wierszu statusów. */
  pancerzPathPp?: number;
  /** Doświadczenie bojowe — poziom 1–3 z veteran.ts. */
  veteranProgress?: VeteranProgress | null;
  /**
   * TRZECI SYSTEM -- doświadczenie bojowe / weterani (2026-07-25,
   * game/veteran.ts). Etykieta gotowa z veteranBadgeLabel(), np.
   * "★★ Doświadczony +10%" / "★★★ Weteran +20%"; undefined/pusty string na
   * poziomie 1 (Rekrut, brak odznaki -- świadomie, patrz veteran.ts).
   * Renderowana OSOBNĄ linią, złotym stylem inline -- WIZUALNIE ODRÓŻNIALNA
   * od buildingBonusLabel (odznaki budynkowe: kropki + kolorowa obwódka na
   * żetonie, tekst "Pancerz +X% · Parametry +Y%" bez specjalnego koloru tutaj).
   */
  veteranBadgeLabel?: string;
  /** Krótki tooltip na ★ (title HTML). */
  veteranStarsTooltip?: string;
  /**
   * C-OBCE-JEDN-Q3 B — pełniejsze wyjaśnienie do karty obcej jednostki (Q1).
   * Gdy brak — buildUnitContextTooltipHtml samo nie pokazuje bloku edukacji.
   */
  veteranPanelExplanation?: string;
  /** Linia doświadczenia bojowego (veteranExperienceLine). */
  veteranExperienceLine?: string;
  sentry?: boolean;
  ufortyfikowanyWPolu?: boolean;
  oblegaCityName?: string;
  /** Zasięg ataku (z definicji jednostki). */
  zasieg?: number;
  /** Kompakt (domyślnie) vs rozszerzony panel boczny. */
  expanded?: boolean;
  /** Pokaż przycisk „Więcej szczegółów” w treści (nad paskiem akcji). */
  expandable?: boolean;
  /** Karty jednostek na stosie (widoczne gdy length > 1). */
  stackCards?: ReadonlyArray<{
    id: string;
    name: string;
    /** Rola jednostki dowodzącej, odróżniana od zwykłej jednostki tego samego typu. */
    commanderTitle?: 'Wódz' | 'Generał';
    icon: string;
    hp: number;
    hpMax: number;
    ruchLeft: number;
    ruchMax: number;
    active: boolean;
    /** Zaznaczona do zbiorowego rozwiązania (pole wyboru na karcie). */
    picked?: boolean;
  }>;
  /** Przyciski akcji (kompakt + rozszerzony, na dole karty). */
  actions?: ReadonlyArray<UnitPanelAction>;
  esc: (raw: string) => string;
}

function formatCardHp(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function unitCardStatusFromTooltip(u: UnitContextTooltipInput): UnitCardStatusInput {
  return {
    parametryPathPp: u.parametryPathPp,
    pancerzPathPp: u.pancerzPathPp,
    veteranProgress: u.veteranProgress,
    veteranBadgeLabel: u.veteranBadgeLabel,
    veteranStarsTooltip: u.veteranStarsTooltip,
    veteranExperienceLine: u.veteranExperienceLine,
    veteranPanelExplanation: u.veteranPanelExplanation,
    inGarnizon: u.inGarnizon,
    sentry: u.sentry,
    ufortyfikowanyWPolu: u.ufortyfikowanyWPolu,
    oblegaCityName: u.oblegaCityName,
    // R-STATUS-PRZYCZYNA-CIERPIENIA-Q1=C: głód wojska + deficyt Złota.
    ...pickUnitSufferingFields(u),
    badges: u.badges,
    esc: u.esc,
  };
}

function buildUnitHeadHtml(u: UnitContextTooltipInput): string {
  const subs: string[] = [];
  if (u.ownerLabel) subs.push(`${t('hctp-wlasciciel-2')} ${u.esc(u.ownerLabel)}`);
  if (u.relationLabel) subs.push(`${t('hctp-relacja')} ${u.esc(u.relationLabel)}`);
  const subHtml = subs.length
    ? `<div class="uc-unit-head-sub">${subs.join(' · ')}</div>`
    : '';
  const metaHtml = u.headMeta
    ? `<div class="uc-unit-head-meta">${u.esc(u.headMeta)}</div>`
    : '';
  const emblem = u.ownerEmblemHtml
    ? `<span class="uc-owner-emblem">${u.ownerEmblemHtml}</span>`
    : '';
  return `<div class="uc-unit-head cp-unit-head">${emblem}`
    + `<div class="uc-unit-head-info"><b>${u.esc(u.displayName)}</b>${metaHtml}${subHtml}</div></div>`;
}

function buildUnitExpandButtonHtml(expanded: boolean): string {
  const label = expanded ? t('hctp-mniej-szczegolow') : t('hctp-wiecej-szczegolow');
  return `<button type="button" class="sp-ctx-expand" data-sp-expand>${label}</button>`;
}

function buildUnitStackBarHtml(pct: number, kind: 'hp' | 'mov'): string {
  const width = Math.max(0, Math.min(100, Math.round(pct)));
  return `<div class="sp-unit-stack-bar sp-unit-stack-bar-${kind}"><i style="width:${width}%"></i></div>`;
}

/**
 * Pasek nad kartami stosu: licznik zaznaczenia + „Zaznacz wszystko” (bez generała/wodza)
 * + „Odznacz”. Przyciski idą przez data-act → onContextAction (jak reszta akcji karty).
 */
function buildUnitStackPickBarHtml(cards: NonNullable<UnitContextTooltipInput['stackCards']>): string {
  const total = cards.length;
  const picked = cards.filter(c => c.picked === true).length;
  const count = picked > 0
    ? `${t('hctp-zaznaczono-picked-z', { picked: String(picked) })} ${total}`
    : `${t('hctp-zaznacz-do-rozwiazania-total', { total: String(total) })}`;
  return '<div class="sp-unit-pick-bar">'
    + `<span class="sp-unit-pick-count" data-pick-count>${count}</span>`
    + '<span class="sp-unit-pick-btns">'
    + '<button type="button" class="sp-unit-pick-btn" data-act="pick-all"'
    + /*q'*/` title="${t('hctp-zaznacz-wszystkie-jednostki-op')}">${t('hctp-zaznacz-wszystko')}</button>`
    + `<button type="button" class="sp-unit-pick-btn" data-act="pick-none"${picked === 0 ? ' disabled' : ''}>${t('hctp-odznacz')}</button>`
    + '</span></div>';
}

function buildUnitStackCardsHtml(
  cards: NonNullable<UnitContextTooltipInput['stackCards']>,
  esc: (raw: string) => string,
): string {
  if (cards.length <= 1) return '';
  // Generałowie/wodzowie zawsze na początku listy — odróżnialni nawet w długim stosie.
  const ordered = sortArmyStackGeneralsFirst(cards);
  let html = buildUnitStackPickBarHtml(cards) + '<div class="sp-unit-stack">';
  for (const c of ordered) {
    const hpPct = c.hpMax > 0 ? (c.hp / c.hpMax) * 100 : 0;
    const movPct = c.ruchMax > 0 ? (c.ruchLeft / c.ruchMax) * 100 : 0;
    const isCommander = c.commanderTitle === 'Wódz' || c.commanderTitle === 'Generał';
    const cardLabel = armyStackCardLabel(c);
    const pickLabel = `${t('hctp-zaznacz-do-rozwiazania')} ${cardLabel}`;
    html += `<div class="sp-unit-stack-card${c.active ? ' on' : ''}${isCommander ? ' commander' : ''}${c.picked ? ' picked' : ''}" data-unit="${esc(c.id)}"`
      + (isCommander ? ` data-commander="true" aria-label="${esc(cardLabel)}" title="${esc(cardLabel)}"` : '')
      + ' role="button" tabindex="0">'
      + `<span class="sp-unit-pick${c.picked ? ' on' : ''}" data-pick="${esc(c.id)}" role="checkbox"`
      + ` tabindex="0" aria-checked="${c.picked ? 'true' : 'false'}" aria-label="${esc(pickLabel)}"`
      + ` title="${t('hctp-zaznacz-do-rozwiazania-2')}"></span>`
      + `<div class="sp-unit-stack-ic">${c.icon || unitIconSvg(undefined)}</div>`
      + (isCommander
        ? `<div class="sp-unit-stack-commander-role">★ ${esc(valueLabel(c.commanderTitle!))}</div><div class="sp-unit-stack-name sp-unit-stack-commander-type">${esc(c.name)}</div>`
        : `<div class="sp-unit-stack-name">${esc(c.name)}</div>`)
      + '<div class="sp-unit-stack-bars">'
      + buildUnitStackBarHtml(hpPct, 'hp')
      + buildUnitStackBarHtml(movPct, 'mov')
      + '</div>'
      + `<div class="sp-unit-stack-meta">${Math.round(c.hp)}/${c.hpMax} · ${c.ruchLeft}/${c.ruchMax}</div>`
      + '</div>';
  }
  return html + '</div>';
}

function unitCurrentHp(u: UnitContextTooltipInput): number {
  if (u.hp != null) return u.hp;
  return u.combat.hpMaxEffective;
}

function buildUnitVitalsHtml(u: UnitContextTooltipInput): string {
  const hpMax = u.combat.hpMaxEffective;
  const hpCur = unitCurrentHp(u);
  const hpPct = hpMax > 0 ? (hpCur / hpMax) * 100 : 0;
  let html = '<div class="sp-unit-vitals">';
  html += '<div class="sp-unit-vital-row">'
    + /*q'*/`<div class="sp-unit-vital-lbl"><span class="sp-unit-vital-l">${t('hctp-zdrowie')}</span>`
    + `<span class="sp-unit-vital-v">${Math.round(hpCur)}/${formatCardHp(hpMax)}</span></div>`
    + buildUnitStackBarHtml(hpPct, 'hp')
    + '</div>';
  if (!u.readOnly) {
    const movPct = u.ruchMax > 0 ? (u.ruchLeft / u.ruchMax) * 100 : 0;
    html += '<div class="sp-unit-vital-row">'
      + /*q'*/`<div class="sp-unit-vital-lbl"><span class="sp-unit-vital-l">${t('hctp-ruch')}</span>`
      + `<span class="sp-unit-vital-v">${u.ruchLeft}/${u.ruchMax}</span></div>`
      + buildUnitStackBarHtml(movPct, 'mov')
      + '</div>';
  }
  return html + '</div>';
}

function buildUnitForcesHtml(u: UnitContextTooltipInput): string {
  const { combat } = u;
  // BUG-TOOLTIP-MOC-NIEPELNA (2026-08-08): wzór kanoniczny fieldPower() ma 8 pól
  // wejściowych; brakowało tu weaponDamage/piercing/chargeBonus/missileAttack —
  // luka 0-19,5 pkt Mocy, mediana 7 pkt, niezerowa dla 73/75 jednostek w
  // units.json (zerowa dla Zwiadowcy i Wieży oblężniczej; przedział 18-19,5 pkt
  // to tylko 8/75 jednostek, nie wartość typowa). Wszystkie 8 pól czytane z tej samej konwencji "*Effective"
  // (softFrac budynki+weteran) co atakEffective/obronaEffective, dla spójności
  // wewnątrz tego tooltipa.
  // P5.6: `fieldPower({ meleeAttack: atakEffective, … missileAttack: missileAttackEffective })` → `u.fieldPower` (Rust).
  const power = u.fieldPower;
  return '<div class="sp-unit-forces">'
    + /*q'*/`<div class="sp-unit-forces-head">${t('hctp-sily-zastosowane')}</div>`
    + `<div class="sp-unit-forces-line"><span class="sp-unit-forces-l">${t('hctp-atak-obrona')}</span>`
    + `<span class="sp-unit-forces-v">${unitCardAtkDefLineHtml(combat)}</span></div>`
    + `<div class="sp-unit-forces-line"><span class="sp-unit-forces-l">${t('hctp-pancerz')}</span>`
    + `<span class="sp-unit-forces-v">${unitCardStatValueHtml(combat.pancerzEffective, combat.pancerzBase)}</span></div>`
    + `<div class="sp-unit-forces-line sp-unit-forces-power"><span class="sp-unit-forces-l">${t('hctp-moc-pola')}</span>`
    + `<span class="sp-unit-forces-v">${t('hctp-atak-attack-obrona-defense', { attack: String(power.attack), defense: String(power.defense) })} ${power.total}</span></div>`
    + '</div>';
}

function buildUnitExpandedStatsHtml(u: UnitContextTooltipInput): string {
  const { combat } = u;
  const rows: Array<{ label: string; html: string }> = [
    { label: t('hctp-atak'), html: unitCardStatValueHtml(combat.atakEffective, combat.atakBase) },
    { label: t('hctp-obrona'), html: unitCardStatValueHtml(combat.obronaEffective, combat.obronaBase) },
    { label: t('hctp-pancerz'), html: unitCardStatValueHtml(combat.pancerzEffective, combat.pancerzBase) },
    { label: t('hctp-hp-max'), html: unitCardStatValueHtml(combat.hpMaxEffective, combat.hpMaxBase) },
    { label: t('hctp-zasieg'), html: `<span class="uc-stat-eff">${u.zasieg ?? 0}</span>` },
    { label: t('hctp-ruch-max'), html: `<span class="uc-stat-eff">${u.ruchMax}</span>` },
  ];
  let html = /*q'*/`<div class="sp-unit-expanded-stats-head">${t('hctp-statystyki-jednostki')}</div>`
    + '<div class="sp-unit-expanded-stats">';
  for (const row of rows) {
    html += `<span class="sp-unit-stat"><span class="sp-unit-stat-l">${row.label}</span>`
      + `<span class="sp-unit-stat-v">${row.html}</span></span>`;
  }
  return html + '</div>';
}

export const UNIT_CONTEXT_PANEL_CSS = `
${UNIT_CARD_STATUS_CSS}
.sp-unit-vitals{display:flex;flex-direction:column;gap:8px;margin:8px 0 6px;}
.sp-unit-vital-row{display:flex;flex-direction:column;gap:3px;}
.sp-unit-vital-lbl{display:flex;justify-content:space-between;align-items:baseline;font-size:10px;line-height:1.3;}
.sp-unit-vital-l{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--civ-text-muted,#a09880);}
.sp-unit-vital-v{font-size:10px;color:var(--civ-text-primary,#e8e0c8);font-weight:600;}
.sp-unit-forces{margin:6px 0 4px;padding-top:6px;border-top:1px solid rgba(212,175,90,.12);}
.sp-unit-forces-head{font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--civ-text-muted,#8a8070);margin-bottom:6px;}
.sp-unit-forces-line{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:11px;line-height:1.45;margin:2px 0;}
.sp-unit-forces-l{font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:var(--civ-text-muted,#a09880);flex:0 0 auto;}
.sp-unit-forces-v{color:var(--civ-text-primary,#e8e0c8);text-align:right;}
.sp-unit-forces-power .sp-unit-forces-v{font-size:10px;color:var(--civ-gold-primary,#d4c080);}
.sp-unit-expanded-stats-head{font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--civ-text-muted,#8a8070);margin:10px 0 6px;}
.sp-unit-expanded-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin:0 0 6px;}
.sp-unit-stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin:8px 0 4px;}
.sp-unit-stat{display:flex;flex-direction:column;gap:2px;font-size:11px;line-height:1.35;}
.sp-unit-stat-l{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--civ-text-muted,#a09880);}
.sp-unit-stat-v{color:var(--civ-text-primary,#e8e0c8);}
.sp-unit-stack{display:flex;gap:6px;overflow-x:auto;margin:10px 0 6px;padding-bottom:4px;scrollbar-width:thin;}
.sp-unit-stack-card{flex:0 0 auto;width:76px;padding:6px 4px;border-radius:8px;cursor:pointer;
  border:1px solid rgba(212,175,90,.22);background:rgba(16,20,28,.85);text-align:center;}
.sp-unit-stack-card.on{border-color:rgba(212,175,90,.55);box-shadow:0 0 10px rgba(212,175,90,.12);}
.sp-unit-stack-card.commander{border-color:rgba(232,216,138,.78);background:linear-gradient(180deg,rgba(92,73,28,.4),rgba(10,14,22,.72));box-shadow:inset 0 0 0 1px rgba(232,216,138,.12);}
.sp-unit-stack-commander-role{font-size:8px;font-weight:800;line-height:1.15;color:var(--civ-gold-primary,#e8d88a);white-space:nowrap;}
.sp-unit-stack-commander-type{font-size:8px!important;color:var(--civ-text-muted,#a09880);}
.sp-unit-stack-ic{font-size:18px;line-height:1;min-height:20px;}
.sp-unit-stack-name{font-size:9px;font-weight:600;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-unit-stack-bars{display:flex;flex-direction:column;gap:3px;margin-top:5px;padding:0 3px;}
.sp-unit-stack-bar{height:4px;background:rgba(0,0,0,.38);border-radius:2px;overflow:hidden;}
.sp-unit-stack-bar i{display:block;height:100%;border-radius:2px;}
.sp-unit-stack-bar-hp i{background:linear-gradient(90deg,${VITALS_HP_DARK_CSS},${VITALS_HP_FULL_CSS});}
.sp-unit-stack-bar-mov i{background:linear-gradient(90deg,${VITALS_MOVE_DARK_CSS},${VITALS_MOVE_FULL_CSS});}
.sp-unit-stack-meta{font-size:8px;color:var(--civ-text-muted,#8a8070);margin-top:4px;}
.sp-unit-stack-card{position:relative;}
.sp-unit-stack-card.commander .sp-unit-stack-commander-role{font-size:10px!important;font-weight:900;padding:2px 4px;border-radius:3px;
  background:rgba(232,216,138,.24);color:#fff3b0;}
.sp-unit-stack-card.commander .sp-unit-stack-commander-type{font-size:9px!important;color:#f0e8c8!important;}
.sp-unit-stack-card.picked{border-color:rgba(232,216,138,.9);box-shadow:inset 0 0 0 1px rgba(232,216,138,.35);}
.sp-unit-pick-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;
  margin:8px 0 0;font-size:10px;color:var(--civ-text-muted,#a09880);}
.sp-unit-pick-count{letter-spacing:.04em;}
.sp-unit-pick-btns{display:flex;gap:6px;}
.sp-unit-pick-btn{font:inherit;font-size:9px;letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:5px;
  border:1px solid rgba(212,175,90,.35);background:rgba(20,26,36,.75);color:var(--civ-gold-primary,#e8d88a);cursor:pointer;}
.sp-unit-pick-btn:disabled{opacity:.4;cursor:not-allowed;}
.sp-unit-pick{position:absolute;top:4px;left:4px;width:14px;height:14px;box-sizing:border-box;border-radius:3px;
  border:1.5px solid rgba(212,175,90,.7);background:rgba(0,0,0,.4);cursor:pointer;}
.sp-unit-pick.on{background:var(--civ-gold-primary,#e8d88a);border-color:var(--civ-gold-primary,#e8d88a);}
.sp-unit-pick.on::after{content:'';position:absolute;left:4px;top:0;width:4px;height:8px;
  border:solid #2e2708;border-width:0 2px 2px 0;transform:rotate(45deg);}
.uc-unit-head-meta{font-size:10px;color:var(--civ-text-muted,#a09880);margin-top:3px;font-weight:400;}
${UNIT_ACTION_BAR_CSS}
.sp-unit-card-body{display:flex;flex-direction:column;gap:0;}
.sp-unit-card-expanded .sp-unit-card-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px 14px;align-items:start;}
.sp-unit-card-expanded .sp-unit-card-col{min-width:0;}
.sp-unit-card-expanded .sp-unit-card-col-detail{border-left:1px solid rgba(212,175,90,.18);padding-left:12px;}
.sp-unit-card-foot{display:flex;flex-direction:column;gap:0;margin-top:8px;}
.sp-unit-card-expanded .sp-unit-card-foot{margin-top:8px;}
.sp-unit-card-expanded .sp-unit-stack{flex-wrap:wrap;overflow-x:visible;justify-content:flex-start;}
.sp-ctx-expand{display:block;width:100%;margin-top:10px;padding:6px 10px;border-radius:6px;
  border:1px solid rgba(212,175,90,.35);background:rgba(20,26,36,.75);
  color:var(--civ-gold-primary,#e8d88a);font-size:10px;letter-spacing:.12em;text-transform:uppercase;
  cursor:pointer;font-family:inherit;text-align:center;}
.sp-ctx-expand:hover{border-color:rgba(212,175,90,.55);background:rgba(28,34,46,.9);}
.sp-army-sel-lbl{font-size:10px;color:var(--civ-text-muted,#a09880);margin:8px 0 4px;letter-spacing:.04em;}
.sp-army-sel-lbl b{color:var(--civ-gold-primary,#e8d88a);font-weight:600;}
`;

function buildArmySelectedUnitLabelHtml(
  cards: NonNullable<UnitContextTooltipInput['stackCards']>,
  esc: (raw: string) => string,
): string {
  const active = cards.find(c => c.active);
  if (!active) return '';
  const activeName = active.commanderTitle
    ? `${valueLabel(active.commanderTitle)} — ${active.name}`
    : active.name;
  return `<div class="sp-army-sel-lbl">${t('hctp-wybrana-jednostka')} <b>${esc(activeName)}</b></div>`;
}

function buildUnitDetailExtrasHtml(u: UnitContextTooltipInput, statusInput: UnitCardStatusInput): string {
  const parts: string[] = [buildUnitExpandedStatsHtml(u)];

  const extra = buildUnitExtraStatusLinesHtml(statusInput);
  if (extra) parts.push(`<div class="cp-sub">${extra}</div>`);

  const vetEdu = buildUnitVeteranEducationHtml(statusInput);
  if (vetEdu) parts.push(`<div class="cp-sub">${vetEdu}</div>`);

  if (u.buildingBonusLabel && !pathStatusRowHasChips(statusInput)) {
    parts.push(subLine(t('hctp-ulepszenia-budynki'), u.esc(u.buildingBonusLabel)));
  }

  return parts.join('');
}

function buildUnitCompactBodyHtml(u: UnitContextTooltipInput, statusInput: UnitCardStatusInput): string {
  const isArmy = (u.stackCards?.length ?? 0) > 1;
  const lines: string[] = [buildUnitHeadHtml(u)];

  if (isArmy && u.stackCards) {
    lines.push(buildUnitStackCardsHtml(u.stackCards, u.esc));
  } else {
    lines.push(buildUnitVitalsHtml(u));
    lines.push(buildUnitForcesHtml(u));
    lines.push(buildPathLevelIconsRowHtml(statusInput));
  }

  return lines.join('');
}

function buildUnitExpandedBodyHtml(u: UnitContextTooltipInput, statusInput: UnitCardStatusInput): string {
  const isArmy = (u.stackCards?.length ?? 0) > 1;
  let basicCol = buildUnitHeadHtml(u);
  let detailCol = '';

  if (isArmy && u.stackCards) {
    basicCol += buildUnitStackCardsHtml(u.stackCards, u.esc);
    detailCol += buildArmySelectedUnitLabelHtml(u.stackCards, u.esc);
    detailCol += buildUnitVitalsHtml(u);
    detailCol += buildUnitForcesHtml(u);
    detailCol += buildPathLevelIconsRowHtml(statusInput);
  } else {
    basicCol += buildUnitVitalsHtml(u);
    basicCol += buildUnitForcesHtml(u);
    basicCol += buildPathLevelIconsRowHtml(statusInput);
  }

  detailCol += buildUnitDetailExtrasHtml(u, statusInput);

  return '<div class="sp-unit-card-cols">'
    + `<div class="sp-unit-card-col sp-unit-card-col-basic">${basicCol}</div>`
    + `<div class="sp-unit-card-col sp-unit-card-col-detail">${detailCol}</div>`
    + '</div>';
}

export function buildUnitContextTooltipHtml(u: UnitContextTooltipInput): string {
  const statusInput = unitCardStatusFromTooltip(u);
  const expanded = u.expanded === true;
  const bodyHtml = expanded
    ? buildUnitExpandedBodyHtml(u, statusInput)
    : buildUnitCompactBodyHtml(u, statusInput);

  const footer: string[] = [];
  if (u.expandable) {
    footer.push(buildUnitExpandButtonHtml(expanded));
  }
  if (u.actions && u.actions.length > 0) {
    footer.push(buildUnitActionBarHtml(u.actions));
  }

  const footHtml = footer.length
    ? `<div class="sp-unit-card-foot">${footer.join('')}</div>`
    : '';

  return `<div class="sp-unit-card-body${expanded ? ' sp-unit-card-expanded' : ''}">${bodyHtml}${footHtml}</div>`;
}
