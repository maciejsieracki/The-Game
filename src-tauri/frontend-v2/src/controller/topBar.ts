/**
 * controller/topBar.ts — top HUD bar values from the bridge (`GetTopBar`, R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231).
 *
 * Rust computes the data (`bridge.rs` `GetTopBar` → `BridgeResponse.topBar`, `view-model/src/top_bar.rs`). Web source:
 * `buildHudStateRaw`, `gra/src/main.ts:22225` @ pin `07d2fbd72`; `HudState` fields, `gra/src/ui/hud.ts:91`. This module
 * only decodes and checks the answer; it does NOT compute fields and does NOT draw the bar (that is D2).
 *
 * Gaps (`gaps`) are explicit: a field with a gap is absent from the answer, it is not zero. A missing `zloto` with the
 * gap [`GAP_ZLOTO_FOTEL_OBCY`] means a seat with no treasury in the state, not zero gold.
 */
import type { TopBarBridgeDto } from './bridgeTypes.ts';

/** Gap: era label (web `gameEpochHudLabel(ps.era)`, `main.ts:22458`). */
export const GAP_EPOKA = 'epoka';
/** Gap: era and research progress (web `epokaPostep`, `main.ts:22237`). */
export const GAP_NAUKA = 'nauka';
/** Gap: net treasury change per turn (web `zlotoRate`, `main.ts:22409`). */
export const GAP_SKARBIEC_PRZYROST = 'skarbiecPrzyrost';
/** Gap: food stock and army starvation (web `zywnoscLabel`, `zywnoscRate`, `glodWojska`, `main.ts:22400-22420`). */
export const GAP_ZYWNOSC = 'zywnosc';
/** Gap: labour production and projection (web `praca`, `pracaRate`, `pracaPrognoza`, `main.ts:22415`). */
export const GAP_PRACA = 'praca';
/** Gap: empire culture (web `kultura`, `kulturaRate`, `main.ts:22424`). */
export const GAP_KULTURA = 'kultura';
/** Gap: empire religion (web `religionStock`, `religionRate`, `stateReligion`, `main.ts:22305`). */
export const GAP_RELIGIA = 'religia';
/** Gap: recruits and recruit pool (web `rekruci`, `rekrutEkw`, `kosztJednostki`, `main.ts:22441`). */
export const GAP_REKRUCI = 'rekruci';
/** Gap: army units on the map and recruit regeneration (web `armyUnitsOnMap`, `rekruciRegenPerTurn`). */
export const GAP_ARMIA = 'armia';
/** Gap: empire power (web `power`, `objectivePowerForOwnerEffective(0)`, `main.ts:22246`). */
export const GAP_MOC = 'moc';
/** Gap: discontent, nation and civilization medallion (web `zadowolenie`, `nacja`, `civIconId`, `civKolorHex`). */
export const GAP_TOZSAMOSC_CYWILIZACJI = 'tozsamoscCywilizacji';
/** Gap: stored resources (web `surowceSummary`, `surowceAlert`, `surowceBilans`, `main.ts:22300-22330`). */
export const GAP_SUROWCE = 'surowce';
/** Gap: trade income and route count (web `handelIncome`, `handelRouteCount`). */
export const GAP_HANDEL = 'handel';
/** Gap: diplomacy chips (web `sojusze`, `pakty`, `wojny`, `collectDiploChipCounts`, `main.ts:22237`). */
export const GAP_DYPLOMACJA_CHIPY = 'dyplomacjaChipy';
/** Gap: population change per turn and the absolute population label (web `ludnoscRate`, `ludnoscAbsLabel`). */
export const GAP_LUDNOSC_PRZYROST = 'ludnoscPrzyrost';
/** Gap: era gate tooltip, the reason an era advance is blocked (web `eraGateSummary`). */
export const GAP_EPOKA_BRAMKA = 'epokaBramka';
/** Gap: the Spichlerz II salt bonus (web `uchwalaSolAktywna`, `uchwalaSolSpichlerzIICount`). */
export const GAP_USTAWA_SOL = 'uchwalaSol';
/** Gap: treasury of a seat other than the human seat (web `ps.skarbiec`, `playerStateByHuman.get(ownerId)`, `main.ts:22232`). */
export const GAP_ZLOTO_FOTEL_OBCY = 'zlotoFotelObcy';

/**
 * Every known gap in report table order; an unknown name or a wrong order in the answer is an error.
 * Copy of `KNOWN_TOP_BAR_GAPS` in rust-port/view-model/src/top_bar.rs: names and order MUST match.
 */
export const KNOWN_TOP_BAR_GAPS: readonly string[] = [
  GAP_EPOKA,
  GAP_NAUKA,
  GAP_SKARBIEC_PRZYROST,
  GAP_ZYWNOSC,
  GAP_PRACA,
  GAP_KULTURA,
  GAP_RELIGIA,
  GAP_REKRUCI,
  GAP_ARMIA,
  GAP_MOC,
  GAP_TOZSAMOSC_CYWILIZACJI,
  GAP_SUROWCE,
  GAP_HANDEL,
  GAP_DYPLOMACJA_CHIPY,
  GAP_LUDNOSC_PRZYROST,
  GAP_EPOKA_BRAMKA,
  GAP_USTAWA_SOL,
  GAP_ZLOTO_FOTEL_OBCY,
];

/** Web constant `osiedlaMax: 99` (`main.ts:22456`). */
export const OSIEDLA_MAX_WEB = 99;

/** Decoding error for `topBar` (shape, non-finite numbers, unknown gap, gap order, `zloto`/gap mismatch). */
export class TopBarDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TopBarDecodeError';
  }
}

const TOP_BAR_REQUIRED_KEYS = ['tura', 'ludnosc', 'osiedla', 'osiedlaMax', 'gaps'] as const;
const TOP_BAR_OPTIONAL_KEYS = ['zloto'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeSafeInteger(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new TopBarDecodeError(`topBar: ${where} must be a non-negative integer, got ${String(value)}.`);
  }
  return value;
}

/**
 * Validates `topBar` from a `GetTopBar` answer. A missing required field, an extra key, an unknown gap, a gap listed
 * twice, a gap out of table order, `zloto` without the `zlotoFotelObcy` gap (or the reverse), `osiedla` above
 * `osiedlaMax`, and population without cities are all errors.
 */
export function decodeTopBarResponse(response: unknown): TopBarBridgeDto {
  if (!isRecord(response)) throw new TopBarDecodeError('topBar: bridge answer is not an object.');
  const raw = response.topBar;
  if (raw === undefined) {
    throw new TopBarDecodeError('topBar: bridge answer has no topBar field (engine without GetTopBar?).');
  }
  if (!isRecord(raw)) throw new TopBarDecodeError('topBar: the topBar field is not an object.');
  const allowed = [...TOP_BAR_REQUIRED_KEYS, ...TOP_BAR_OPTIONAL_KEYS] as readonly string[];
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) throw new TopBarDecodeError(`topBar: unknown field "${key}" (the engine does not carry it).`);
  }
  for (const key of TOP_BAR_REQUIRED_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(raw, key)) throw new TopBarDecodeError(`topBar: missing field ${key}.`);
  }

  const tura = nonNegativeSafeInteger(raw.tura, 'tura');
  const ludnosc = nonNegativeSafeInteger(raw.ludnosc, 'ludnosc');
  const osiedla = nonNegativeSafeInteger(raw.osiedla, 'osiedla');
  const osiedlaMax = nonNegativeSafeInteger(raw.osiedlaMax, 'osiedlaMax');
  if (osiedlaMax !== OSIEDLA_MAX_WEB) throw new TopBarDecodeError(`topBar: osiedlaMax must be ${OSIEDLA_MAX_WEB} (web).`);
  if (osiedla > osiedlaMax) throw new TopBarDecodeError('topBar: osiedla above osiedlaMax.');
  if (osiedla === 0 && ludnosc > 0) throw new TopBarDecodeError('topBar: population without cities.');

  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new TopBarDecodeError('topBar: gaps must be an array of strings.');
  }
  let lastKnownIndex = -1;
  for (const gap of gaps) {
    const knownIndex = KNOWN_TOP_BAR_GAPS.indexOf(gap);
    if (knownIndex < 0) throw new TopBarDecodeError(`topBar: unknown gap "${gap}".`);
    if (gaps.indexOf(gap) !== gaps.lastIndexOf(gap)) throw new TopBarDecodeError(`topBar: gap "${gap}" listed twice.`);
    if (knownIndex <= lastKnownIndex) throw new TopBarDecodeError(`topBar: gap "${gap}" is out of report table order.`);
    lastKnownIndex = knownIndex;
  }

  const hasZloto = Object.prototype.hasOwnProperty.call(raw, 'zloto');
  const zlotoGap = gaps.includes(GAP_ZLOTO_FOTEL_OBCY);
  if (hasZloto === zlotoGap) {
    throw new TopBarDecodeError('topBar: zloto and the zlotoFotelObcy gap must be either both present or both absent.');
  }

  const dto: TopBarBridgeDto = { tura, ludnosc, osiedla, osiedlaMax, gaps: [...gaps] };
  if (hasZloto) {
    const zloto = raw.zloto;
    if (typeof zloto !== 'number' || !Number.isSafeInteger(zloto)) {
      throw new TopBarDecodeError(`topBar: zloto must be an integer, got ${String(zloto)}.`);
    }
    dto.zloto = zloto;
  }
  return dto;
}

/**
 * Whether the answer has gap `gap` (the field is not computed on the Rust side). With `true`, a missing field does NOT
 * mean zero: it must not be read as zero or as an empty treasury.
 */
export function hasTopBarGap(topBar: TopBarBridgeDto, gap: string): boolean {
  return topBar.gaps.includes(gap);
}
