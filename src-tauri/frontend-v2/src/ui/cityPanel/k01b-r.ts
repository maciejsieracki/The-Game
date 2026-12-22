/**
 * K01B partia R (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K01B-Q1, runda 1): 15 jednostek pinu
 * gra/src/ui/cityPanel.ts (edb8fb56), ktore w pinie wolaly reguly gry. W porcie reguly ida
 * przez `reguly()` (port wstrzykiwany przez kontroler, k01b-reguly.ts) — UI nie liczy regul.
 * Tresc funkcji = linie pinu po normalizacji (`tools/dom-harness/verify-k01b-copies.mjs`): zmiany to wywolania
 * `reguly().X` zamiast importu z game/ (K01B-Z3), typy DTO `*K` (K01B-Z1) i pozycje ALLOWED w tym skrypcie.
 */
import { fmtDecPl, pluralTur, yieldBrandIconHtml, formatConverterAmount } from './k01a-fundament';
import type { BrandIconSize } from '../icons/brandAssets';
import { reguly } from './k01b-reguly';
import type {
  BuildingDefK,
  CityProductionK,
  GameDataK,
  GrowthPercentBreakdownK,
  OrderBandK,
  ProductionItemK,
  RationParamsK,
} from './k01b-dto';
import { YIELD_BRAND, frontItemK } from './k01b-t';
import type { CityView } from './k01b-t';
// REPIN UI-3-E: web game/citizen-consumption-era (mnożnik epoki zużycia obywateli) — kopia w adapterze k-ui3e-web.
import { citizenConsumptionEraMultiplier, formatCitizenConsumptionMult, formatCitizenConsumptionNumber } from './k-ui3e-web';
import { t } from '../../i18n'; // i18n-overlay

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:980-982 (import logiki etaTurns -> port)
export function queueItemOwnEta(koszt: number, pracaPerTurn: number): number | null {
  return reguly().etaTurns(koszt, 0, pracaPerTurn);
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:949-978
export function queueItemCumulativeEta(
  prod: CityProductionK,
  queueIndex: number,
  pracaPerTurn: number,
  buildingPracaPerTurn = pracaPerTurn,
): number | null {
  if (!(pracaPerTurn > 0) || queueIndex < 1) return null;
  if (prod.wstrzymana === true) return null;
  const front = frontItemK(prod);
  let sum = 0;
  if (front) {
    const frontPraca = front.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
    if (!(frontPraca > 0)) return null;
    const rem = reguly().etaTurns(front.koszt, prod.postep, frontPraca);
    if (rem === null) return null;
    sum += rem;
  }
  for (let i = 1; i < queueIndex; i++) {
    const it = prod.kolejka[i] as ProductionItemK;
    const itemPraca = it.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
    if (!(itemPraca > 0)) return null;
    sum += Math.max(1, Math.ceil(it.koszt / itemPraca));
  }
  const cur = prod.kolejka[queueIndex] as ProductionItemK;
  const curPraca = cur.kind === 'budynek' ? buildingPracaPerTurn : pracaPerTurn;
  if (!(curPraca > 0)) return null;
  sum += Math.max(1, Math.ceil(cur.koszt / curPraca));
  return sum;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:1513-1521
export function clampedGrowthBreakdown(view: CityView, maxSafe?: number): GrowthPercentBreakdownK {
  const bd = view.growthBreakdown;
  if (maxSafe === undefined) return bd;
  const effectiveLevel = Math.min(view.poziomRacji, maxSafe);
  if (effectiveLevel >= view.poziomRacji) return bd;
  const racje = reguly().rationGrowthPercent(effectiveLevel);
  const total = bd.total - bd.racje + racje;
  return { ...bd, racje, total };
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:1523-1532
export function wyzwienieSummaryLabel(level: number, params: RationParamsK, ownerEra = 1): string {
  // R-WEB-CITIZEN-CONSUMPTION-ERA-MULT-Q1: stawka z mnożnikiem epoki właściciela (jedna funkcja
  // `citizenConsumptionEraMultiplier`) — bez zaszytych liczb; mnożnik ×1 nie jest dopisywany.
  const mult = citizenConsumptionEraMultiplier(ownerEra);
  const cost = reguly().rationFoodCostPerPop(level, params) * mult;
  const grow = reguly().rationGrowthPercent(level, params);
  const growTxt = grow > 0 ? `+${grow}` : String(grow);
  const multTxt = mult === 1 ? '' : ` ${t('k01b-r-epoka-ownerera', { ownerEra: String(formatCitizenConsumptionMult(ownerEra)) })}`;
  return `${formatCitizenConsumptionNumber(cost)} 🍞${t('k01b-r-miesz-ture-multtxt-growtxt', { multTxt: String(multTxt), growTxt: String(growTxt) })}`;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:1646-1678
export function buildGrowthProgressUi(
  population: number,
  view: CityView,
  epoch: number,
  fed: boolean,
  atPopCap: boolean,
  growthPctOverride?: number,
): { progressHtml: string; etaHtml: string } {
  void epoch;
  const frac = view.wzrostUlamkowy;
  const growthPct = growthPctOverride ?? view.wzrostProcent;
  const gainSlots = reguly().growthGainPerTurnSlots(population, growthPct, fed, atPopCap);

  const progressHtml =
    `<div class="growth-progress-main">${t('k01b-r-wzrost-ludnosci')} <strong>${fmtDecPl(frac)}</strong> ${t('k01b-r-1-obywatela')}</div>`;

  let etaHtml = '';
  if (atPopCap) {
    etaHtml = /*q'*/`<div class="growth-eta warn">${t('k01b-r-limit-ludnosci-brak-kolejnego')}</div>`;
  } else if (!fed) {
    etaHtml = /*q'*/`<div class="growth-eta warn">${t('k01b-r-brak-wzrostu-miasto-nie')}</div>`;
  } else if (growthPct <= 0) {
    etaHtml = /*q'*/`<div class="growth-eta muted">${t('k01b-r-wzrost-0-brak-kolejnego')}</div>`;
  } else {
    const turns = reguly().turnsUntilNextCitizen(frac, gainSlots);
    if (turns === 0) {
      etaHtml = /*q'*/`<div class="growth-eta ok">${t('k01b-r-kolejny-obywatel-w-tej')}</div>`;
    } else if (turns != null) {
      etaHtml = `<div class="growth-eta ok">${t('k01b-r-kolejny-obywatel-za')} <strong>≈ ${turns}</strong> ${pluralTur(turns)}.</div>`;
    }
  }

  return { progressHtml, etaHtml };
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:4450-4460 (band = wartość DTO, bez porPctBand)
export function orderBandEffectShort(band: OrderBandK | string): string {
  switch (band) {
    case 'lad': return t('k01b-r-bonus-1-10');
    case 'spokoj': return t('k01b-r-brak-kar');
    case 'napiecie': return t('k01b-r-praca-0-95');
    case 'niepokoj': return t('k01b-r-kary-plony-wzrost');
    case 'bunt': return t('k01b-r-migracja-bunt');
    case 'bunt_skrajny': return t('k01b-r-grace-rebelia');
    default: return '';
  }
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6583-6593
/** Przychód budynku na turę — wartość z buildingEffectAtLevel (C-PRZYROST=A). */
export function formatBuildingYieldDetailValue(baza: number, przyrost: number, level: number): string {
  const effect = reguly().buildingEffectAtLevel(baza, przyrost, level);
  if (effect === 0 && baza === 0 && przyrost === 0) return '—';
  const sign = effect >= 0 ? '+' : '';
  const main = `${sign}${effect} ${t('k01b-r-pkt-ture')}`;
  if (przyrost !== 0 && level > 1) {
    return `${main} ${t('k01b-r-poziom-level-baza-baza', { level: String(level), baza: String(baza), przyrost: String(przyrost), level2: String(level - 1) })}`;
  }
  return main;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6595-6602
/** Skrót przychodu na chipie infokarty budynku — realna wartość na poziomie miasta. */
export function formatBuildingYieldChipText(baza: number, przyrost: number, label: string, level: number): string {
  const effect = reguly().buildingEffectAtLevel(baza, przyrost, level);
  const sign = effect >= 0 ? '+' : '';
  const base = `${sign}${effect} ${label}${t('k01b-r-ture')}`;
  if (level > 1) return `${base} (L${level})`;
  return base;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6605-6613
export function formatBuildingYieldScaleRow(def: BuildingDefK, baza: number, przyrost: number): string | null {
  if (przyrost === 0 || def.maksPoziom <= 1) return null;
  const parts: string[] = [];
  for (let l = 1; l <= def.maksPoziom; l++) {
    const v = reguly().buildingEffectAtLevel(baza, przyrost, l);
    parts.push(`L${l}: ${v >= 0 ? '+' : ''}${v}`);
  }
  return parts.join(' · ');
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6615-6654
/** Chipy bonusów (max 3) — mockup Poziom B budynków 1E. */
export function buildingBonusChipsHtml(
  def: BuildingDefK,
  buildings: readonly BuildingDefK[],
  max = 3,
  level = 1,
): string {
  const chips: string[] = [];
  for (const y of YIELD_BRAND) {
    if (chips.length >= max) break;
    const base = def.baza[y.key] ?? 0;
    const inc = def.przyrost[y.key] ?? 0;
    if (base === 0 && inc === 0) continue;
    const val = formatBuildingYieldChipText(base, inc, y.label, level);
    chips.push(
      `<span class="bld-infocard-chip">${yieldBrandIconHtml(y.brandId, 13)}${val}</span>`,
    );
  }
  // Sciezki ulepszen jednostek (2026-07-25, druga tura -- suma lancucha
  // upgradeFrom): mnoznik nie idzie juz do Pracy -- pokaz PRAWDZIWY,
  // SKUMULOWANY efekt (Pancerz / Parametry, wlasny % + cala sciezka
  // poprzednikow) tylko dla 6 rozpoznanych budynkow; dla reszty
  // (Targowisko/Akademia/Pretorium) mnoznik jest odtad calkowicie martwy,
  // wiec chip znika (nie obiecujemy nieistniejacego).
  const role = reguly().mnoznikRoleForBuildingId(def.id);
  if (role) {
    const cumulative = reguly().cumulativeMnoznikForBuildingId(def.id, buildings);
    if (cumulative !== 0 && chips.length < max) {
      const label = role === 'pancerz' ? t('k01b-r-pancerz') : t('k01b-r-parametry');
      chips.push(`<span class="bld-infocard-chip">+${cumulative}% ${label}</span>`);
    }
  }
  const defenseProc = reguly().buildingStructuralDefenseBonusPercent(def.id);
  if (defenseProc != null && chips.length < max) {
    chips.push(
      `<span class="bld-infocard-chip">${yieldBrandIconHtml('chip-garrison', 13)}${t('k01b-r-defenseproc-obrona', { defenseProc: String(defenseProc) })}</span>`,
    );
  }
  return chips.join('');
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6679-6707
export function buildingOwnedBonusCompactHtml(
  def: BuildingDefK,
  level: number,
  buildings: readonly BuildingDefK[],
  opts?: { max?: number; iconSize?: BrandIconSize; compact?: boolean },
): string {
  const max = opts?.max ?? (opts?.compact ? 3 : 5);
  const iconSize = opts?.iconSize ?? (opts?.compact ? 8 : 10);
  const chips: string[] = [];
  for (const y of YIELD_BRAND) {
    if (chips.length >= max) break;
    const val = reguly().buildingEffectAtLevel(def.baza[y.key] ?? 0, def.przyrost[y.key] ?? 0, level);
    if (val === 0) continue;
    chips.push(
      `<span class="bld-owned-chip">${val > 0 ? '+' : ''}${val}${yieldBrandIconHtml(y.brandId, iconSize)}</span>`,
    );
  }
  const role = reguly().mnoznikRoleForBuildingId(def.id);
  if (role && chips.length < max) {
    const cumulative = reguly().cumulativeMnoznikForBuildingId(def.id, buildings);
    if (cumulative !== 0) {
      chips.push(`<span class="bld-owned-chip">+${cumulative}%</span>`);
    }
  }
  if (chips.length === 0) return '';
  return opts?.compact
    ? chips.join('<span class="bld-owned-sep">·</span>')
    : chips.join('');
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6737-6748
export function formatResourceUpkeepText(
  resources: Record<string, number>,
  compact: boolean,
): string {
  const keys = Object.keys(resources);
  if (keys.length === 0) return '';
  return keys
    .map(k => (compact
      ? `−${resources[k]} ${reguly().stockResourceLabel(k)}`
      : `−${resources[k]} ${reguly().stockResourceLabel(k)}/t`))
    .join(' · ');
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6750-6758
export function buildingUpkeepDisplay(
  def: BuildingDefK,
  level: number,
): { gold: number; resources: Record<string, number> } {
  return {
    gold: reguly().buildingUpkeep(def, level),
    resources: reguly().buildingResourceUpkeep(def),
  };
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6760-6771
export function sumOwnedBuildingsResourceUpkeep(
  built: readonly string[],
  data: GameDataK,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of built) {
    const def = data.buildings.find(b => b.id === id);
    if (!def) continue;
    reguly().addResourceCosts(out, reguly().buildingResourceUpkeep(def));
  }
  return out;
}

// pin 9b019a7d8 gra/src/ui/cityPanel.ts:6889-6910
export function formatConverterProductionRowHtml(
  display: { consumed: Record<string, number>; produced: Record<string, number> },
  compact: boolean,
): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(display.consumed)) {
    const r1 = Math.round(v * 10) / 10;
    if (r1 <= 0) continue;
    const amtTxt = formatConverterAmount(v);
    const txt = compact ? `−${amtTxt} ${reguly().stockResourceLabel(k)}` : `−${amtTxt} ${reguly().stockResourceLabel(k)}/t`;
    parts.push(`<span class="bld-owned-conv-in">${txt}</span>`);
  }
  for (const [k, v] of Object.entries(display.produced)) {
    const r1 = Math.round(v * 10) / 10;
    if (r1 <= 0) continue;
    const amtTxt = formatConverterAmount(v);
    const txt = compact ? `+${amtTxt} ${reguly().stockResourceLabel(k)}` : `+${amtTxt} ${reguly().stockResourceLabel(k)}/t`;
    parts.push(`<span class="bld-owned-conv-out">${txt}</span>`);
  }
  if (parts.length === 0) return '';
  return `<span class="bld-owned-conv-label">${t('k01b-r-prod')}</span>` + parts.join(compact ? ' ' : ' · ');
}
