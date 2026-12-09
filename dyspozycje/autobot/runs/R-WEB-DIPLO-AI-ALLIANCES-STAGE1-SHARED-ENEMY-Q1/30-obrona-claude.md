# Obrona Operatora — R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1, runda 2 (ALLY1A)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1 (zakres rundy: ALLY1A — wspólna wojna przeciw X)
GOAL: propozycja wspólnej wojny przeciw X (A w wojnie z X proponuje B; B przyjmuje prawie zawsze, Q117=A); po akceptacji B wypowiada wojnę X, para A↔B +90 Zaufania raz na epizod, wymóg Relacji na sojusz zniesiony na czas wspólnej wojny (Q118=A).
ZMIANY/COMMIT: baza 974ba8f56 (kandydat rundy 1). Zmiany w tej rundzie: gra/data/diplomacy.json (params.wspolnaWojnaZaufanie/R1MinTura/R2KamienMaxWojen), gra/src/game/diplomacy-shared-war-proposal.ts (parametry z JSON; klucz epizodu z turą startu; eksport/import epizodów do zapisu), gra/src/game/save.ts (pole opcjonalne sharedWarGranted + parser), gra/src/main.ts (zapis/wczytanie epizodów, reset przy nowej grze, import), gra/tools/diplo-shared-war-proposal-test.cjs (testy rozszerzone), ten raport. Commit: patrz SHA w polu sha wyniku.

## Odpowiedzi na zarzuty Evaluatora
1. PRZYJMUJĘ — moduł nie jest wpięty w silnik (brak komend gracz→AI, AI→gracz, AI→AI, deklaracji wojny B↔X po akceptacji, zdarzenia w karcie). NIE NAPRAWIONE w tej rundzie: wymaga wpięcia w pętlę komend main.ts (~l.45545–45595), okno dyplomacji i kanał deklaracji wojny. Zostaje BLOKADĄ.
2. PRZYJMUJĘ I NAPRAWIONE — parametry (Zaufanie 90, R1 tura 40, R2 limit 1) przeniesione do gra/data/diplomacy.json (params.wspolnaWojna*); moduł czyta je z JSON. Test W3 sprawdza wartości z JSON.
3. PRZYJMUJĘ — allianceCoreMetDuringSharedWar nadal nie jest wywoływana przez silnik (ta sama przyczyna co pkt 1). Funkcja i testy W4 działają w izolacji. Zostaje BLOKADĄ.
4. PRZYJMUJĘ — czynnik „Wspólna wojna” w diplomacy-factors.ts/panelu, komunikat i karta zdarzenia NIE wykonane (zależą od pkt 1). Zostaje BLOKADĄ.
5. PRZYJMUJĘ I CZĘŚCIOWO NAPRAWIONE —
   (a) zapis: epizody trafiają do save (pole sharedWarGranted, eksport/import w save.ts i main.ts; zły format lub brak pola = pusty stan, stare zapisy ładują się). Test W3b: round-trip.
   (b) wygasanie: klucz epizodu zawiera turę akceptacji (`lo-hi-xX-tT`). Nowa wspólna wojna z tym samym X po zakończeniu poprzedniej ma inną turę startu i dostaje nową premię (test W3 g6). Duplikat w tym samym epizodzie jest blokowany (test W3 g4).
   (c) ZAŁOŻENIE: warunek wstępny „B nie walczy z X” gwarantuje, że każda akceptacja to nowy epizod; to nie jest jeszcze wpięte w silnik (pkt 1).
6. PRZYJMUJĘ I CZĘŚCIOWO NAPRAWIONE — dodany test z realnym clampem (50+90 → 100; mutacja bez clampa daje 140) oraz test 5+90=95. Macierzy silnikowej (gracz/AI, NAP/pokój, bramki w partii) NIE dodano — wymaga pkt 1.
7. PRZYJMUJĘ — pomiar 60-turowy, opis w wiki/poradniku NIE wykonane w tej rundzie (zależy od pkt 1).
8. PRZYJMUJĘ — Operator zgłosił BLOCK w rundzie 1; kryteria dispatchu (5 bramek referencyjnych, determinizm, map-gen-hash, regresje) — poniżej stan faktyczny.

## Testy (surowy wynik)
- `node gra/tools/diplo-shared-war-proposal-test.cjs` → WSZYSTKO ZIELONE (W1–W4: 40+ asercji, w tym clamp realny, round-trip save, nowy epizod po zakończeniu wojny).
- `tsc --noEmit` (gra/) → tylko znany przedistniejący błąd src/ui/eventViewport.ts(38,24). Typy save (sharedWarGranted) bez błędów.
- Regresje diplomacy*/alliance*/save* (212 plików testów, równolegle, timeout 120 s): 161 zakończonych przed końcem sprawdzenia; niezielone:
  - testy LIVE (wymagają przeglądarki/harnessu, timeout 124): diplo-aggressor-marker-live, diplo-nap-trust-30-live, diplo-peace-auto-stale-offer-live, diplo-respect-military-live, diplo-treaty-pay-room-tail-live-verify-2, diplo-treaty-pay-window-live-verify-2, diplo-treaty-payment-live, diplo-truce-ai-table-live, diplo-truce-live, diplo-truce-saveload-live, diplo-war-peace-live, diplo-forced-peace-d2-live, diplo-forced-peace-pending-live-paths, alliance-war-call-live-reload, diplomacy-border-era-penalty-live — NIE ZMIERZONO w tej rundzie (brak przeglądarki w worktree; nie wpływają na ścieżkę zmienioną tutaj).
  - testy statyczne/jednostkowe: diplo-aggressor-unit-test, diplo-aggressor-marker-unit-test, diplo-aggressor-wiring-test — w pojedynczym uruchomieniu PASS (73/0, 21/0, 15/0); czerwone tylko w równoległym przebiegu (przypuszczalnie wspólny plik tymczasowy) — NIE ROZSTRZYGNIĘTE do końca.
  - diplomacy-lista-podglad-przed-wizyta-test: 52 pass / 1 fail (5b-3 getState audiencji) — NIE ZBADANO przeciw bazie 208e3dc38; zmiany tej rundy nie dotykają audiencji (zakres diff: save/main tylko pole zapisu, import, reset epizodów).
- Bramki referencyjne (5), determinizm ×2, map-gen-hash-identity, pomiar 60-turowy: NIE WYKONANO.

## Uwaga procesowa
Testy regresji zapisały pliki PNG i JSON pod dyspozycje/ (efekt uboczny testów live). Przywrócono śledzone pliki (git checkout) i usunięto nieśledzone artefakty testów przed commitem. Commit obejmuje wyłącznie pliki z allowlisty.

## BLOKADY
(1) Wpięcie w silnik (pkt 1, 3, 4, 7): komendy AI→AI i gracz→AI w main.ts, akcja w oknie dyplomacji, deklaracja wojny B↔X przez breakTreatiesOnWar/applyAllianceObligationsOnWar, premia +90 w pętli zdarzeń, wywołanie allianceCoreMetDuringSharedWar, czynnik w diplomacy-factors.ts, komunikat i karta.
(2) Macierz silnikowa, mutacje i zapis→wczytanie w partii (pkt 6).
(3) Pomiar 60-turowy (pkt 7) i opis w wiki/poradniku.
(4) Testy live i LIVE-regresje wymagają przeglądarki; wynik równoległy testów statycznych do rozstrzygnięcia.

## RUNDY
2/5 (ten sam ID). Ostatni werdykt Evaluatora: BLOCK (runda 1). Decyzja właściciela wymagana: NIE.

## NASTĘPNY KROK
Runda 3 (ten sam ID, Operator Haiku): wpięcie w pętlę komend main.ts (AI→AI i gracz→AI: propozycja wspólnej wojny, akceptacja, deklaracja B↔X, +90 przez grantSharedWarTrust z turą startu, ustawienie sharedWarActive dla allianceCoreMet), czynnik w diplomacy-factors.ts, testy macierzy w silniku. Jeśli Evaluator uzna wpięcie za zbyt duże dla jednej rundy — rozbić na ALLY1A-b (silnik AI↔AI) i ALLY1A-c (gracz i panel).

## ZAŁOŻENIA
(a) Relacja zniesiona do progu na czas wspólnej wojny (Q118=A) — implementacja w module jako allianceCoreMetDuringSharedWar; wpięcie w silnik nieobecne.
(b) Nowy epizod = nowa tura akceptacji (klucz z tura startu).
(c) Wspólna wojna wymaga, by B nie była w wojnie z X (warunek wstępny) — stąd każda akceptacja to nowy epizod.

DEPLOY/PUSH: NIE WYKONANO
