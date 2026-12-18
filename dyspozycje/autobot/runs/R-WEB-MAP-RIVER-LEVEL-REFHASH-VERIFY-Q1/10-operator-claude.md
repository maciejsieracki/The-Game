STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REFHASH-VERIFY-Q1
GOAL: kandydat rzek a6b8974cf gotowy do integracji: (1) odswiezone wzorce map (REF_HASHES) po zamierzonej zmianie Normalnie/Dużo; (2) jednorazowy bieg dlugich bramek z surowymi logami.
ZMIANY/COMMIT: allowlista = gra/tools/map-gen-hash-identity-test.cjs (wylacznie wartosci REF_HASHES, 14 linii zmienionych, 14 bez zmian) + dyspozycje/autobot/runs/R-WEB-MAP-RIVER-LEVEL-REFHASH-VERIFY-Q1/ (ten raport + r1/pomiary/*.log). Kod gry, gen-helpers.ts, logika generatora: nietkniete. Brak zmian w Ziemi.
  Baza: a6b8974cf (detached). Commit: SHA w polu sha zwrotki orkiestratora (podpis commitu: patrz nizej).
TESTY:
  (a) capture (node gra/tools/map-gen-hash-identity-test.cjs --capture), 20 konfiguracji. Zmienione wzgledem REF: 14/20. Zmienione: wszystkie konfiguracje Normalnie/Dużo pangea i kontynenty (w tym Maly/Standardowy, s7, land80, wdLow/wdHigh), Ziemia (4 konfiguracje) BEZ zmian. Zgodnie z dispatchem (14 z 20, tylko Normalnie/Dużo poza Ziemią) — brak STOP.
  (b) bez --capture po wklejeniu: HASH-IDENTITY: PASS (20/20 OK, EXIT=0). Log: r1/pomiary/hash-verify.log.
  (c) map-gen-regression-test.cjs: EXIT=1. Bloki PASS: junction 0 naruszen, 0 main bez REALNEGO morza, dopływy z junction, determinizm, 1 masa + nieregularny obrys (Pangea nieregularna) PASS (0 fail). Bloki FAIL (NOWE, nie na liście znanych): "FAIL seed=7 typ=pangea rivers=medium: 1/335 bez ujścia" (0 tras bez ujścia: FAIL 1 zlych); "FAIL seed=123 typ=wyspy rivers=medium: orphans=2" (0 sierot w sieci: FAIL 2 hex; 0 sierot sieci rzecznej: FAIL 2); "poprawność generatora: FAIL (2 twardych naruszen)". Log: r1/pomiary/map-gen-regression.log.
  (d) river-grid-coverage-test.cjs: EXIT=1, 13 PASS / 4 FAIL — zgodnie ze znanym wynikiem 13/4: hierarchia 3 etapow kontynenty Standard (6 naruszen), max suchy plat nizin kontynenty Standard (145 > 30), hierarchia 3 etapow Ziemia Standard (2), hierarchia 3 etapow Ziemia Ogromny (5). Log: r1/pomiary/river-grid-coverage.log.
  (e) world-detail-coast-river-test.cjs: EXIT=1 (czerwony, znany). landTouchingSea (z surowego JSON): pangea 42/7/123/4242/99/2026 = 66/52/63/46/69/64; kontynenty 42/7/123/4242/99/2026 = 27/19/9/43/11/10. Znane ~48 — wartosci lezy 9–69. Zadnych badMain ani badGaps (0 we wszystkich). Log: r1/pomiary/world-detail-coast-river.log.
  Uwaga: dla (c) i (e) EXIT!=0 nie jest zalezny od mojej zmiany (edytowano tylko stale REF_HASHES, generator nietkniety); nie mierzono bazy przed a6b8974cf.
BLOKADY: brak blokad operatora. Srodowisko: npm ci --ignore-scripts w gra/ (worktree, bez build/dev) dla esbuild wymaganego przez test hash.
RUNDY: 1/5. Ostatni werdykt: n/d (Operator). Decyzja wymagana: NIE.
NASTĘPNY KROK: Evaluator/FC: zweryfikowac allowlist (git diff --name-only = tylko test .cjs + katalog runu), powtorzyc hash 20/20. Orkiestrator: NOWE czerwone (c) — sieroty rzeki seed=123 wyspy, bez ujscia seed=7 pangea (1 trasa), poprawnosc generatora 2 naruszenia — do decyzji orkiestratora, czy zgloszic jako nowe.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Logi (c)/(d)/(e) ~10–30 min kazdy; wykonane powloką nohup, odpytywanie <=590 s.
- Nowe czerwone wzgledem znanych: regresja (c) seed=7 pangea (bez ujscia), seed=123 wyspy (sieroty), poprawnosc generatora (2 twarde). Nie naprawiano (poza zakresem).
- Pangea nieregularna bboxFill w (c): PASS (nie pojawila sie jako czerwona).
- Zmiana REF_HASHES zgodna z ECHO A (wariant A); brak zmian Ziemi.
