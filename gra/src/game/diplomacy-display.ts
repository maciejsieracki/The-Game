/**
 * diplomacy-display.ts — dane prezentacyjne dyplomacji (D3-UX BBBB, lane CYW).
 * UI / SILNIK: tagi charakteru, stosunek Mocy, tooltip Respekt.
 */
import civsRaw from '../../data/civs.json';
import { civMatrixParam, loadCivMatrix } from './civ-matrix';
import type { DiplomacyPerNacjaRow } from './civ-ai-data';
import { diplomacyPerNacjaRow } from './civ-ai-data';
import { clampRelationForWar, computeRespekt } from './diplomacy';
import { RodzajTraktatu } from '../types/diplomacy';
import type { ActiveDeal, TreatyKind } from './diplomacy-treaties';
import { normalizeTreatyKind } from './diplomacy-treaties';
import { formatFullNumber } from '../ui/formatCompactNumber';
import type { BasketItem } from './diplomacy-pn-engine';
import type { ProposalPayload } from './diplomacy-proposals';
import {
  wiarygodnoscLabelPl,
  wiarygodnoscTooltipRozbiciePl,
  type WiarygodnoscRozbicie,
} from './diplomacy-credibility';
import { nazwaWyswietlana } from './text-names';
import { nazwaMiastaDyplomacji } from './diplomacy-city-name';
import { isTruceActive } from './diplomacy-peace-lock';
import { formatTurCountAcc } from '../ui/formatPl';
import { warWearinessNextStagePl, warWearinessStagesSummaryPl, warWearinessTurnsToLevel } from './war-weariness-view';
import wearyParamsRaw from '../../data/war-weariness-params.json';

const MATRIX = loadCivMatrix();

const RESPEKT_TOOLTIP_PL =
  'Respekt pokazuje, jak duża jest wasza Moc w porównaniu z tą nacją. ' +
  '50 = równi. Wyżej = jesteś silniejszy.';

const WIARYGODNOSC_TOOLTIP_DEF_PL =
  'Wiarygodność (W) = globalna reputacja twojego państwa (−100…+100). Twarde bramki: sojusz W≥0, pakt o nieagresji W≥−40.';

const WIARYGODNOSC_TOOLTIP_PL =
  WIARYGODNOSC_TOOLTIP_DEF_PL
  + ' Wpływa na tempo wzrostu Zaufania u wszystkich nacji. Prezenty i handel: max +5 Zaufania/turę (ten sam limit dla każdego — bez bonusu od wysokiej W). Relacja = Zaufanie + Respekt (0–200); w koszyku negocjacji widać „Wpływ Relacji na deal” (±%).';

interface TagRule {
  paramId: string;
  perNacjaKey?: keyof DiplomacyPerNacjaRow;
  scale: '1_10' | '0_1';
  highLabel: string;
  lowLabel: string;
  highAt: number;
  lowAt: number;
}

const TAG_RULES: readonly TagRule[] = [
  {
    paramId: 'dip_otwartosc_handel',
    perNacjaKey: 'otwartoscHandel',
    scale: '1_10',
    highLabel: 'Handlowy',
    lowLabel: 'Izolacjonista',
    highAt: 7,
    lowAt: 3,
  },
  {
    paramId: 'dip_sklonnosc_sojusze',
    perNacjaKey: 'sklonnoscSojusze',
    scale: '1_10',
    highLabel: 'Sojuszniczy',
    lowLabel: 'Samotny wilk',
    highAt: 7,
    lowAt: 3,
  },
  {
    paramId: 'dip_lojalnosc',
    perNacjaKey: 'lojalnosc',
    scale: '1_10',
    highLabel: 'Lojalny',
    lowLabel: 'Zdradziecki',
    highAt: 7,
    lowAt: 3,
  },
  {
    paramId: 'dip_prog_wojny',
    perNacjaKey: 'progWojny',
    scale: '1_10',
    highLabel: 'Wojowniczy',
    lowLabel: 'Ostrożny',
    highAt: 7,
    lowAt: 3,
  },
  {
    paramId: 'dip_pamietliwosc',
    perNacjaKey: 'pamietliwosc',
    scale: '1_10',
    highLabel: 'Pamiętliwy',
    lowLabel: 'Wybaczający',
    highAt: 7,
    lowAt: 3,
  },
];

function civKeyNorm(civKey: string): string {
  return civKey.trim().toLowerCase();
}

function matrixHasCiv(civKey: string): boolean {
  const key = civKeyNorm(civKey);
  return MATRIX.cywilizacje.some(c =>
    c.ikonaId.toLowerCase() === key ||
    c.typCywilizacji.toLowerCase() === key ||
    c.Cywilizacja.toLowerCase() === key,
  );
}

function perNacjaByCivKey(civKey: string): DiplomacyPerNacjaRow | undefined {
  const key = civKeyNorm(civKey);
  const civ = civsRaw.cywilizacje.find(c =>
    String(c.ikonaId ?? '').toLowerCase() === key ||
    String(c.typCywilizacji ?? '').toLowerCase() === key ||
    String(c.Cywilizacja ?? '').toLowerCase() === key,
  );
  if (!civ?.Cywilizacja) return undefined;
  return diplomacyPerNacjaRow(civ.Cywilizacja);
}

function dipScalar(civKey: string, rule: TagRule): number {
  if (matrixHasCiv(civKey)) {
    return civMatrixParam(civKey, rule.paramId);
  }
  const pn = perNacjaByCivKey(civKey);
  if (rule.perNacjaKey && pn) {
    const v = pn[rule.perNacjaKey];
    if (typeof v === 'number') {
      return rule.scale === '0_1' ? v : v;
    }
  }
  return MATRIX.defaults[rule.paramId] ?? (rule.scale === '0_1' ? 0.5 : 5);
}

function tagCandidates(civKey: string): { label: string; weight: number }[] {
  const out: { label: string; weight: number }[] = [];
  for (const rule of TAG_RULES) {
    const v = dipScalar(civKey, rule);
    const mid = rule.scale === '0_1' ? 0.5 : 5;
    if (v >= rule.highAt) {
      out.push({ label: rule.highLabel, weight: Math.abs(v - mid) });
    } else if (v <= rule.lowAt) {
      out.push({ label: rule.lowLabel, weight: Math.abs(v - mid) });
    }
  }
  out.sort((a, b) => b.weight - a.weight);
  return out;
}

/**
 * Tagi charakteru nacji (D3-UX-3B) — max 3, bez liczb z Excela.
 * @param civKey ikonaId / typCywilizacji / nazwa PL z civs.json
 */
export function diplomacyPersonalityTags(civKey: string, maxTags = 3): string[] {
  if (!civKey.trim()) return [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const c of tagCandidates(civKey)) {
    if (seen.has(c.label)) continue;
    seen.add(c.label);
    tags.push(c.label);
    if (tags.length >= maxTags) break;
  }
  return tags;
}

/** typCywilizacji / ikonaId → etykieta okręgu kulturowego (przymiotnik PL, jak w units.json). */
const CIV_KEY_TO_CULTURE_LABEL: Readonly<Record<string, string>> = {
  grecy: 'Grecka',
  rzymianie: 'Rzymska',
  chinczycy: 'Chińska',
  inkowie: 'Inkańska',
  zulusi: 'Zuluska',
  egipt: 'Egipska',
  sumer: 'Sumeryjska',
  sumerowie: 'Sumeryjska',
  babilon: 'Sumeryjska',
  celtowie: 'Celtycka',
  germanie: 'Germańska',
  harappa: 'Harappańska',
  hetyci: 'Chetycka',
  slowianie: 'Słowiańska',
  babilonia: 'Babilońska',
  asyria: 'Asyryjska',
  fenicjanie: 'Fenicka',
};

/** Etykieta kultury państwa (np. „Grecka", „Chetycka") — bez prefiksu „Kultura:". */
export function civCultureLabelForKey(civKey: string | null | undefined): string | undefined {
  if (!civKey?.trim()) return undefined;
  const key = civKeyNorm(civKey);
  const direct = CIV_KEY_TO_CULTURE_LABEL[key];
  if (direct) return direct;
  const civ = civsRaw.cywilizacje.find(c =>
    String(c.ikonaId ?? '').toLowerCase() === key ||
    String(c.typCywilizacji ?? '').toLowerCase() === key ||
    String(c.Cywilizacja ?? '').toLowerCase() === key,
  );
  const name = civ?.Cywilizacja;
  if (typeof name !== 'string' || !name.trim()) return undefined;
  return CIV_KEY_TO_CULTURE_LABEL[String(civ?.typCywilizacji ?? civ?.ikonaId ?? '').toLowerCase()] ?? name;
}

/** typCywilizacji (okręg kulturowy) — np. ateny i sparta → „grecy”. */
function civTypCywilizacjiKey(civKey: string): string {
  const key = civKeyNorm(civKey);
  const civ = civsRaw.cywilizacje.find(c =>
    String(c.ikonaId ?? '').toLowerCase() === key ||
    String(c.typCywilizacji ?? '').toLowerCase() === key ||
    String(c.Cywilizacja ?? '').toLowerCase() === key,
  );
  const typ = civ?.typCywilizacji;
  if (typeof typ === 'string' && typ.trim()) return typ.trim().toLowerCase();
  return key;
}

/** Czy oba klucze należą do tego samego okręgu kulturowego (typCywilizacji). */
export function sameCultureCircle(
  playerCivKey: string | null | undefined,
  otherCivKey: string | null | undefined,
): boolean {
  if (!playerCivKey?.trim() || !otherCivKey?.trim()) return false;
  return civTypCywilizacjiKey(playerCivKey) === civTypCywilizacjiKey(otherCivKey);
}

/** Tooltip PL dla paska Respekt (D3-UX-4B). */
export function respektTooltipPl(): string {
  return RESPEKT_TOOLTIP_PL;
}

/** Tooltip PL dla Wiarygodności (W) — definicja + bramki sojusz/NAP (WIAR §7 UI). */
export function wiarygodnoscTooltipPl(): string {
  return WIARYGODNOSC_TOOLTIP_PL;
}

/** Krótka definicja W + bramki (prefix tooltipa z rozbiciem). */
export function wiarygodnoscTooltipDefPl(): string {
  return WIARYGODNOSC_TOOLTIP_DEF_PL;
}

function escWiarygodnoscHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Kompaktowy badge Wiarygodności przy tytule cywilizacji (WIAR §7 UI).
 * Pure string — bez DOM; escapowanie HTML jak w diplomacyAudience.ts.
 */
export function wiarygodnoscBadgeHtml(value: number, rozbicie?: WiarygodnoscRozbicie): string {
  const w = Math.round(Math.max(-100, Math.min(100, value)));
  const signed = w > 0 ? '+' + w : String(w);
  const band = wiarygodnoscLabelPl(w);
  const tipBody = rozbicie
    ? WIARYGODNOSC_TOOLTIP_DEF_PL + ' ' + wiarygodnoscTooltipRozbiciePl(rozbicie, band)
    : WIARYGODNOSC_TOOLTIP_PL;
  const tone = w < 0 ? ' neg' : w > 0 ? ' pos' : '';
  return (
    '<span class="da-wiar-badge' + tone + '" title="' + escWiarygodnoscHtml(tipBody) + '">'
    + 'W ' + escWiarygodnoscHtml(signed) + ' · ' + escWiarygodnoscHtml(band)
    + '</span>'
  );
}

/** Formalny stan umów między państwami (odrębny od nastawienia / score). */
export type FormalDiplomaticKind = 'wojna' | 'sojusz' | 'pakt' | 'handel' | 'pokoj' | 'brak';

export interface FormalDiplomaticStatus {
  label: string;
  kind: FormalDiplomaticKind;
}

export interface FormalDiplomaticInput {
  relationStatus: 'wojna' | 'pokoj' | 'sojusz' | 'neutralni';
  /** @deprecated — użyj allianceFormalKind */
  hasAlliance?: boolean;
  /** wojskowy (sojusz_pelny) lub obronny (sojusz_defensywny); null = brak sojuszu */
  allianceFormalKind?: 'wojskowy' | 'obronny' | null;
  hasNap: boolean;
  hasTrade: boolean;
  contactEstablished: boolean;
}

/** Kanon UI (Maciej 2026-07-29): traktat szlaków handlowych — etykieta dla gracza. */
export const TRAKTAT_HANDLOWY_LABEL = 'Traktat handlowy';

/** Etykiety sojuszu — Maciej 2026-07-31: wojskowy vs obronny (nie „pełny"). */
export const SOJUSZ_WOJSKOWY_LABEL = 'Sojusz wojskowy';
export const SOJUSZ_OBRONNY_LABEL = 'Sojusz obronny';

/**
 * Jeden jawny stan formalny — priorytet: wojna > sojusz > pakt > handel > pokój > brak kontaktu.
 * Etykiety PL dla gracza; bez mieszania z nastawieniem (score).
 */
export function resolveFormalDiplomaticStatus(input: FormalDiplomaticInput): FormalDiplomaticStatus {
  if (input.relationStatus === 'wojna') {
    return { label: 'Wojna', kind: 'wojna' };
  }
  const allianceKind = input.allianceFormalKind
    ?? (input.hasAlliance ? 'wojskowy' : null)
    ?? (input.relationStatus === 'sojusz' ? 'wojskowy' : null);
  if (allianceKind === 'wojskowy') {
    return { label: SOJUSZ_WOJSKOWY_LABEL, kind: 'sojusz' };
  }
  if (allianceKind === 'obronny') {
    return { label: SOJUSZ_OBRONNY_LABEL, kind: 'sojusz' };
  }
  if (input.hasNap) {
    return { label: 'Pakt o nieagresji', kind: 'pakt' };
  }
  if (input.hasTrade) {
    return { label: TRAKTAT_HANDLOWY_LABEL, kind: 'handel' };
  }
  if (input.contactEstablished) {
    return { label: 'Pokój', kind: 'pokoj' };
  }
  return { label: 'Brak kontaktu', kind: 'brak' };
}

/**
 * R-WEB-DIPLO-TRUCE-UNTIL-TURN-DISPLAY-Q1 (#306/#319): napis „Rozejm do tury N” w relacji
 * dyplomacji. N = tura końca rozejmu z danych pary (`truceUntilTurn`), nie stała.
 * Zwraca null, gdy rozejm nie jest aktywny (brak pola, albo `currentTurn >= N`) — wtedy napisu brak.
 * Logika aktywności = isTruceActive (diplomacy-peace-lock.ts), bez zmian reguł rozejmu.
 */
export function truceUntilTurnLabelPl(
  truceUntilTurn: number | null | undefined,
  currentTurn: number,
): string | null {
  if (!isTruceActive(truceUntilTurn, currentTurn)) return null;
  return 'Rozejm do tury ' + Math.floor(truceUntilTurn as number);
}

/**
 * Progi etykiety nastawienia wg ZAUFANIA (R-WEB-DIPLO-LABELS-TRUST-THRESHOLDS-Q1, ABC „C”, 2026-11-13).
 * Osobne od progów umów (progMinimalnyRelacja = 30 pozostaje dla paktu/sojuszu) — nie wiązać ich.
 * Zaufanie < NASTAWIENIE_PROG_WROGI_ZAUFANIE → „Wrogi”; < NASTAWIENIE_PROG_NIEUFNY_ZAUFANIE → „Nieufny”.
 */
export const NASTAWIENIE_PROG_WROGI_ZAUFANIE = 10;
export const NASTAWIENIE_PROG_NIEUFNY_ZAUFANIE = 30;

/** Nastawienie z Zaufania (progi niskie) i sumy Zaufania+Respektu (od Zaufania ≥ 30); w wojnie co najmniej „Wrogi". */
export function nastawienieLabelFromScore(
  zaufanie: number,
  respekt: number,
  opts?: { atWar?: boolean },
): string {
  if (opts?.atWar) return 'Wrogi';
  if (zaufanie < NASTAWIENIE_PROG_WROGI_ZAUFANIE) return 'Wrogi';
  if (zaufanie < NASTAWIENIE_PROG_NIEUFNY_ZAUFANIE) return 'Nieufny';
  const s = Math.max(0, Math.min(200, Math.round(zaufanie + respekt)));
  if (s < 45) return 'Nieufny';
  if (s < 60) return 'Neutralny';
  if (s < 120) return 'Życzliwy';
  return 'Przyjazny';
}

/**
 * Zaufanie/Respekt do wyświetlenia — PRAWDZIWA wartość efektywna (ABC „B”, R-WEB-DIPLO-RESPECT-DISPLAY-TRUE-VALUE-Q1).
 * W wojnie (clampRelationForWar) Zaufanie spada do zera; panel pokazuje wartość efektywną po tej regule.
 * Etykieta „Wrogi” i dopisek (zob. `warRelationCapApplies`) nie zmieniają wartości.
 */
export function effectiveNastawienieScores(
  zaufanie: number,
  respekt: number,
): { zaufanie: number; respekt: number } {
  return { zaufanie, respekt };
}

/** True, gdy w wojnie Zaufanie jest obcinane do zera — wtedy UI dopisuje „w wojnie zaufanie spada do zera”. */
export function warRelationCapApplies(zaufanie: number, respekt: number, atWar: boolean): boolean {
  if (!atWar) return false;
  const c = clampRelationForWar({ zaufanie, respekt, status: 'wojna' });
  return c.zaufanie !== zaufanie || c.respekt !== respekt;
}

/** R-WEB-UI-DIPLO-WEARINESS-DESPAIR-DISPLAY-Q1: procent 0–100 z wartości 0..1 (obcięte do zakresu). */
export function warWearinessPercentPl(value: number): string {
  const v = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  return Math.round(v * 100) + '%';
}

/**
 * Podpowiedź „Desperacja”: opisuje stronę przegrywającą; liczby (udział, wagi, utraty) z war-weariness-params.json.
 * Wynik 0% oznacza, że strona nie jest wyraźnie słabsza (jej udział siły > udzialWyraznie).
 */
function warDespairTooltipPl(): string {
  const L = wearyParamsRaw.przegrywajacy;
  const pct = (v: number): string => Math.round(v * 100) + '%';
  return 'Desperacja przegrywającej strony (skala 0–100%: 0% = brak desperacji, 100% = skrajna gotowość oddania miast) '
    + 'rośnie ze zmęczeniem wojną (' + pct(L.wagaZmeczenia)
    + '), słabością siły (' + pct(L.wagaSily) + ') i utratą miast (' + pct(L.wagaStrat)
    + ' przy nasyceniu ' + L.stratyNasycenie + ' miast). '
    + 'Dotyczy tylko strony przegrywającej i decyduje wyłącznie o tym, czy ta strona składa ofertę miast '
    + '(od progu ' + pct(L.progiStopni[0] ?? 0) + ', nie wcześniej niż po ' + L.ofertaOdTurWojny + ' turach wojny, '
    + 'a bez utraty miast po ' + L.ofertaBezStratOdTur + ' turach); nie wymusza pokoju. '
    + '0%, gdy strona nie jest wyraźnie słabsza (udział jej siły powyżej ' + pct(L.udzialWyraznie) + ').';
}

/**
 * Wiersz „Pokój wymuszony” pod zmęczeniem wojną: etykieta + wartość „za ≈N tur” (liczone z parametrów,
 * tylko przy stałym tempie, bez zmiany posiadania miast). Przy 100% — „już trwa”.
 */
export function warWearinessForcedRowPl(level: number): { label: string; value: string } {
  const Z = wearyParamsRaw.zmeczenie;
  const toForced = warWearinessTurnsToLevel(level, Z.progWymuszonyPokoj);
  return toForced > 0
    ? { label: 'Pokój wymuszony', value: 'za ≈' + formatTurCountAcc(toForced) }
    : { label: 'Pokój wymuszony', value: 'już trwa (100%)' };
}

/**
 * Podpowiedź „Zmęczenie wojną”: skala 0–100%, wzór narastania (tury wojny + utracone miasta) i progi z parametrów.
 * Wiersz „Pokój wymuszony za ≈N tur” liczony z bieżącego poziomu tylko przy stałym tempie (bez zmiany miast).
 */
function warWearinessScaleTooltipPl(level: number): string {
  const Z = wearyParamsRaw.zmeczenie;
  const pct = (v: number): string => Math.round(v * 100) + '%';
  const perTurn = 100 / Z.pelneTur;
  const forced = warWearinessForcedRowPl(level);
  const forcedTxt = forced.value.startsWith('za')
    ? 'Pokój wymuszony ' + forced.value + ' przy obecnym tempie (bez zmiany posiadania miast).'
    : 'Pokój wymuszony już trwa — poziom osiągnął 100%.';
  return 'Zmęczenie wojną: skala 0–100%, gdzie 0% = start wojny, a 100% = pokój wymuszony. '
    + 'Rośnie o ' + perTurn.toFixed(1).replace('.', ',') + '% za każdą turę wojny i o ' + pct(Z.wagaStratMiasta)
    + ' za każde miasto, które zmieniło właściciela. '
    + 'Od ' + pct(Z.progChetnosci) + ' strony chcą pokoju, od ' + pct(Z.progKoncaZmeczenia)
    + ' AI proponuje pokój z miastami, a przy ' + pct(Z.progWymuszonyPokoj) + ' pokój zostaje wymuszony. '
    + forcedTxt + ' ' + warWearinessNextStagePl(level) + ' ' + warWearinessStagesSummaryPl();
}

/** Etykieta i podpowiedź (jedno zdanie) dla zmęczenia wojną („wygrywa"/„rowny") albo desperacji („przegrywa"). */
export function warWearinessLabelPl(view: {
  zmeczenie?: number;
  desperacja?: number;
}): { label: string; tooltip: string } | null {
  if (view.desperacja !== undefined) {
    return {
      label: 'Desperacja ' + warWearinessPercentPl(view.desperacja),
      tooltip: warDespairTooltipPl(),
    };
  }
  if (view.zmeczenie !== undefined) {
    return {
      label: 'Zmęczenie wojną ' + warWearinessPercentPl(view.zmeczenie),
      tooltip: warWearinessScaleTooltipPl(view.zmeczenie),
    };
  }
  return null;
}

/** Krótki podpis pod etykietą nastawienia w audiencji. */
export function nastawienieHintPl(atWar?: boolean): string {
  if (atWar) {
    return 'W trakcie wojny nastawienie nie może być przyjazne — co najmniej wrogie.';
  }
  return 'Ocena relacji i zachowania — niezależna od formalnej wojny i traktatów.';
}

/** Etykieta PL aktywnego traktatu (lista dyplomacji, audiencja, banner). */
export function treatyDisplayLabel(rodzaj: TreatyKind): string {
  const k = normalizeTreatyKind(rodzaj);
  switch (k) {
    case RodzajTraktatu.PaktNieagresji: return 'Pakt nieagresji';
    case 'sojusz_defensywny': return SOJUSZ_OBRONNY_LABEL;
    case 'sojusz_pelny': return SOJUSZ_WOJSKOWY_LABEL;
    case RodzajTraktatu.UmowaHandlowa: return 'Umowa handlowa';
    case RodzajTraktatu.UmowaSzlakow: return TRAKTAT_HANDLOWY_LABEL;
    case RodzajTraktatu.UmowaWymiany: return 'Umowa wymiany';
    case RodzajTraktatu.OtwartGranice: return 'Traktat przemarszu (cywilny)';
    case RodzajTraktatu.PrawoWojskowePrzemarszu: return 'Traktat przemarszu (wojskowy)';
    case RodzajTraktatu.WspolnaWalkaBarbarzyncy: return 'Wspólna walka z barbarzyńcami (3 tury)';
    case RodzajTraktatu.Wasalizacja: return 'Wasalizacja';
    case RodzajTraktatu.Rozejm: return 'Rozejm';
    default: return String(k);
  }
}

function canonicalOwnerPair(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a];
}

/** Aktywne traktaty między dwoma ownerId — etykiety PL do chipów na liście dyplomacji. */
export function activeTreatyLabelsForPair(
  deals: readonly ActiveDeal[],
  ownerA: number,
  ownerB: number,
): string[] {
  const [p0, p1] = canonicalOwnerPair(ownerA, ownerB);
  return deals
    .filter(d => d.strony[0] === p0 && d.strony[1] === p1)
    .map(d => treatyDisplayLabel(d.rodzaj));
}

/**
 * Etykieta stosunku Mocy z perspektywy self (D3-UX-4B).
 * Np. 4020 vs 1980 → "2:1".
 */
export function formatPowerRatioLabel(selfPower: number, otherPower: number): string {
  const self = Math.max(0, Math.round(selfPower));
  const other = Math.max(0, Math.round(otherPower));
  if (self === 0 && other === 0) return '1:1';
  if (other === 0) return self > 0 ? '—' : '1:1';
  const ratio = self / other;
  if (ratio >= 10) return `${Math.round(ratio)}:1`;
  if (ratio >= 1) {
    const r = Math.round(ratio * 10) / 10;
    return Number.isInteger(r) ? `${r}:1` : `${r.toFixed(1)}:1`;
  }
  const inv = other / Math.max(self, 1);
  if (inv >= 10) return `1:${Math.round(inv)}`;
  const ri = Math.round(inv * 10) / 10;
  return Number.isInteger(ri) ? `1:${ri}` : `1:${ri.toFixed(1)}`;
}

/** Jedna linia Moc + stosunek + Respekt (D3-UX-4B). */
export function formatPowerRelationLine(
  selfPower: number,
  otherPower: number,
): { ratioLabel: string; respekt: number } {
  return {
    ratioLabel: formatPowerRatioLabel(selfPower, otherPower),
    respekt: computeRespekt(selfPower, otherPower),
  };
}

/** Klucz ASCII surowca → etykieta PL (spójne z diplomacy-goods.ts). */
const RESOURCE_KEY_LABEL: Readonly<Record<string, string>> = {
  drewno: 'Drewno',
  kamien: 'Kamień',
  glina: 'Glina',
  ruda: 'Ruda miedzi',
  ruda_zelaza: 'Ruda żelaza',
  ruda_cyny: 'Ruda cyny',
  sol: 'Sól',
  zelazo: 'Żelazo',
  braz: 'Brąz',
  cegla: 'Cegła',
  ceramika: 'Ceramika',
  kon: 'Koń',
  owce: 'Owce',
  lama: 'Lama',
  trzoda: 'Trzoda',
  wegiel: 'Węgiel',
  zloto: 'Złoto',
};

export function resourceDisplayLabel(key: string): string {
  const k = key.trim().toLowerCase();
  return RESOURCE_KEY_LABEL[k] ?? (key.charAt(0).toUpperCase() + key.slice(1));
}

export interface BasketItemFormatCtx {
  /** Wymiana cykliczna co turę (resourceTradeMode === 'per_turn'). */
  perTurn?: boolean;
  /** Czas trwania umowy w turach — do liczenia sumy łącznej. */
  turns?: number;
  /**
   * P-DYPLO-KARTA-DECYZJI-BILANS-SKROT-Q1 (GOAL 1-2): pomiń segment
   * „(łącznie X przez Y tur)" — dla skróconych komunikatów (kompaktowa karta panelu
   * bocznego, toast), gdzie właściciel chce widzieć wyłącznie ilość/turę i liczbę tur,
   * bez przemnożonej sumy. Widoki „szczegółów" (stół negocjacji, kreator koszyka) tego
   * pola NIE ustawiają — zachowanie bez zmian (domyślnie false/undefined).
   */
  omitTotal?: boolean;
}

/** Krótka etykieta jednej pozycji koszyka PN (UI + podsumowania stołu negocjacji). */
export function formatBasketItemBrief(item: BasketItem, ctx?: BasketItemFormatCtx): string {
  const perTurn = ctx?.perTurn === true;
  const turns = ctx?.turns;
  const omitTotal = ctx?.omitTotal === true;
  switch (item.typ) {
    case 'zloto': {
      const amt = item.ilosc ?? 0;
      if (perTurn) {
        const base = `${amt} ¤ na turę`;
        if (turns != null && turns > 0 && !omitTotal) {
          return `${base} (łącznie ${amt * turns} ¤ przez ${formatTurCountAcc(turns)})`;
        }
        return base;
      }
      return `jednorazowo ${amt} ¤`;
    }
    case 'praca':
      return perTurn
        ? `${item.ilosc ?? 0} Pracy na turę`
        : `jednorazowo ${item.ilosc ?? 0} Pracy`;
    case 'zywnosc':
      return perTurn
        ? `${item.ilosc ?? 0} Żywności na turę`
        : `jednorazowo ${item.ilosc ?? 0} Żywności`;
    case 'zloze':
      return `dostęp do złoża: ${item.id} (nieaktualne)`;
    case 'tech':
      return `technologia: ${item.id}`;
    case 'jednostka':
      return `jednostka: ${item.id}`;
    case 'surowiec_boolean':
      return `dostęp do surowca: ${resourceDisplayLabel(item.id)} (nieaktualne)`;
    case 'surowiec_ilosc': {
      // R-DYP-PAKIET-USUN (2026-08-08): item.ilosc to sztuki wprost.
      const szt = item.ilosc ?? 1;
      const label = resourceDisplayLabel(item.id);
      if (perTurn) {
        const base = `${szt} ${label} na turę`;
        if (turns != null && turns > 0 && !omitTotal) {
          return `${base} (łącznie ${szt * turns} ${label} przez ${formatTurCountAcc(turns)})`;
        }
        return base;
      }
      return `jednorazowo ${szt} ${label}`;
    }
    case 'miasto':
      // R-WEB-UI-DIPLO-OFFER-CITY-NAMES-RAW-ID-Q1: nazwa miasta, nigdy surowe id.
      return nazwaMiastaDyplomacji(item.id, item.cityLabel);
    default:
      return nazwaWyswietlana(item.id ?? item.typ);
  }
}

export function formatBasketListBrief(
  items: readonly BasketItem[] | undefined,
  ctx?: BasketItemFormatCtx,
): string {
  if (!items?.length) return '—';
  return items.map(i => formatBasketItemBrief(i, ctx)).join(' · ');
}

export interface NegotiationDealParts {
  /** Etykieta wiersza „dają" (Oni dają / Ty dajesz). */
  giveLabel: string;
  giveText: string;
  /** Etykieta wiersza „chcą/dostajesz". */
  wantLabel: string;
  wantText: string;
  /** Czas / tryb umowy (gdy dotyczy). */
  schedule?: string;
}

export function formatNegotiationDealParts(
  payload: ProposalPayload,
  opts: { fromPlayerPerspective?: boolean } = {},
): NegotiationDealParts | null {
  const give = payload.giveItems ?? [];
  const receive = payload.receiveItems ?? [];
  if (give.length === 0 && receive.length === 0) return null;

  const perTurn = payload.resourceTradeMode === 'per_turn';
  const turns = payload.turns;
  const ctx: BasketItemFormatCtx = { perTurn, turns };
  const fromThem = opts.fromPlayerPerspective === true;

  const parts: NegotiationDealParts = {
    giveLabel: fromThem ? 'Oni dają' : 'Ty dajesz',
    giveText: formatBasketListBrief(give, ctx),
    wantLabel: fromThem ? 'Oni chcą' : 'Ty dostajesz',
    wantText: formatBasketListBrief(receive, ctx),
  };

  if (turns != null && turns > 0) {
    if (perTurn) {
      parts.schedule = `Wymiana co turę przez ${formatTurCountAcc(turns)}`;
    } else {
      parts.schedule = `Jednorazowa wymiana (umowa na ${formatTurCountAcc(turns)})`;
    }
  } else if (perTurn) {
    parts.schedule = 'Wymiana co turę (bez limitu tur w ofercie)';
  }

  return parts;
}

/**
 * Podział koszyka na dwie strony stołu — zawsze z perspektywy GRACZA.
 * Lewo: Oferujemy (co my dajemy). Prawo: Oferują (co oni dają).
 * `incoming` = propozycja od drugiej strony (payload w perspektywie proponenta).
 */
export function splitNegotiationDealPlayerSides(
  payload: ProposalPayload,
  incoming: boolean,
): { weOffer: readonly BasketItem[]; theyOffer: readonly BasketItem[]; schedule?: string } | null {
  let give = payload.giveItems ?? [];
  let receive = payload.receiveItems ?? [];
  if (give.length === 0 && receive.length === 0) {
    const legacyGold = payload.goldOnce ?? 0;
    if (legacyGold > 0) {
      give = [{ typ: 'zloto', id: 'zloto', ilosc: legacyGold }];
    } else {
      return null;
    }
  }

  const weOffer = incoming ? receive : give;
  const theyOffer = incoming ? give : receive;

  const perTurn = payload.resourceTradeMode === 'per_turn';
  const turns = payload.turns;
  let schedule: string | undefined;
  if (turns != null && turns > 0) {
    schedule = perTurn
      ? `Wymiana co turę przez ${formatTurCountAcc(turns)}`
      : `Jednorazowa wymiana (umowa na ${formatTurCountAcc(turns)})`;
  } else if (perTurn) {
    schedule = 'Wymiana co turę (bez limitu tur w ofercie)';
  }

  return { weOffer, theyOffer, schedule };
}

/** Tekstowe podsumowanie stołu: Oferujemy | Oferują (perspektywa gracza). */
export function formatNegotiationDealPlayerSummary(
  payload: ProposalPayload,
  incoming: boolean,
  opts?: { omitTotal?: boolean },
): string {
  const split = splitNegotiationDealPlayerSides(payload, incoming);
  if (!split) return '';

  const ctx: BasketItemFormatCtx = {
    perTurn: payload.resourceTradeMode === 'per_turn',
    turns: payload.turns,
    omitTotal: opts?.omitTotal === true,
  };
  const lines = [
    `Oferujemy: ${formatBasketListBrief(split.weOffer, ctx)}`,
    `Oferują: ${formatBasketListBrief(split.theyOffer, ctx)}`,
  ];
  if (split.schedule) lines.push(split.schedule);
  return lines.join(' · ');
}

/** Dane wejściowe do podsumowania gracza na liście dyplomacji (tylko realne pola stanu). */
export interface DiploPlayerSummaryInput {
  militaryPower: number;
  powerRank?: { rank: number; total: number };
  /** Wiarygodność cywilizacji (−100…+100) — stat imperium, nie per-para. */
  wiarygodnosc?: number;
  population?: number;
  armyCount?: number;
  /** Rekruci w pełnych jednostkach werbu — bieżąca pula (floor, jak rekrutUnitEquivalents). */
  recruitsUnits?: number;
  /** Rekruci w pełnych jednostkach werbu — maksimum puli. */
  recruitsUnitsMax?: number;
}

/** Tooltip wiersza „Rekruci” na karcie listy: przeliczenie puli Manpower na pełne jednostki (wzór jak rekrutEkw). */
export const RECRUITS_UNITS_TOOLTIP_PL =
  'Rekruci w jednostkach = pula werbu (Manpower) ÷ koszt jednostki bieżącej epoki (ten sam wzór co rekrutEkw), '
  + 'zaokrąglone w dół do pełnych jednostek. Audiencja pokazuje surową pulę Manpower.';

/** Wiersz „Rekruci: bieżąca / maks. jedn.” w pełnych jednostkach werbu (bez zmiany audiencji). */
export function formatRecruitsUnitsPart(current: number, max: number): string {
  const cur = Math.max(0, Math.floor(current));
  const mx = Math.max(0, Math.floor(max));
  return `Rekruci: ${formatFullNumber(cur)} / ${formatFullNumber(mx)} jedn.`;
}

/** Linie statystyk gracza — spójne z kartami obcych cywilizacji (detail + meta). */
export function formatDiploPlayerSummaryLines(input: DiploPlayerSummaryInput): {
  detailLine: string;
  metaLine: string;
} {
  const detailParts: string[] = [
    `Moc: ${Math.round(Math.max(0, input.militaryPower))}`,
  ];
  if (input.powerRank && input.powerRank.total > 0) {
    detailParts.push(`Ranking mocy: ${input.powerRank.rank}. z ${input.powerRank.total}`);
  }
  if (input.population !== undefined) {
    detailParts.push(`Obywatele: ${Math.floor(input.population)}`);
  }
  if (input.armyCount !== undefined) {
    detailParts.push(`Armia: ${input.armyCount}`);
  }
  if (input.recruitsUnits !== undefined && input.recruitsUnitsMax !== undefined) {
    detailParts.push(formatRecruitsUnitsPart(input.recruitsUnits, input.recruitsUnitsMax));
  }
  const metaParts: string[] = [];
  if (input.wiarygodnosc !== undefined) {
    const w = Math.round(Math.max(-100, Math.min(100, input.wiarygodnosc)));
    const signed = w > 0 ? `+${w}` : String(w);
    metaParts.push(`Wiarygodność: ${signed}`);
  }
  return {
    detailLine: detailParts.join(' · '),
    metaLine: metaParts.join(' · '),
  };
}

/** Dane wejściowe do karty obcej cywilizacji na liście dyplomacji. */
export interface DiploCivListEntryInput {
  cultureLabel?: string;
  epochLabel?: string;
  /** Ich strona — jak oni nas widzą (demografia + ich respekt wobec gracza). */
  theirPopulation?: number;
  theirArmyCount?: number;
  /** Rekruci rozmówcy w pełnych jednostkach werbu: bieżąca pula / maksimum. */
  theirRecruitsUnits?: number;
  theirRecruitsUnitsMax?: number;
  theirRespektTowardPlayer?: number;
  /** Nasza strona — jak my ich widzimy. */
  ourRespektTowardThem?: number;
  zaufanie?: number;
  relationTierLabel?: string;
}

/** Linie karty obcej cywilizacji — kultura/epoka + dwie kropkowane sekcje statystyk. */
export function formatDiploCivListLines(input: DiploCivListEntryInput): {
  metaLine: string;
  detailLine: string;
  perspectiveLine: string;
} {
  const subtitleParts: string[] = [];
  if (input.cultureLabel) subtitleParts.push(input.cultureLabel);
  if (input.epochLabel) subtitleParts.push(input.epochLabel);

  const theirParts: string[] = [];
  if (input.theirPopulation !== undefined) {
    theirParts.push(`Obywatele: ${Math.floor(input.theirPopulation)}`);
  }
  if (input.theirArmyCount !== undefined) {
    theirParts.push(`Armia: ${input.theirArmyCount}`);
  }
  if (input.theirRecruitsUnits !== undefined && input.theirRecruitsUnitsMax !== undefined) {
    theirParts.push(formatRecruitsUnitsPart(input.theirRecruitsUnits, input.theirRecruitsUnitsMax));
  }
  if (input.theirRespektTowardPlayer !== undefined) {
    theirParts.push(`Ich respekt: ${Math.round(input.theirRespektTowardPlayer)}`);
  }

  const ourParts: string[] = [];
  if (input.ourRespektTowardThem !== undefined) {
    ourParts.push(`Nasz respekt: ${Math.round(input.ourRespektTowardThem)}`);
  }
  if (input.zaufanie !== undefined) {
    ourParts.push(`Zaufanie: ${Math.round(input.zaufanie)}`);
  }
  if (input.relationTierLabel) {
    ourParts.push(`Relacja: ${input.relationTierLabel}`);
  }

  return {
    metaLine: subtitleParts.join(' · '),
    detailLine: theirParts.join(' · '),
    perspectiveLine: ourParts.join(' · '),
  };
}

/**
 * Czytelne podsumowanie warunków na stole — perspektywa gracza (incoming) lub
 * proponenta (własna propozycja gracza).
 */
export function formatNegotiationDealSummary(
  payload: ProposalPayload,
  opts: { fromPlayerPerspective?: boolean } = {},
): string {
  const deal = formatNegotiationDealParts(payload, opts);
  if (deal) {
    const lines: string[] = [
      `${deal.giveLabel}: ${deal.giveText}`,
      `${deal.wantLabel}: ${deal.wantText}`,
    ];
    if (deal.schedule) lines.push(deal.schedule);
    return lines.join(' · ');
  }
  if (payload.isGift && (payload.givePn ?? 0) > 0) {
    return `Dar: ${payload.givePn} PW`;
  }
  if (payload.goldOnce) return `Jednorazowo: ${payload.goldOnce} ¤`;
  if (payload.goldPerTurn) return `Co turę: ${payload.goldPerTurn} ¤`;
  return '';
}
