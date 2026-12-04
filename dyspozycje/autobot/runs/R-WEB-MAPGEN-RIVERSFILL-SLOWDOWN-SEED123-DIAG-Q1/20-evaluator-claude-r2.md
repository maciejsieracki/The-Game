# Raport Evaluatora (Claude, SONNET) — R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: usunac patologie riversFill (enforceMaxDryLowlandPatches) bez utraty determinizmu; ziemia@123 <= 3x mediany bazy.
ZMIANY-COMMIT: oceniany kandydat 81a3ce537 (baza 8642e105b). Allowlista: `git diff --name-only 8642e105b..81a3ce537` = gra/src/map/gen-helpers.ts, gra/tools/map-gen-dry-patch-perf-test.cjs, runs/<ID>/** — ZGODNA. Zmiany w gen-helpers.ts: buildOceanReachableRiverHexKeys (punktowe czlonkostwo zamiast collectRiverHexKeys), pamiec porazek lat (tryDryPatchWithFailMemo) w fillDryLowlandPatches i enforceMaxDryLowlandPatches. Brak zmian progow istniejacych testow, brak innych plikow gry. riversfill-fix-on-cand.patch = faktyczny diff (porownane linie +/-); riversfill-fix-on-base.patch nakłada sie czysto na dc4149b70 (`patch -p1 --dry-run` OK).
TESTY (wlasne odtworzenie, node v22, gra/ po `npm ci --ignore-scripts`):
- tsc --noEmit: exit 0
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0; seed-world-sort-test mismatches 0.
- map-gen-dry-patch-perf-test.cjs: ziemia@123 riversFill 28 332 ms (limit 39 351), ziemia@9 20 109 ms, determinizm hash 37049469 = 37049469 -> WYNIK OK.
- MUTACJA WLASNA (czerwony): wylaczenie pamieci porazek (`if (false && prev)` w tryDryPatchWithFailMemo, zachowane punktowe czlonkostwo): test FAIL — ziemia@123 171 053 ms > 39 351 ms (ziemia@9 31 972 PASS, determinizm PASS); wniosek: test wykrywa regresje, a sama zmiana (1) nie wystarcza (171 s vs 270 s r1). Kod przywrocony (git checkout), nic nie zacommitowane z mutacji.
- Narzedzie sekcji (kopia z galezi dispatchow, niezacommitowana): kontrakt fails=0 (+ 2 testy mutacyjne PASS); determinizm medium hash A=B=39d409bc PASS; determinizm:high A=B=bc6b875c PASS; siec-doplywy:medium:ziemia (seedy 42,123,777,7,2026) 0 sierot, 0 naruszen junction; rzeki-sciezki:medium:ziemia 180 sciezek, 0 zlych; siec-doplywy:high:ziemia 0/0; pangea fails=4 (bboxFill 4/5: 42,123,777,2026) — przedistniejace, zgodne z raportem Operatora.
- Kontrola dodatkowa: maxDryLowlandPatchSize na calych mapach ziemia seedy 1-8,10-14, HEAD vs 8642e105b: rowne lub w granicach +-17 hex (np. s3 292/291, s5 261/266, s7 191/174, reszta identyczna) — brak systematycznego pogorszenia; metryka liczona po wszystkich heksach (nie po masach), wiec tylko orientacyjna.
- Skanu 21 ziaren Operatora NIE powtarzalem w calosci (tabele evidence/r2/tabela-*.txt przejrzane: max(cand)/mediana(baza) 2,18 ziemia / 2,32 kontynenty; wartosci spojne z moimi pomiarami ziemia@123 i @9).
BLOKADY: brak.
RUNDY: 2/5 (Evaluator, bez werdyktu koncowego).

ZARZUTY (ponumerowane; zadne nie blokuje):
1. Test czasowy (gra/tools/map-gen-dry-patch-perf-test.cjs): limit 39 351 ms to stala z pomiaru na innej maszynie/obciazeniu; zmierzone 28,3 s i 20,1 s = zapas tylko ~1,4x; pod obciazeniem rownoleglym (moja mutacja ziemia@9 31,9 s) moze byc flaky. Czerwona kontrola "przed poprawka" nie jest w ttescie (tylko udokumentowana pomiarem 270 s w raporcie); potwierdzilem ja wlasna mutacja (171 s). Sugestia: odnotowac w naglowku testu zapas i zrodlo stalej.
2. Pamiec porazek: po MAX_DRY_PATCH_FORCE_FAILS=2 laty nie probuje sie juz NIGDY w danej generacji, nawet gdy siec rzek sie zmieni; kolejne proby roznia sie losowym tie-breakiem, wiec latwo rozwiazywalna lata moze zostac porzucona po 2 pechowych probach. Dispatch wymagal "lata, ktora DA SIE zlikwidowac, dalej jest likwidowana" — brak testu pozytywnego tego przypadku; dowod posredni tylko: kryterium rzek/sierot na skanie bez pogorszenia i maxDry bez systematycznej zmiany.
3. Niespojnosc raportu Operatora: R2.3 pisze "vs baza max |Delta| 10,9% hexy / 10,4% sciezki, mediana -0,1...-0,2%", a jego wlasna tabela (evidence/r2/tabela-ziemia.txt) podaje dla ziemi mediane -2,0%/-2,9% i max |Delta| 16,5%/16,9%. Kryterium dispatchu (+-10% mediana vs kandydat r1) jest spelnione (0,00%), ale opis vs baza jest nieprecyzyjny.
4. Zasada testowania na maksimum: Operator mierzyl czas fazy i skan tylko dla rzek medium (zgodnie z dispatchem); rzeki high zmierzylem sam tylko sekcjami poprawnosci i determinizmu (PASS), czasu riversFill na high dla ziaren 123/9 NIE ZMIERZONO ani przeze mnie, ani przez Operatora. Za maksymalny poziom rzek uznaje 'high' (istnieje wariant :high narzedzia sekcji).
5. Poprawka zmienia sieci rzek i drobne nakladki wzgledem r1 w 17/21 ziaren ziemi (terrHash rozny; zrzuty: ksztalt ladu niezmieniony ponad szum). Spodziewane (zmiana strumienia rand), do uwzglednienia w decyzji Q59; nie jest naruszeniem.
6. Skan 20x2 ziaren (kryterium binarne) nie zostal przeze mnie odtworzony w calosci (czas: ~5 min na ziarno przy rownoleglych procesach); zaufanie do danych Operatora oparte na wyrywkowej zgodnosci (ziemia@123, @9) i wewnetrznej spojnosci tabel.

UWAGI-DLA-ORKIESTRATORA: poprawka dotyka tych samych funkcji co RIVQ55C/RIVQ56A (gen-helpers.ts) — scalic przed nimi lub z jawnym przegladem. Nie tworzono sesji ani zadan.
NASTEPNY KROK: Obrona Operatora (zarzuty 1-4, 6), potem Final Control.
DEPLOY-PUSH: NIE WYKONANO
