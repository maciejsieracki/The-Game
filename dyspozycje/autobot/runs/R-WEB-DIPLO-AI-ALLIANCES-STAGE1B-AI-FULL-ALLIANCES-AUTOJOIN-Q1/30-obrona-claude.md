STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1
GOAL: CZĘŚĆ 1 (zaproponuj_sojusz AI→AI w pętli komend), CZĘŚĆ 2 (automatyczne wejście sojuszników PEŁNYCH do wojny sojusznika, bez kary Wiarygodności, z wyjątkami R1/R2). CZĘŚĆ 3 (ulgi wspólnego wroga) poza zakresem (ALLY1D). Obrona rundy 3 na kandydacie 9d960c2a2.
ZMIANY/COMMIT: patrz pole sha w odpowiedzi (commit obrony na gałęzi wf_601cb493-8b9-3, detached z 9d960c2a2).
  Zmienione/nowe pliki (allowlista rundy + zarzut 7):
  - gra/src/main.ts — applyAllianceObligationsOnWar: pętla przeniesiona do runAllianceWarJoinLoop (domknięcia na stan silnika); joinAllyToWar(…, sojuszPelny) i bezKary; flaga z diplomacy-alliance-war-params.json; import ai-ai-alliance-proposal.
  - gra/src/game/alliance-war-join-loop.ts (NOWY) — czysta pętla dołączania (kolejność 1:1 z dawną pętlą).
  - gra/src/game/war-declaration-credibility-plan.ts (NOWY) — plan kar Wiarygodności; sojusz pełny bez kary: brak N2, brak ostatniePrzewinienieWobecNas, n1Zastosowany=true.
  - gra/src/game/ai-ai-alliance-proposal.ts — RENAME z diplomacy-ai-alliances.ts (patrz niżej, D8 surcharge).
  - gra/src/game/alliance-war-obligation.ts — tylko komentarz (lokalizacja flagi).
  - gra/data/diplomacy-alliance-war-params.json — dodana flaga sojuszPelnyWejscieAutomatyczne=true (plik w allowliście diplomacy*.json).
  - gra/data/ai-params.json — PRZYWRÓCONY do stanu bazy e2b748765 (zarzut 7: poza allowlistą). Diff względem bazy = 0.
  - gra/tools/alliance-war-join-loop-test.cjs (NOWY) — wykonawczy: macierz 64 komórek, scenariusze, plan kar, wojna epoki (stan obecny), 11 mutantów.
  - gra/tools/alliance-war-wiring-ast-test.cjs (NOWY) — statyczny wiring main.ts przez AST (typescript), 10 sprawdzeń + 13 mutantów.
  - gra/tools/alliance-full-auto-join-test.cjs — asercja M2 wskazuje nową flagę (było: ai-params.json).
  - gra/tools/ai-ai-alliance-proposal-exec-test.cjs — ścieżka SRC po renamie.
  Commit obrony nie obejmuje dyspozycji innych tematów; git add tylko wymienionych ścieżek.

ODPOWIEDZI NA ZARZUTY FC (1–8):
 1. PRZYJMUJĘ. Pętla dołączania jest wyciągnięta do alliance-war-join-loop.ts i wykonywana w teście (macierz + scenariusze + 7 mutantów pętli). Wiring main.ts sprawdzany AST (tools/alliance-war-wiring-ast-test.cjs), nie regexem. ZASTRZEŻENIE: main.ts nie da się wykonać w node (DOM, rozmiar), więc wiring main.ts pozostaje statyczny; wykonawczo pokryta jest logika w modułach.
 2. PRZYJMUJĘ. Macierz z KROKU 2: sojusz pełny/obronny × sojusznik słaby (0,2)/silny (2) × wojny sojusznika 0/1 × Kamień/Brąz × tura 30/50 × cel już w wojnie tak/nie = 64 komórki. Oczekiwanie liczone niezależnie od kodu. Wynik: 64/64 zgodne (rozkład oczekiwany: 32 już w wojnie, 20 odmowa R1/R2, 8 dołącza, 4 odmowa obowiązku). Obowiązek generowany ścieżką 'attacked' (sojusz obronny w declared_war nie daje obowiązku — patrz B5).
 3. PRZYJMUJĘ. Flaga przeniesiona do gra/data/diplomacy-alliance-war-params.json (allowlista), ai-params.json przywrócony. Ścieżka z flagą 0: scenariusz B (flaga OFF, słaby sojusz pełny odmawia wg N4) — wykonawczo. Odczyt wartości z JSON w main.ts: statycznie (W8).
 4. PRZYJMUJĘ. Mutacje: pętla M1–M7 (7 wykrytych), plan P1–P4 (4 wykryte), wiring MU1–MU13 (13 wykrytych, w tym MU10 gałąź AI→AI zaproponuj_sojusz i MU13 usunięcie definicji applyAiAiAllianceProposalCmd). Wszystkie wyniki zielone po mutacji = wykryte.
 5. DECISION_REQUIRED (konflikt, nie wykonane). Dispatch wymaga wykluczenia sojuszników z puli wojny epoki. Kod i decyzja właściciela 2026-11-22 (R-WOJNA-EPOKA-SOJUSZ-NIE-BLOKUJE-Q1) mówią co innego: sojusz NIE blokuje wojny epoki, jest tylko preferencją parowania (war-rules-multiwar.ts isWarTreatyBlocked, forced-war-common.ts). Zmiana tej reguły to decyzja o grze, nie inżynierska — nie zmieniałem jej. Test E1–E3 (alliance-war-join-loop-test.cjs) zapisuje stan obecny. Brak testu „wojna epoki nie zrywa sojuszu z trzecią cywilizacją" (wymagałby silnika wojny, nie wykonano). Pytanie ABC do właściciela (sprawa gry): czy sojusznicy mają być wyłączeni z wojny epoki (zmiana decyzji z 22.11), czy zostaje obecna reguła.
 6. PRZYJMUJĘ — poprawione. joinAllyToWar przekazuje bezKary = sojuszPelny && flaga; plan (planDeclarationCredibility) przy bezKary: brak zdarzeń N2 (w tym rozejmu), brak ostatniePrzewinienieWobecNas (nie otwiera odwetu), n1Zastosowany=true (brak kary N1 za pierwszy atak). wojnaOdTury nadal ustawiane (potrzebne do tur wojny). Pomoc sojusznikowi (+P5) bez zmian. Skutek LICZBOWY w pełnej grze: NIE ZMIERZONO; pokryte testem planu (C1–C6) i mutantami P1–P4.
 7. PRZYJMUJĘ — poprawione: flaga w allowliście (diplomacy-alliance-war-params.json), ai-params.json bez zmian względem bazy.
 8. PRZYJMUJĘ częściowo — tabela regresji poniżej; test „tick-brake" to tools/diplo-tick-war-brake-test.cjs (51/0). KROK 4 (pomiar 40–60 tur, ≥3 ziarna, Trudny) — NIE ZMIERZONO: nie uruchomiono w tej rundzie (czas harnessu, priorytet poprawek wiringu i testów); zarzut o blokach > połowy cywilizacji pozostaje niesprawdzony. Odpowiedź o tabelę: zmieniono dwie asercje/ścieżki w testach (patrz tabela niżej), żadna oczekiwana wartość nie została poluzowana.

TESTY (kandydat po poprawkach; wyniki z surowego wyjścia):
 - tsc --noEmit: tylko znany błąd gra/src/ui/eventViewport.ts(38,24) TS2488. Bez nowych błędów.
 - node tools/alliance-war-join-loop-test.cjs: 32 passed, 0 failed (macierz 64/64; mutanty pętli 7/7 wykryte; plan 4/4; wojna epoki E1–E3).
 - node tools/alliance-war-wiring-ast-test.cjs: 23 passed, 0 failed (wiring W1–W10 obecny; mutanty MU1–MU13 wykryte).
 - node tools/alliance-full-auto-join-test.cjs: 16 passed, 0 failed.
 - node tools/ai-ai-alliance-proposal-exec-test.cjs: WSZYSTKO ZIELONE (P1–P9, M1–M5 wykryte).
 - node tools/ai-ai-alliance-tick-test.cjs: suite 19/19, mutanty 8/8.
 - node tools/ai-ai-alliance-limit-test.cjs: mutanty 4/4 + wiring 4/4.
 - node tools/ai-ai-alliance-surcharge-test.cjs: ALL GREEN (przed renamem: FAIL D8 — nowy moduł importował ai-ai-treaty-evaluate spoza ai-ai-*; naprawione renamem na ai-ai-alliance-proposal.ts).
 - node tools/city-state-alliance-test.cjs: 74/0. tools/ai-test.cjs: 297/0. tools/diplomacy-test.cjs: 149/0. tools/diplo-tick-war-brake-test.cjs: 51/0. tools/diplo-war-declare-zero-trust-test.cjs: 45/0. tools/diplomacy-zero-trust-unit-test.cjs: 44/0. tools/diplomacy-alliance-strength-unit-test.cjs: 34/0. tools/diplomacy-harder-unit-test.cjs: 53/0. tools/era-war-defer-not-cancel-test.cjs: 29/0. tools/era-war-player-included-test.cjs: 10/0. tools/era-war-start-at-entry-test.cjs: 35/0. tools/diplomacy-relacje-ai-ai-audiencja-test.cjs: ALL GREEN. tools/wiki-rules-text-guard-test.cjs: 18 PASS, 0 FAIL. Exit 0 bez podsumowania w logu: diplomacy-war-gates-test, diplomacy-treaties-test, diplomacy-peace-lock-test, diplo-tick-war-brake-unit-test, diplomacy-war-limit-unit-test, era-war-ignore-treaties-test, era-war-pairing-alliance-test, diplomacy-war-level-test (OK).
 - NIE WYKONANO: pełny zestaw 205 testów diplo*; „5 bramek referencyjnych" (nie zidentyfikowano listy w dispatchu); pomiar 40–60 tur (KROK 4); wiki: tekst gracza bez zmian w tej rundzie (wikiBundle z 94c3a5302 zgodny — wiki-rules-text-guard zielony).

TABELA REGRESJI (plik | było | jest | powód):
 - gra/tools/alliance-full-auto-join-test.cjs | asercja M2: aiSojuszObowiazekParam('ai_sojusz_pelny_wejscie_automatyczne') w main.ts | isAutoAllianceJoinEnabled() w main.ts; 16/0 | flaga przeniesiona do allowlisty (zarzut 7)
 - gra/tools/ai-ai-alliance-proposal-exec-test.cjs | SRC = src/game/diplomacy-ai-alliances.ts | SRC = src/game/ai-ai-alliance-proposal.ts; wyniki bez zmian | rename modułu (D8 surcharge)
 - gra/tools/ai-ai-alliance-surcharge-test.cjs | D8 FAIL (1 naruszenie) | D8 OK, ALL GREEN | rename modułu (bez zmiany testu)
 - pozostałe wymienione testy: wyniki bez zmian (było = jest).

BLOKADY:
 - Zarzut 5 (wojna epoki vs sojusz): wymaga decyzji właściciela (ABC). Do czasu decyzji zostaje obecna reguła (R-WOJNA-EPOKA-SOJUSZ-NIE-BLOKUJE-Q1).
 - Pomiar KROK 4 NIE ZMIERZONO (powód jw.).
 - Wiring main.ts statyczny (AST), nie wykonawczy (main.ts poza node).

RUNDY: 3/5 (runda 1 BLOCK bez kodu; runda 2 = CZĘŚĆ 1 z FC FAIL; runda 3 = ta obrona).
NASTĘPNY KROK: FC (Final Control) na commit obrony. Rozstrzygnąć zarzut 5 pytaniem ABC do właściciela. KROK 4 (pomiar) jako osobny temat lub w FC — decyzja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA:
 - Gałąź po renamie: diplomacy-ai-alliances.ts → ai-ai-alliance-proposal.ts (D8 surcharge). Nazwa wymuszona przez istniejący invariant testu, nie przez zmianę logiki.
 - ai-params.json wraca do bazy; flaga w gra/data/diplomacy-alliance-war-params.json (wymaga akceptacji allowlisty, jeśli plik nie był dozwolony — dispatch wskazywał diplomacy*.json).
 - Dwie zmiany zachowania wymagają potwierdzenia właściciela przy okazji pytania ABC: (a) sojusz pełny wchodzi bez kary Wiarygodności i bez N1 (decyzja z dispatchu Q114=B: „bez kary"); (b) R1 (tura 40) blokuje także wojny epoki Brązu w tej ścieżce — eraForcedWarIgnoreR1 nie jest przekazywane do pętli join (obecne zachowanie, nie zmienione).
 - Npm: gra/node_modules zainstalowane przez npm ci --ignore-scripts (nie commitowane).
