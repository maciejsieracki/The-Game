/**
 * alliance-war-join-loop.ts — pętla dołączania sojuszników do wojny (wyciągnięta z main.ts
 * applyAllianceObligationsOnWar, ALLY1B r3 — obrona FC, zarzut nr 1/4).
 *
 * Czysta kolejność decyzji: pominięcie już-wojujących, bramki R1/R2 i limitu wojen, heurystyka
 * obowiązku (aiHonors), kolejka gracza oraz dołączenie. Wszystkie efekty uboczne i odczyty stanu
 * przychodzą przez `deps` (main.ts podaje domknięcia na stan silnika), więc ta sama pętla jest
 * wykonywana w teście (tools/alliance-war-join-loop-test.cjs) bez DOM i bez main.ts.
 *
 * Zachowanie 1:1 z dawną pętlą w main.ts: kolejność sprawdzeń, aktualizacja `joined` po każdym
 * dołączeniu (późniejsze obowiązki widzą nowe wojny przez isAtWar), brak efektów przy odmowie R1/R2.
 */

export interface AllianceJoinObligation {
  /** Cel, z którym sojusznik musi wejść w wojnę. */
  mustDeclareWarOn: number;
  /** Sojusznicy zobowiązani do wejścia. */
  obligatedAllies: number[];
  /** true = obowiązek z sojuszu PEŁNEGO (ALLY1B Q114=B). */
  sojuszPelny?: boolean;
}

export interface AllianceJoinDeps<O extends AllianceJoinObligation> {
  /** Czy owner jest graczem (kolejka decyzji gracza zamiast automatu). */
  isPlayer(ownerId: number): boolean;
  /** Czy para jest już w wojnie (status 'wojna'). */
  isAtWar(a: number, b: number): boolean;
  /** Bramka R1/R2 dla sojusznika AI (true = nie może dołączyć). Dla gracza zawsze false. */
  blockedByWarRules(allyId: number, targetId: number): boolean;
  /** Limit wojen typu T przekroczony (true = nie może dołączyć). Dla gracza zawsze false. */
  warLimitRefuses(allyId: number, targetId: number): boolean;
  /** Obowiązek honorowany (aiHonorsAllianceWarObligation z kontekstem obowiązku). */
  honors(allyId: number, targetId: number, ob: O): boolean;
  /** Odmowa obowiązku (efekty: wiarygodność, meta, hint) — wywoływane tylko gdy honors=false. */
  onRefused(allyId: number, targetId: number, ob: O): void;
  /** Sojusznik-gracz z obowiązkiem — trafia do kolejki decyzji (bez dołączenia). */
  onPlayerPending(allyId: number, ob: O): void;
  /** Dołączenie AI do wojny (efekty w main.ts). */
  onJoin(allyId: number, targetId: number, ob: O): void;
}

/**
 * Wykonuje pętlę. Zwraca listę `joined` (kolejność dołączeń, startowo `initialJoined`).
 */
export function runAllianceWarJoinLoop<O extends AllianceJoinObligation>(
  obligations: readonly O[],
  initialJoined: readonly number[],
  deps: AllianceJoinDeps<O>,
): number[] {
  const joined: number[] = [...initialJoined];
  for (const ob of obligations) {
    for (const allyId of ob.obligatedAllies) {
      if (joined.includes(allyId)) continue;
      if (deps.isAtWar(allyId, ob.mustDeclareWarOn)) {
        joined.push(allyId);
        continue;
      }
      // R-WEB-WAR-RULES-MULTIWAR-Q1 (R1/R2): sojusznik nie może dołączyć -> traktowany jak brak wejścia, bez odmowy.
      if (deps.blockedByWarRules(allyId, ob.mustDeclareWarOn)) continue;
      // R-WEB-DIPLO-WAR-LIMIT-1-ERA-1-NATURAL-Q1: limit wojen typu T przekroczony -> brak wejścia.
      if (deps.warLimitRefuses(allyId, ob.mustDeclareWarOn)) continue;

      if (!deps.honors(allyId, ob.mustDeclareWarOn, ob)) {
        deps.onRefused(allyId, ob.mustDeclareWarOn, ob);
        continue;
      }

      if (deps.isPlayer(allyId)) {
        deps.onPlayerPending(allyId, ob);
        continue;
      }

      deps.onJoin(allyId, ob.mustDeclareWarOn, ob);
      joined.push(allyId);
    }
  }
  return joined;
}
