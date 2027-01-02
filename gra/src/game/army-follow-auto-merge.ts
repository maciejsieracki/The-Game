/**
 * army-follow-auto-merge.ts — R-WEB-ARMY-FOLLOW-LEADER-AUTO-MERGE-NO-PROMPT-Q1.
 *
 * Gdy jednostka gracza ma wlaczony tryb „Idz do wodza” (`followGeneral`) i dotarla na heks
 * armii wodza, scalenie dzieje sie AUTOMATYCZNIE, bez monitu o polaczenie. Pytanie o polaczenie
 * zostaje tylko przy recznym najechaniu jednostka bez trybu podazania (decyzja wlasciciela).
 *
 * Modul jest czysty (bez importow z main.ts / renderu) — decyzje sa testowalne headless
 * (gra/tools/army-follow-leader-auto-merge-test.cjs) i uzywa ich promptMergeIfCoLocated w main.ts.
 */
import { canJoinStackAt, type StackUnitLike } from './army-stack-limit';
import { resolveRecruitGeneral } from './recruit-general';

export interface FollowAutoMergeUnit extends StackUnitLike {
  followGeneral?: boolean;
  isGeneral?: boolean;
  rallyGeneralId?: string;
  hp?: number;
  dead?: boolean;
  removed?: boolean;
  routed?: boolean;
}

/**
 * - `merge`: wszystkie wchodzace jednostki podazaja za wodzem, a na heksie stoi wodz → scal bez monitu.
 * - `limit-blocked`: to samo, ale scalenie przekroczyloby limit armii → hint, bez scalania i bez monitu.
 * - `none`: brak automatu → dotychczasowy monit (reczne najechanie albo brak wodza na heksie).
 */
export type FollowAutoMergeDecision = 'none' | 'merge' | 'limit-blocked';

/**
 * Decyzja automatycznego scalenia dla wchodzacych jednostek `arriving` na heks (q,r).
 * `existing` = jednostki wlasciciela juz stojace na heksie (bez wchodzacych);
 * `units` = pelna lista jednostek (do liczenia limitu stosu na heksie).
 */
export function followLeaderAutoMergeDecision(
  units: ReadonlyArray<FollowAutoMergeUnit>,
  arriving: ReadonlyArray<FollowAutoMergeUnit>,
  existing: ReadonlyArray<FollowAutoMergeUnit>,
  q: number,
  r: number,
  limit: number,
): FollowAutoMergeDecision {
  if (arriving.length === 0 || existing.length === 0) return 'none';
  if (!arriving.every(u => u.followGeneral === true && u.isGeneral !== true)) return 'none';
  if (!existing.some(u => u.isGeneral === true)) return 'none';
  if (!canJoinStackAt(units, arriving, q, r, limit)) return 'limit-blocked';
  return 'merge';
}

/**
 * Follow orders from the empire recruitment panel are pinned to a living
 * selected commander. Passing another commander must not merge with that army;
 * a co-located commander may be a different stack. A lost commander or an
 * ordinary nearest-commander order retains the existing fallback policy.
 */
export function pinnedFollowMergeScope(
  units: ReadonlyArray<FollowAutoMergeUnit>,
  arriving: ReadonlyArray<FollowAutoMergeUnit>,
  existing: ReadonlyArray<FollowAutoMergeUnit>,
): { kind: 'ordinary' | 'skip' } | { kind: 'target'; generalId: string } {
  if (arriving.length === 0 || !arriving.every(u => u.followGeneral === true && u.isGeneral !== true)) {
    return { kind: 'ordinary' };
  }
  const targets = new Set<string>();
  for (const u of arriving) {
    const target = resolveRecruitGeneral(u.rallyGeneralId, units, u.ownerId);
    if (target.status === 'ok' && target.general) targets.add(target.general.id);
  }
  if (targets.size === 0) return { kind: 'ordinary' };
  if (targets.size !== 1) return { kind: 'skip' };
  const generalId = [...targets][0]!;
  return existing.some(u => u.id === generalId && u.isGeneral === true)
    ? { kind: 'target', generalId }
    : { kind: 'skip' };
}
