# ALLYDIAG: nakladka POMIAROWA na KOPII zrodel (poza repo). Dopisuje liczniki do window.__allyDiag.
# Uzycie: python3 allydiag-patch.py <abs-sciezka>/gra/src/main.ts
# Nie zmienia zachowania gry: tylko odczyt stanu i zliczanie zwracanych przez funkcje powodow.
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, label):
    global s
    n = s.count(old)
    assert n == 1, f'{label}: wystapien={n} (oczekiwano 1)'
    s = s.replace(old, new)
    print('ok', label)

# 1) Petla wspolnej wojny AI<->AI: powody odrzucen per etap (wartosci zwracane przez funkcje, bez zmiany logiki).
rep(
"""            const ctx = sharedWarCtxFor(a, b, x);
            if (canProposeSharedWar(ctx) !== 'ok') break;
            if (evaluateSharedWarAcceptance(ctx) !== 'ok') continue;
            if (interCivWarBlockedForAi(b, x)) continue;
            if (!declareSharedWarOnX(b, x)) continue;
""",
"""            const ctx = sharedWarCtxFor(a, b, x);
            const __dA = (window as any).__allyDiag;
            const __cp = canProposeSharedWar(ctx);
            if (__dA) __dA.rec('sw_canPropose', __cp);
            if (__cp !== 'ok') break;
            const __ea = evaluateSharedWarAcceptance(ctx);
            if (__dA) __dA.rec('sw_accept', __ea);
            if (__ea !== 'ok') continue;
            const __ib = interCivWarBlockedForAi(b, x);
            if (__dA) __dA.rec('sw_interCivBlocked', __ib ? 'tak' : 'nie');
            if (__ib) continue;
            const __dc = declareSharedWarOnX(b, x);
            if (__dA) __dA.rec('sw_declare', __dc ? 'ok' : 'nie');
            if (!__dc) continue;
""",
'sw-loop-reasons')

rep(
"""          if (done || x === a || getDiploRelation(a, x).status !== 'wojna') continue;
""",
"""          if (done || x === a || getDiploRelation(a, x).status !== 'wojna') continue;
          (window as any).__allyDiag?.rec('sw_AX_para_w_wojnie', 'tak');
""",
'sw-AX-pair')

# 2) Oferty wspolnej wojny AI->gracz (kanal ALLY1C).
rep(
"""          setSharedWarOfferLastTurn(a, turn);
""",
"""          (window as any).__allyDiag?.rec('offer_do_gracza', 'wystawiona');
          setSharedWarOfferLastTurn(a, turn);
""",
'offer-to-player')

# 3) Wejscie sojusznika do wojny (auto-wejscie / obowiazek) - liczba wywolan per typ sojuszu.
rep(
"""      attackerId: number,
      sojuszPelny = false,
    ): void {
""",
"""      attackerId: number,
      sojuszPelny = false,
    ): void {
      (window as any).__allyDiag?.rec('joinAllyToWar', sojuszPelny ? 'sojusz_pelny' : 'inny');
""",
'join-ally')

# 4) Instalacja hooka + migawka stanu (odczyt) przed funkcja runAiAiSharedWarProposals.
HOOK = """    (window as any).__allyDiag = {
      counts: {} as Record<string, number>,
      rec(k: string, v: unknown): void { const key = k + '=' + String(v); this.counts[key] = (this.counts[key] ?? 0) + 1; },
      snapshot: () => allyDiagSnapshot(),
    };
    /** ALLYDIAG: odczyt rozkladu Zaufania/Relacji par AI<->AI, naiwnego warunku wspolnej wojny i ulgi wspolnego wroga. Tylko odczyt. */
    function allyDiagSnapshot(): unknown {
      const owners = allAiOwnerIdsOnMap().filter(o => !isBarbarian(o) && !isHuman(o) && !isCityStateOwner(o) && !eliminatedOwners.has(o)).sort((x, y) => x - y);
      const keyOf = (a: number, b: number): string => (a < b ? `${a}_${b}` : `${b}_${a}`);
      const relOf = (a: number, b: number): Relation => diplomacyRelations.get(keyOf(a, b)) ?? defaultNeutralRelation();
      const isWar = (a: number, b: number): boolean => relOf(a, b).status === 'wojna';
      const zs: number[] = [];
      const rs: number[] = [];
      const pz: number[][] = [];
      let oboje = 0;
      let ulgaPary = 0;
      let ulgaSuma = 0;
      for (let i = 0; i < owners.length; i++) {
        for (let j = i + 1; j < owners.length; j++) {
          const a = owners[i]!;
          const b = owners[j]!;
          const rel = relOf(a, b);
          const z = rel.zaufanie;
          const r = relationScore(rel);
          zs.push(z);
          rs.push(r);
          pz.push([a, b, Number(z.toFixed(2)), Number(r.toFixed(2))]);
          if (z >= 90 && r >= 130) oboje++;
          const ul = sharedEnemyReliefForPair(a, b, turn);
          if (ul.zaufanie > 0 || ul.relacja > 0) { ulgaPary++; ulgaSuma += ul.zaufanie; }
        }
      }
      const stat = (arr: number[], thr: number) => {
        const s2 = [...arr].sort((x, y) => x - y);
        const n = s2.length;
        return { n, maks: n ? s2[n - 1] : null, mediana: n ? s2[Math.floor((n - 1) / 2)] : null, ge: arr.filter(v => v >= thr).length };
      };
      let naiwneTrojki = 0;
      const naiwnePary = new Set<string>();
      for (const a of owners) {
        for (const x of owners) {
          if (a === x || !isWar(a, x)) continue;
          for (const b of owners) {
            if (b === a || b === x) continue;
            if (!isWar(a, b) && !isWar(b, x)) { naiwneTrojki++; naiwnePary.add(`${a}-${x}`); }
          }
        }
      }
      let wojnyPary = 0;
      for (let i = 0; i < owners.length; i++) for (let j = i + 1; j < owners.length; j++) if (isWar(owners[i]!, owners[j]!)) wojnyPary++;
      const al = aiAiAllianceMeasureState();
      return {
        tura: turn,
        pary: zs.length,
        zaufanie: stat(zs, 90),
        relacja: stat(rs, 130),
        oboje90i130: oboje,
        ulgaPary,
        ulgaSumaZaufania: ulgaSuma,
        wojnyAiAiPary: wojnyPary,
        naiwneTrojki,
        naiwnePary: naiwnePary.size,
        sojuszeAiAi: al.sojuszeAiAi,
        probyToru: al.proby,
        odmowyToru: al.odmowy,
        powodyOdmowToru: al.powodyOdmow,
        /* [a, b, zaufanie, relacja] per para AI<->AI (tylko odczyt) */
        parZR: pz,
        /* probki ostatniego kroku toru: [proponent, cel, gotowosc, zaufanie, relacja, respekt, wspolnaGranica, wspolnyWrog] */
        probkiTura: al.probyOstatniaTura.tura,
        probki: al.probyOstatniaTura.probki.map(p => [p.proponent, p.cel, Number(p.gotowosc.toFixed(3)), Number(p.zaufanie.toFixed(2)), Number(p.relacja.toFixed(2)), p.respekt, p.wspolnaGranica ? 1 : 0, p.wspolnyWrog ? 1 : 0]),
        liczniki: (window as any).__allyDiag ? (window as any).__allyDiag.counts : {},
      };
    }
"""
rep(
"""    function runAiAiSharedWarProposals(): void {
""",
HOOK + """    function runAiAiSharedWarProposals(): void {
      (window as any).__allyDiag?.rec('sw_turn', isWarRulesMultiwarEnabled() ? 'flaga_on' : 'flaga_off');
""",
'install-hook-and-snapshot')

open(p, 'w', encoding='utf-8').write(s)
print('ALLYDIAG patch OK', p)
