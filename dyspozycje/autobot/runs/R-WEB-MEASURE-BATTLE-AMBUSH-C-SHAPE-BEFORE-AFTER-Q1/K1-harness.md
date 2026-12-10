# K1 — harness pomiaru zasadzki (przed/po)

Kopie kodu poza repo (git archive, bez zmian w gra/):
- BAZA: 1a571aee1 (origin/main) → /home/user/vb-amb-base/gra (src zweryfikowane diffem = identyczne)
- KANDYDAT: ed46bfefe → /home/user/vb-amb-cand/gra (src zweryfikowane diffem = identyczne; tools/ różni się tylko o sondę pomiarową)

Sonda: pomiary/ambush-measure-entry.ts (kopiowana do gra/tools/ przez pomiary/ambush-measure-run.cjs, Vite createServer, Playwright + /usr/bin/google-chrome, headless, jedna strona naraz).

Parametry zapytania: seed=1..8, atk/def wg scenariusza, teren=Rownina, max=300000 ms, poziom maksymalny harnessu: AUTO, speedIdx 9, trudność AI ×1,05 symetrycznie (attackerDifficultyCombatMult / defenderDifficultyCombatMult = 1.05).

Scenariusze:
- A: piechota vs piechota (Wojownik tyrreński:14 vs Wojownik tyrreński:14)
- B: konnica+łucznicy zastawiający (Konnica:7, Łucznik:7) vs piechota (Wojownik tyrreński:14)

Tryby:
- amb=def: deploy:true, ambush:{surprisedSide:'def'} (obrońca zaskoczony, atakujący = zastawiający), _endDeployPhase().
- amb=none: BEZ fazy rozstawienia (brak deploy). Uwaga: to NIE jest kontrola tej samej mechaniki, tylko bitwa zwykła; porównanie amb=def vs amb=none pokazuje różnicę mechanizmu, nie samą strefę C.

Zapisy: pomiary/base-ambush.json (32 wpisy), pomiary/cand-ambush.json (32 wpisy), pomiary/ambush-summary.json (agregat z agg-ambush.cjs). Każde zapytanie: rounds, alive, finished, start[] (side,q,r), wallMs, pageErrors.

Kontrola jakości: 64/64 bitwy zakończone (finished=true), 0 błędów strony, 0 błędów wykonania.

Zastrzeżenia harnessu (NIE ZMIERZONO):
- Pozycje start[] NIE są porównywane z ambushCShapeAllowed na każdej kratce; geometria C zweryfikowana tylko pośrednio (patrz WNIOSEK).
- Wall-time (wallMs) to czas ścienny Chromium, nie czas gry; zakres base 3,9–11,6 s, kandydat 3,0–9,2 s.
- Para baza/kandydat NIE jest izolowana do kształtu C: różnica gra/src to 11 plików (+511/−67), m.in. battleScene.ts +474 (integracja B5/B6). Wynik różnicy nie należy przypisywać samej strefie rozstawienia.
