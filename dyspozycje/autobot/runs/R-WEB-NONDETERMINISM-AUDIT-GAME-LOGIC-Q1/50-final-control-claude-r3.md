# Final Control r3 — R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 (Sonnet 5.5, 2026-12-04)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: niezależny końcowy werdykt dla kandydata 2ab797f9eabd08c4ea1063efcfa81e2518a66f2f (baza 8affa02de402a2a16b5f3eee6930a20448b9a950).
ZMIANY/COMMIT: raport FC (ten plik). Kandydat: 8affa02de jest przodkiem 2ab797f9e (merge-base --is-ancestor: tak). Diff 8affa02de..2ab797f9e = wyłącznie 30-obrona-claude.md (+42/-29). Diff e2c45b6ab..2ab797f9e w gra/ = main.ts +7 (bramka isTechDiscoveryNoticeOpen przed zegarem 8 s) i endturn-battle-deadlock-exec-test.cjs +32 (scenariusze J/J2, mutacja F-M8) — w allowliście r2/r3. Brak nondet-*.cjs, brak live-harness w drzewie (ls gra/tools).

## Własne bramki (kandydat 2ab797f9e, npm ci --ignore-scripts)
- tsc --noEmit: exit 0
- endturn-battle-deadlock-exec-test: 45 pass / 7 fail (FAIL: B2, D2 advanceSeat, D3 advanceSeat, D2 triggerPlayerEndTurn, D3 triggerPlayerEndTurn, G5, F-M4); ok J, J2, F-M8. Liczba 45 potwierdzona (obrona r2 podawała 47 — nieaktualne).
- logic 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-power 6/0; ai-test 297/0.
- Nieuruchamiane przeze mnie (poleganie na raporcie obrony, NIE ZWERYFIKOWANE): unit-replace, save-block-ai-attack-window, 5 bramek referencyjnych poza powyższymi.

## Ocena zarzutów
1. (zegar 8 s, pomiar a) — NAPRAW: kryterium binarne r3 (a) niespełnione, zero przebiegów, brak werdyktu TAK/NIE. FAIL.
2. (tabela #18, c) — NAPRAW: brak 12 przebiegów z hashami. FAIL.
3. (d, ścieżka wyjątku flushDeferredPreBattleSafely) — NAPRAW: to analiza z kodu, nie wymagała harnessu; obrona sama pisze NIE ZBADANO. Kryterium (d) niespełnione.
4. (powtórzony błąd: brak próby uruchomienia istniejących harnessów) — NAPRAW: dispatch r3 jawnie nakazywał próbę; obrona przyznaje „nie podjęto próby”. Naruszenie polecenia, ten sam błąd co r2.
5. (raport niespójny/bramki NIE URUCHOMIONO) — ODDAL: raport obrony został poprawiony i opisuje 8affa02de; bramki potwierdziłem sam. Pozostaje brak wyjaśnienia 47 vs 45 (nieistotne).
6. (wariant zależny od szybkości maszyny) — ODDAL jako uwaga do decyzji orkiestratora, ale w połączeniu z 1 stanowi niewykonaną część zadania.

Kod: poprawka klasy A (bramka technologii przed zegarem 8 s) jest poprawna i przetestowana czerwony→zielony (J/J2, F-M8), bramki zielone — do zachowania. Ale r3 był rundą WYŁĄCZNIE pomiarową (kod bez zmian), a żaden z trzech celów pomiarowych (a, c, d) nie został wykonany; obrona przyjęła zarzuty 1–4 bez ich naprawy.

## Werdykt: FAIL
BLOKADY: (a), (c), (d) niewykonane; 7 przedistniejących FAIL exec-testu poza zakresem; ustalenie, czy zegar 8 s uruchamia się w zwykłej grze, NIE ZMIERZONO.
RUNDY: 3/5. r2 i r3 = dwie nieudane rundy Haiku tego samego tematu -> zgodnie z CLAUDE.md zasada 2 Sonnet na Operatorze dopuszczalny w r4 z pisemnym uzasadnieniem w dispatchu. Zalecenie r4: (1) wykonać (d) z kodu (czysta analiza, bez harnessu); (2) dołączyć seed-world-probe.cjs z git show origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:gra/tools/seed-world-probe.cjs i uruchomić dla #18 (12 przebiegów, max ustawienia); (3) pomiar zegara bez pełnych partii: licznik w kopii buildu + harness live (ai-army-live-measure/_live-ready) lub scenariusz skrócony ≥20 tur, podać liczby; jeśli niewykonalne po REALNEJ próbie — opisać próbę i błąd.
NASTĘPNY KROK: r4 Operator (Sonnet, uzasadnienie wyżej), baza = 2ab797f9eabd08c4ea1063efcfa81e2518a66f2f.
UWAGI-DLA-ORKIESTRATORA: harness LIVEHARN (#304) niegotowy; alternatywa — dostosować istniejące harnessy. Dysk wolny ~4,9 GB.
DEPLOY/PUSH: NIE WYKONANO
