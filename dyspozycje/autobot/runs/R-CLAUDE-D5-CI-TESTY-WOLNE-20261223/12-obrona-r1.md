# 12-obrona-r1 — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223
GOAL: Poprawić raport Operatora (`10-operator-r1.md`) na cztery zarzuty Ewaluatora (`11-evaluator-r1.md`), z dowodami. Kod testów bez zmian.

ZMIANY/COMMIT:
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/10-operator-r1.md`: przepisane sekcje STATUS, ZMIANY/COMMIT, TESTY (PRZED/PO, K2, K4), BLOKADY, RUNDY, NASTĘPNY KROK.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/12-obrona-r1.md`: ten raport.
- Kod: bez zmian. `rust-port/engine/tests/p6_8i_pick.rs` jest identyczny z `dc0badfc4` (`cmp` OK). `git diff --numstat -- rust-port/engine/src` pusty po mutacjach.
- Commit Obrony: `git add` konkretnych dwóch plików, SHA w polu `commit`. Plik `11-evaluator-r1.md` pozostaje nieśledzony (artefakt Ewaluatora, poza commitem).
- Kody SHA wpisane w raporcie Operatora: `3189505d5` (kod testu) i `dc0badfc4` (dopisek K2).

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — sekcja K2 i BLOKADY w `10-operator-r1.md` przepisane na wynik K2' (bez zmiany kodu + dowód pomiarowy, liczby z `11-evaluator-r1.md` i z logów). „41–45 s” poprawione: dolna granica wall = max(najdłuższy pojedynczy test; suma CPU / rdzenie). Dla CPU Ewaluatora (140–143 s) wiążący jest najdłuższy test (37.9 s), dla CPU Operatora (164–178 s) CPU/4 = 41–45 s. Zakres poprawny: 38–45 s. Wniosek „2× nieosiągalne” zostaje: cel 33.6–35.8 s < 38 s.
   Dowód czasu silnika, wybrana opcja (a), bez nowego pomiaru per test: `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:1317` to początek `predkosc_bitwy_wektory_pinu_bajt_w_bajt`, a funkcja kończy się w linii 1422 (linia 1427 to `include_str!` następnej stałej, nie część testu). W tym zakresie są: `SiegeBattleSession::prepare_scene` (l. 1347), `frame_raf` (l. 1355–1367), `s.finish()` (l. 1381, 1390) oraz `while s.phase() != SessionPhase::Finished { check(&s.step(FRAME_MS).unwrap().actions); }` (l. 1385–1387). Liczba „`vectors()` = 0.012 s” z tej odpowiedzi jest wycofana w rundzie 2 (brak źródła w logach; zob. `10-operator-r1.md`, K2 (b)). Zapisano wprost, że czas harnessu (domknięcie `check`, `pin_session_data()`, parsowanie `SPEED_VECTORS`) nie był mierzony, a wniosek „czas = silnik” wynika z treści testu i sumy CPU.

2. PRZYJMUJĘ — sekcja K2 dla p6_8i_pick w `10-operator-r1.md` zawiera wszystkie przebiegi z wall i CPU, medianę i najgorszy przypadek:
   - PRZED (n = 6): 83.68, 89.41, 83.64, 83.44, 85.28, 80.88 s; mediana 83.66 s.
   - PO (n = 8, 4 rdzenie): 38.40, 37.53, 31.39 (kontrola), 48.84, 30.37, 42.57, 34.91, 24.01 (przebieg DUMP); mediana 36.22 s = 2.31×; najgorszy 48.84 s = 1.71×; 6 z 8 przebiegów ≥2×.
   - 2 rdzenie: 58.69 s (CPU 93.09 s), margines 1.3 s do 60 s. PRZED na 2 rdzeniach nie mierzono; PRZED jest jednowątkowy (CPU ≈ wall), więc 1.43× to szacunek.
   - Zaznaczono, że 2× nie jest stabilne przy obciążeniu (load 2–6).
   - Korekta do Ewaluatora: jego pięć przebiegów PO (48.85, 30.38, 42.58, 34.91, 24.01) względem mediany PRZED 83.5 daje 1.71, 2.75, 1.96, 2.39, 3.48, czyli ≥2× w 3 z 5, a nie w 4 z 5. Przebieg 42.58 s to 1.96×.

3. PRZYJMUJĘ — K4 w `10-operator-r1.md`: M1 (`auto_improvements.rs:113`) i M2 (`:119`) wskazują test `helper_constants_match_web` (`tests/p6_8i_pick.rs:454`), a zmieniony `pick_auto_improvements_matches_pinned_web_vectors` pozostaje zielony. Dodano mutacje logiki i stałej, które czerwienią zmieniony test:
   - M3 (logika): `src/domain/auto_improvements/fort_claim.rs:228`, `gain < FORT_CLAIM_MIN_NEW_HEXES` → `<=`. Test czerwony PRZED (test z `d2d838efc`, panic `tests/p6_8i_pick.rs:384:5`, 78.53 s, rc 101) i PO (test z `dc0badfc4`, panic `:425:5`, 47.46 s, rc 101). W obu przypadkach te same 3 niezgodne scenariusze: `fort-146`, `r4b-fort-gain-one`, `r4b-fort-gain-one-staged`. Wynik zgodny z pomiarem Ewaluatora (`eval-r1-mut2run-M3-base.txt`, `eval-r1-mut2run-M3-commit.txt`).
   - M4 (stała używana w ścieżce pick): `src/domain/auto_improvements.rs:155`, `FORT_CLAIM_MIN_NEW_HEXES: f64 = 1.0` → `2.0`. Zmieniony test czerwony PRZED (`:384:5`, 79.32 s, te same 3 scenariusze) i PO (`:425:5`, 31.34 s, te same 3 scenariusze). Dodatkowo `helper_constants_match_web` czerwony (`:439` PRZED, `:480` PO).
   - Logi Obrony: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r1-M3-PRZED.txt`, `obrona-r1-M3-PO.txt`, `obrona-r1-M4-PRZED.txt`, `obrona-r1-M4-PO.txt`.
   - Mutacje cofnięte kopią pliku (`obrona-r1-backup-*.rs`): `git diff --numstat -- rust-port/engine/src` pusty, plik testu identyczny z `dc0badfc4`.
   - Uwaga: M4 jest zmianą stałej, nie logiki. Logiczną jest M3. Zmieniony test wykrywa więc dwie mutacje (M3, M4) PRZED i PO, co spełnia K4 w ścisłym sensie (co najmniej 2 mutacje wykrywane przez zmieniony test).

4. PRZYJMUJĘ — w `10-operator-r1.md`, sekcja ZMIANY/COMMIT, wpisano `3189505d5` (kod testu) i `dc0badfc4` (dopisek K2). Commit tej rundy: SHA w polu `commit` wyniku Obrony (nie może być wpisany do pliku przed własnym commitem).

BLOKADY:
- Brak blokady technicznej.
- K2 p6_8i_pick: spełnione w medianie (2.31×), nie w każdym przebiegu (6 z 8 ≥2×; najgorszy 1.71×); 2 rdzenie 58.7 s. Czy mediana wystarcza, ocenia Final Control.
- K2 p6_k5loop_wiring_a_pin: bez zmiany kodu (K2'). 2× wymaga zmiany `src/**` albo podziału najdłuższego testu, co jest poza tym tematem (D6-22).
- Attribution: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (instrukcja sesji), a dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`.

RUNDY: 1/5 (werdykt Ewaluatora r1: PASS-WITH-NOTES; Obrona r1 poprawiła raport na wszystkie cztery zarzuty)

NASTĘPNY KROK: Final Control (runda 1, po Obronie r1). Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO
