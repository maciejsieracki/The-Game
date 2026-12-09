STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI)
GOAL: kanały gracza dla wspólnej wojny — runda 2 = KROK 1 (oferta AI→gracz + akceptacja); obrona po FC FAIL r2 (7 zarzutów)
KANDYDAT: 92a815b5e (baza 8fde81563). Czubek obrony: patrz sha w StructuredOutput (commit obrony po 92a815b5e).
ZAKRES: ZAMKNIĘTY TYLKO KROK 1 (wg dodatku rundy 2: "ZAKRES RUNDY 2 = TYLKO WIRING KROKU 1"). Temat ALLYUI NIE JEST ZAMKNIĘTY: KROKI 2, 3 i 5 (w tym dowód UI i wiki) są otwarte i wymagają kolejnej rundy/tematu.

ODPOWIEDZI NA ZARZUTY (Evaluator 448479828):
1. KROK 2 (przycisk gracz→AI) — ODRZUCAM jako zarzut tej rundy: dodatek rundy 2 wyłącza KROK 2 z zakresu ("KROKI 2 ... i 3 → następna runda/temat"). Pozostaje OTWARTE dla tematu, nie jest ukrywane (wpisane w BLOKADY).
2. KROK 3 (wiersz „Wspólny wróg”, podpowiedź, reset) — ODRZUCAM jako zarzut tej rundy (jw.). Reset sharedEnemyWarSince był już w bazie (6 miejsc); cooldown oferty dołączony w tej rundzie (zarzut 7). Wiersz/podpowiedź OTWARTE.
3. KROK 4 wiring main.ts — PRZYJMUJĘ i NAPRAWIONE: nowy test gra/tools/diplo-shared-war-player-wiring-ast-test.cjs analizuje realny src/main.ts przez TypeScript compiler API (komentarze nie liczą się jako wywołania) — checki C1–C6 (wywołanie oferty w pętli AI; gałąź 'wspolna_wojna' w applyProposalOutcomeImpl; ponowna walidacja + bezKary w applySharedWarAcceptedByPlayer; pruning i zapis cooldownu; reset w 6 miejscach; zapis/wczytanie cooldownu). Wynik: 10/10 mutacji wiringu wykrytych (M1 wyłączone wywołanie oferty, M2 zmieniona gałąź, M3 brak skutku akceptacji, M4 brak ponownej walidacji, M5 brak bezKary, M6 brak pruningu, M7 brak zapisu cooldownu, M8 brak resetu w jednym miejscu, M9 brak zapisu w save, M10 brak wczytania). Wynik testu: PASS=13 FAIL=0. Uwaga uczciwości: to test strukturalny (AST), nie wykonanie w przeglądarce; zachowanie w grze NIE ZMIERZONE na żywo.
4. KROK 5 (dowód UI, zrzuty, wiki, wikiBundle) — PRZYJMUJĘ jako otwarte: zrzutów i regeneracji wiki NIE ZROBIONO (poza zakresem KROKU 1 w tej rundzie, ale nadal brak). Wiersz "Wspólna wojna" w tabeli negocjacji ma teraz etykietę (patrz 6), bez zrzutu.
5. Ponowna walidacja przy akceptacji i nieaktualna oferta po pokoju A↔X — PRZYJMUJĘ i NAPRAWIONE:
   - applySharedWarAcceptedByPlayer: przed wypowiedzeniem wojny sprawdza getDiploRelation(a, x) === 'wojna' oraz evaluateSharedWarAcceptance(sharedWarCtxFor(a, player, x)) === 'ok' (R1/R2); przy niezgodności komunikat i brak skutków (brak +90, brak zniesienia rdzenia, brak wypowiedzenia).
   - runAiSharedWarOffersToPlayer (na początku każdej tury AI): usuwa oferty 'wspolna_wojna', których warunki przestały obowiązywać (sharedWarOfferStillActual: A↔X nie w wojnie, gracz już w wojnie z X, brak możliwości wypowiedzenia, R1/R2) — pokój A↔X unieważnia ofertę.
6. Etykieta karty 'wspolna_wojna' — PRZYJMUJĘ i NAPRAWIONE: w switch etykiet negocjacji (main.ts, obok 'pokoj'/'rozejm') dodano case 'wspolna_wojna' → „Wspólna wojna przeciw <Nazwa> (sojusznik dołącza do walki)”. Brak zrzutu ekranu (KROK 5).
7. Cooldown sharedWarOfferLastTurn w save/reset — PRZYJMUJĘ i NAPRAWIONE: mapa przeniesiona do modułu diplomacy-shared-war-proposal.ts (exportSharedWarOfferLastTurn / importSharedWarOfferLastTurn / getSharedWarOfferLastTurn / setSharedWarOfferLastTurn / resetSharedWarOfferLastTurn); zapis w save jako opcjonalne pole sharedWarOfferLastTurn (save.ts: typ + parser; main.ts: eksport w obiekcie zapisu, import przy wczytaniu); reset w 6 miejscach nowej gry obok resetSharedEnemyWarSince. Stare zapisy bez pola ładują się jako pusty stan. Test wykonawczy (część C): round-trip eksport→import zachowuje cooldown; śmieci w zapisie są odrzucane; reset czyści wpis.

ZMIANY/COMMIT:
- gra/src/main.ts (import nowych funkcji; zapis/wczytanie pola; 6× resetSharedWarOfferLastTurn(); runAiSharedWarOffersToPlayer z pruningiem i getSharedWarOfferLastTurn/setSharedWarOfferLastTurn; sharedWarOfferStillActual; ponowna walidacja w applySharedWarAcceptedByPlayer; case 'wspolna_wojna' w etykietach)
- gra/src/game/diplomacy-shared-war-proposal.ts (mapa cooldownu + eksport/import/get/set/reset)
- gra/src/game/save.ts (opcjonalne pole sharedWarOfferLastTurn: typ i parser)
- gra/tools/diplo-shared-war-player-wiring-ast-test.cjs (NOWY: AST C1–C6, 10 mutacji, część wykonawcza modułu)
- dyspozycje/autobot/runs/R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1/30-obrona-claude.md (ten raport)
Allowlista: wszystkie pliki w allowliście tematu (main.ts, diplomacy-shared-war-proposal.ts, gra/tools/*-test.cjs, runs/). save.ts: poza wymienioną allowlistą wprost, zmiana wyłącznie typu i parsera jednego opcjonalnego pola zapisu (konieczna do zarzutu 7, bez tej zmiany cooldown nie przeżywa zapisu) — zgłaszam w BLOKADY do decyzji FC.

TESTY (gra/, po npm ci --ignore-scripts; NIE ZMIERZONO: npm run build/dev):
- npx tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24) (zero nowych błędów)
- node tools/diplo-shared-war-player-wiring-ast-test.cjs: mutacje wiringu 10/10 wykryte; PASS=13 FAIL=0; exit 0
- node tools/diplo-shared-war-offer-wiring-test.cjs: PASS=10 FAIL=0
- node tools/diplo-shared-war-player-channels-test.cjs: 106 pass / 0 fail
- node tools/diplo-shared-war-engine-r4-test.cjs: 43 pass / 0 fail
- node tools/alliance-war-wiring-ast-test.cjs: 23 passed / 0 failed
- node tools/diplomacy-shared-enemy-relief-test.cjs: ALL GREEN
- node tools/diplomacy-test.cjs: 149 passed / 0 failed
- NIE ZMIERZONO: testy live w Chromium (alliance-war-call-live-reload, diplomacy-trade-era-saveload-live), 5 bramek referencyjnych, tick-brake (brak pliku), wiki-rules-text-guard, zrzuty UI.

BLOKADY:
- KROK 2, KROK 3 (wiersz „Wspólny wróg”, podpowiedź), KROK 5 (zrzuty UI, wiki, wikiBundle.json) — NIE ZROBIONE (poza zakresem rundy 2).
- Zachowanie oferty/akceptacji w grze nie jest wykonane na żywo; test wiringu jest strukturalny (AST), nie behawioralny w przeglądarce.
- save.ts poza jawną allowlistą (patrz wyżej) — do decyzji FC.

RUNDY: 2/5 (obrona r2)
NASTĘPNY KROK: Final Control dla KROKU 1 (zakres rundy 2). Temat ALLYUI pozostaje otwarty: KROK 2 (przycisk gracz→AI), KROK 3 (wiersz i podpowiedź), KROK 5 (dowód UI + wiki) — kolejna runda do tego samego ID.
UWAGI-DLA-ORKIESTRATORA: brak nowych sesji/tematów utworzonych przez Operatora.
DEPLOY/PUSH: NIE WYKONANO
