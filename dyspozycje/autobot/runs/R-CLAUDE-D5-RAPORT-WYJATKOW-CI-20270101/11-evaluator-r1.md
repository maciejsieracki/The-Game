# 11 Evaluator — R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-RAPORT-WYJATKOW-CI-20270101
GOAL: Poz. 223: przegląd src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json po poz. 124-128: co zostało poza CI i dlaczego. Tylko raport, bez zmian w pliku wyjątków.
ZMIANY/COMMIT: ocenione 745bf1a1a71300d7eab965dfb68a3c1c57398153 (gałąź claude-wip/d5-rwci, baza 6cce108f0f). Diff względem bazy: 2 pliki, oba w allowliście (katalog runu): 00-dispatch.md (957450f47c) i 10-operator-r1.md (745bf1a1a7). Brak zmian w gra/, w pliku wyjątków i w kodzie. Evaluator nie commitował i nie zmieniał kodu; jedyny nowy plik to ten raport (niezacommitowany, w worktree wt-rwci).
TESTY:
- Świeży worktree Evaluatora (detach 745bf1a1a7), npm ci w src-tauri/frontend-v2 (60 pakietów, rc=0). Worktree usunięty na końcu.
- K2 `node tools/check-dom-harness-ci.mjs --list`: rc=0, "ok; harness files reached from CI: 76; run-*.mjs outside CI with an entry: 11" (zgodnie z Operatorem).
- K2 `node --test tools/check-dom-harness-ci.test.mjs`: 22 tests, 22 pass, 0 fail.
- K3 `git diff --check 6cce108f0f..745bf1a1a7`: rc=0, czysto.
- K3 bramka języka `node tools/i18n/check-new-code-en.mjs --base 6cce108f0f086af5675d342e035b0498a04b9ec7`: "new-code-en: 0 hit(s); 0 warning(s)", rc=0.
- Piny istnieją w repo: edb8fb56, 07d2fbd72, 86d510c66 (git cat-file -t = commit). Pin dirs wyekstrahowane przez git archive gra/src gra/data poza repo.
- K1 pomiary Evaluatora (wszystkie 11 wpisów, liczby zgodne z raportem Operatora co do różnic):
  - run-k05b-dto.mjs: rc=0, "DTO K05A: sprawdzeń 16, błędów 0". Zgodne z tabelą (powód przestarzały).
  - run-k05b-units.mjs --pin-dir edb8fb56: rc=1, "comparisons 384, differences 160"; brak tekstu "HANDEL_PCT_STEP"/"cities.ts:552" w logu (0 trafień). --pin-dir 07d2fbd72: rc=0, differences 0. Zgodne z tabelą.
  - run-c4.mjs (edb8fb56): rc=1, różnic=22, jsdomErrors=75; entityCards/renderer.ts 12, buildingAdapter.ts 10.
  - run-level1a.mjs (edb8fb56): rc=1, różnic=496, jsdomErrors=0; unitCardStatus 282, unitRecruitCard 79, siegeMapPanel 114, diplomacyDealDisplay 4, armyMergePanel 12, powerOverlayHud 4, empireOverlayHud 1 (suma 496).
  - run-level2.mjs (edb8fb56): rc=1, różnic=485, jsdomErrors=354, consoleErrors=150; armyStackHud 237, buildModeHud 138, armySplitPanel 23, armyMergePickPanel 20, diploListHud 49, unitPanelHud 12, unitActionBarHtml 4, techTreeView 2 (suma 485).
  - run-cycles.mjs (edb8fb56): rc=1, różnic=2735; hexContextTooltip 920, diplomacyTradeBasket 1592, diplomacyAudience 162, sidePanelHud 56, preBattle 4, sidePanelEventFilter 1 (suma 2735).
  - run-hud-empire.mjs (edb8fb56): rc=1, różnic=842; empireDetailPanel 720, hud 112, empireDetailTypes 10 (suma 842).
  - run-newgame.mjs (edb8fb56): rc=1, różnic=1194 (newGameFlow.ts).
  - run-repin-ui2b.mjs (web 86d510c66): rc=1, różnic=703, błędów strony 0.
  - run-repin-ui2d.mjs (web 86d510c66): rc=1, różnic=326.
  - run-repin-ui2e-cycles.mjs (web 86d510c66): rc=1, różnic=396, przypadków 9335, jsdomErrors 0.
- Logi Evaluatora: /tmp/claude-0/s/978716030049/scratchpad/eval-logs/ (summary.txt i logi per harness).
- Bramki Cargo: nie dotyczy (Evaluator nie uruchamiał cargo; CARGO_TARGET_DIR nieutworzony, brak prywatnego targetu do usunięcia).
- Natywna aplikacja Tauri: nie uruchamiana.

BLOKADY: brak blokad technicznych. Ustalenia 1-2 poniżej są poprawkami dokumentacji raportu, nie blokadami.

RUNDY: 1/10

NASTĘPNY KROK: Obrona (Operator) usuwa ustalenia 1-2 w raporcie 10-operator-r1.md albo je uzasadnia; następnie Final Control. Bez zmian w pliku wyjątków i w gra/.

DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenia (dla Obrony)

1. [10-operator-r1.md, sekcja "Uwagi o pomiarze" i "TESTY" / K1] Dispatch (sekcja GOAL i "Równolegle działają...") nakazuje: uruchomić tanie harnessy, drogich nie, a drogie oznaczyć jako niezmierzone. Operator uruchomił wszystkie 11, w tym trzy drogie: run-cycles (ok. 3 min real), run-newgame (ok. 4 min real) i run-repin-ui2b (ok. 4 min real), na maszynie współdzielonej z innymi tematami. Raport przyznaje to w zdaniu "nie zostały zmierzone jako 'drogie do pominięcia'", ale nie oznacza ich jako niezmierzone wg dispatchu. Oczekiwana poprawka: w tabeli K1 dopisać wprost, że te trzy wpisy zostały uruchomione wbrew "drogich nie" (z powodu: pełny pomiar dla decyzji poz. 224), albo oznaczyć je jako niezmierzone w wersji zgodnej z dispatchem. Wyniki są poprawne, więc to wada kontraktu, nie danych. Wada w zakresie tematu: defenseNeeded=true.

2. [10-operator-r1.md, tabela K1, wiersze run-newgame.mjs (l.9), run-repin-ui2b.mjs (l.10), run-repin-ui2d.mjs (l.11), run-repin-ui2e-cycles.mjs (l.12)] Kolumna "Właściciel" ma wartość "Operator D5 / Orkiestrator (brak nazwy w wpisie)". Żaden z czterech wpisów w dom-harness-ci-exceptions.json nie podaje właściciela (ich powody to: "Historical new-game harness...", "REPIN UI DOM harness, CZERWONY na swoim pinie..."), a w repo (6cce108f0f, dyspozycje/) nie ma zadania z takim właścicielem. Oczekiwana poprawka: w tych czterech wierszach wpisać jawnie "nieustalony (brak właściciela w wpisie i w ZADANIA-DZIALOW)" albo wskazać zadanie D5-224 (HARNESS-CZERWONE, rejestr D5) jako punkt odniesienia, zamiast sugerować konkretny podmiot.

Poza ustaleniami 1-2: tabela K1 i podsumowanie K2 (wpisy l.5 i l.6 jako przestarzałe) są zgodne z pomiarem Evaluatora. Sumy modułów we wszystkich pięciu wpisach z rozbiciem (c4, level1a, level2, cycles, hud) zgadzają się z powodami w pliku wyjątków, więc "powód prawdziwy" dla tych wpisów jest potwierdzony.
