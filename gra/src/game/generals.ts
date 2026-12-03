/** General recruitment cap: one at the start, then one additional General per era. */
export function generalLimitForEra(era: number): number {
  return Number.isFinite(era) ? Math.max(1, Math.floor(era)) : 1;
}

export interface GeneralRosterCount {
  alive: number;
  queued: number;
}

/** A General queued for recruitment reserves a slot just like a living General. */
export function generalSlotsUsed(count: GeneralRosterCount): number {
  return Math.max(0, Math.floor(count.alive)) + Math.max(0, Math.floor(count.queued));
}

export function canRecruitGeneral(era: number, count: GeneralRosterCount): boolean {
  return generalSlotsUsed(count) < generalLimitForEra(era);
}

/**
 * R-WEB-GENERALS-OVER-LIMIT-Q1: bramka NARODZIN wodza. Zakup jest bramkowany (`canRecruitGeneral`), ale
 * pozycja z kolejki rekrutacji moze zmienic wlasciciela razem z miastem (zdobycie, kapitulacja, cesja,
 * aneksja, odbicie zbuntowanego miasta) albo pochodzic ze starego zapisu -- wtedy slot zarezerwowany przez
 * poprzedniego wlasciciela nie istnieje. Jedyny punkt, przez ktory kazdy wodz trafia na mape, to narodziny
 * jednostki: wodz rodzi sie jako wodz TYLKO gdy zyjacych wodzow wlasciciela jest mniej niz limit epoki;
 * w przeciwnym razie rodzi sie jako zwykla jednostka tego samego typu (nic nie ginie, zakup nie przepada).
 */
export function canSpawnQueuedGeneral(era: number, aliveGenerals: number): boolean {
  return Math.max(0, Math.floor(aliveGenerals)) < generalLimitForEra(era);
}

/**
 * R-WEB-GENERALS-OVER-LIMIT-Q1: migracja nadmiaru z zapisu. Zwraca id jednostek, ktore traca flage wodza
 * (zostaja zwyklymi jednostkami tego samego typu, nikt nie jest usuwany). ZASADA WYBORU: dla kazdego
 * wlasciciela zostaja NAJSTARSI wodzowie -- kolejnosc w tablicy `roster` = kolejnosc narodzin (push) --
 * do limitu jego epoki; kazdy kolejny (mlodszy) wodz ponad limit zostaje zwykla jednostka.
 */
export function planGeneralLimitDemotions(
  roster: readonly { id: string; ownerId: number; isGeneral?: boolean }[],
  eraForOwner: (ownerId: number) => number,
): string[] {
  const keptByOwner = new Map<number, number>();
  const demote: string[] = [];
  for (const unit of roster) {
    if (unit.isGeneral !== true) continue;
    const kept = keptByOwner.get(unit.ownerId) ?? 0;
    if (kept < generalLimitForEra(eraForOwner(unit.ownerId))) keptByOwner.set(unit.ownerId, kept + 1);
    else demote.push(unit.id);
  }
  return demote;
}

/**
 * R-WEB-AI-ARMY-ALL-CIVS-GATHER-UNDER-GENERAL-Q1: czy AI ma w tej turze kupic wodza w stolicy (takze w pokoju).
 * Tak, gdy wielka cywilizacja ma stolice i oferte wodza, a zywi + zakolejkowani < limit epoki (Kamien 1, Braz 2).
 * Utrata wodza zwalnia slot, wiec nastepna tura kupuje nowego w stolicy.
 */
export function shouldAiBuyGeneral(state: {
  majorCiv: boolean;
  hasCapital: boolean;
  hasOffer: boolean;
  era: number;
  alive: number;
  queued: number;
}): boolean {
  if (!state.majorCiv || !state.hasCapital || !state.hasOffer) return false;
  return canRecruitGeneral(state.era, { alive: state.alive, queued: state.queued });
}

/** Stone-era leader model: ordinary infantry before the Wheel, ox chariot after it. */
export function stoneGeneralUnitId(hasWheel: boolean): 'Wojownik' | 'Rydwan (woły)' {
  return hasWheel ? 'Rydwan (woły)' : 'Wojownik';
}

export interface GeneralPurchaseRequest extends GeneralRosterCount {
  cityId: string;
  capitalCityId: string;
  era: number;
  requestedQuantity: number;
  requestedItemId: string;
  requestedCost: number;
  offeredItemId: string | null;
  offeredCost: number | null;
}

/** Run the real purchase continuation only when the selected city and offer are valid. */
export function attemptGeneralPurchase(request: GeneralPurchaseRequest, purchase: () => boolean): boolean {
  if (request.requestedQuantity !== 1 || request.cityId !== request.capitalCityId) return false;
  if (!request.offeredItemId || request.offeredItemId !== request.requestedItemId) return false;
  if (request.offeredCost == null || request.offeredCost !== request.requestedCost) return false;
  if (!canRecruitGeneral(request.era, request)) return false;
  return purchase();
}

/** A newborn non-General unit's destination is the live position of its owner's General. */
export function generalFollowDestination(
  unit: { ownerId: number; inGarnizon?: boolean; oblegaCityId?: string },
  general: { ownerId: number; q: number; r: number; id: string; isGeneral?: boolean } | undefined,
): { point: { q: number; r: number }; generalTargetId: string } | null {
  if (!general || general.isGeneral !== true || general.ownerId !== unit.ownerId
      || unit.inGarnizon === true || unit.oblegaCityId) return null;
  return { point: { q: general.q, r: general.r }, generalTargetId: general.id };
}

export interface GeneralFollowCandidate {
  id: string;
  ownerId: number;
  q: number;
  r: number;
  isGeneral?: boolean;
  hp?: number;
  dead?: boolean;
  removed?: boolean;
  routed?: boolean;
}

/** Select the nearest living commander belonging to a non-commander unit's owner. */
export function nearestLivingGeneral<T extends GeneralFollowCandidate>(
  unit: GeneralFollowCandidate,
  roster: readonly T[],
): T | undefined {
  if (unit.isGeneral === true || unit.dead === true || unit.removed === true || unit.routed === true) return undefined;
  return roster
    .filter(candidate => candidate.id !== unit.id
      && candidate.ownerId === unit.ownerId
      && candidate.isGeneral === true
      && candidate.dead !== true
      && candidate.removed !== true
      && candidate.routed !== true
      && (candidate.hp == null || candidate.hp > 0))
    .sort((a, b) => hexDistance(unit.q, unit.r, a.q, a.r) - hexDistance(unit.q, unit.r, b.q, b.r)
      || a.id.localeCompare(b.id))[0];
}

function hexDistance(aq: number, ar: number, bq: number, br: number): number {
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** Plan and enqueue every deferred newborn that can follow its owner's live General. */
export function planDeferredGeneralMarchBatch(
  unitIds: readonly string[],
  planUnit: (unitId: string) => boolean,
  enqueue: (unitIds: string[]) => void,
): string[] {
  const marchingIds: string[] = [];
  for (const unitId of unitIds) {
    if (planUnit(unitId)) marchingIds.push(unitId);
  }
  if (marchingIds.length > 0) enqueue(marchingIds);
  return marchingIds;
}

/**
 * R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (Q48=A): czy opłacony generał w kolejce stolicy czeka na
 * wolne miejsce w stosie. Narodziny wstrzymuje pełny stos na polu stolicy (R-WEB-ARMY-STACK-LIMIT-Q1, bez
 * zmian reguł); ta funkcja wyłącznie decyduje, czy gracz ma zobaczyć komunikat o czekaniu.
 */
export function generalBirthWaitsForStack(queuedGenerals: number, freeSlotsInCapital: number): boolean {
  return Math.max(0, Math.floor(queuedGenerals)) > 0 && Math.max(0, Math.floor(freeSlotsInCapital)) <= 0;
}

/**
 * R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1: ostrzeżenie po zakupie generała, gdy pole stolicy ma
 * co najwyżej jedno wolne miejsce (jedna jednostka więcej zapełni stos i narodziny się wstrzymają).
 */
export function generalPurchaseNeedsStackWarning(freeSlotsAfterPurchase: number): boolean {
  return Math.max(0, Math.floor(freeSlotsAfterPurchase)) <= 1;
}

/** Powód blokady przycisku „Rekrutuj” generała, gdy pole stolicy jest pełne (zakup odrzucany przed opłatą). */
export function generalStackFullReason(limit: number): string {
  return `Pole stolicy jest pełne (${limit} jednostek) — zakup generała możliwy, gdy zwolni się miejsce w stosie`;
}

/** Stały komunikat w karcie generała: opłacony generał czeka na wolne miejsce w stolicy. */
export function generalStackWaitNote(limit: number): string {
  return `Generał czeka na wolne miejsce w stolicy — pole jest pełne (${limit} jednostek). Narodziny wstrzymane do zwolnienia miejsca.`;
}

/** Jednorazowy komunikat po zakupie generała przy zapełniającym się polu stolicy. */
export function generalStackWarningToast(): string {
  return 'Generał zamówiony. Jeśli stos w stolicy się zapełni, generał będzie czekał na wolne miejsce.';
}
