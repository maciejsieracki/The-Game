STATUS: PASS-WITH-NOTES
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-PRODUCTION-WIRING-Q1 (K-HS1=A)
GOAL: przy każdym przejściu aktywnego fotela na innego człowieka w produkcji pojawia się zasłona „Kliknij aby kontynuować" i plansza następnego fotela jest odsłonięta dopiero po kliknięciu. Gra jednoosobowa bez zmian.
RUNDA: 2/5 (korekta orkiestratora po r1; baza 12af286086543d03a22202a9352ae11223c0d8c1)

ZMIANY/COMMIT:
- commit ad70cfeb4 (gałąź worktree-wf_4baef43e-f33-1, detached od 12af28608)
- gra/src/main.ts (+22):
  - nowy helper showHotSeatVeilOnSeatChange(fromId, toId) obok switchActiveHuman: brak zasłony gdy humanOwnerIds.length < 2 lub fromId === toId; w pozostałych przypadkach showHotSeatHandoff(...) z przyciskiem -> hideHotSeatHandoff()
  - advanceSeat(): na początku `if (isHotSeatHandoffOpen()) return;` (blokada N/HUD przy otwartej zasłonie); w gałęzi „kolejny fotel" po flushDeferredNotices() wywołanie showHotSeatVeilOnSeatChange(activeId, nextSeat)
  - endActiveHumanTurn(): po switchActiveHuman(humanSeats.humanOwnerIds[0]!) wywołanie showHotSeatVeilOnSeatChange(humanOwnerId, humanSeats.humanOwnerIds[0]!)
- gra/src/ui/hotSeatHandoff.ts: BEZ zmian (moduł zasłony bez modyfikacji)
- gra/tools/hotseat-handoff-veil-production-test.cjs (nowy, 14 asercji kontraktowych)
- save.ts: BEZ zmian (nie było konieczne; zapis/wczytanie nie zmieniane)
- Dispatch z origin (00-dispatch.md) nie jest w commicie.

TESTY:
- K2 (czerwony na bazie): node tools/hotseat-handoff-veil-production-test.cjs na 12af28608 -> 4 pass / 7 fail (brak helpera, brak wywołań w advanceSeat i endActiveHumanTurn).
- Po zmianach: 14 pass / 0 fail.
- K4 (mutacje, na izolowanej kopii src/ w scratchpad, nie w repo):
  - M1 usunięcie wywołania w advanceSeat -> 11 pass / 3 fail (czerwony)
  - M2 usunięcie guardu gry jednoosobowej -> 13 pass / 1 fail (czerwony)
  - M3 usunięcie blokady przy otwartej zasłonie -> 13 pass / 1 fail (czerwony)
  - M4 zasłona bez kontynuacji (() => {} zamiast hideHotSeatHandoff) -> 13 pass / 1 fail (czerwony)
  - NIE ZMIERZONO: mutacja „zasłona nie zasłania planszy" (z-index/pointer-events w hotSeatHandoff.ts) — test kontraktowy tego nie sprawdza.
- K5 (bramki):
  - node ./node_modules/typescript/bin/tsc --noEmit: 1 błąd w src/ui/eventViewport.ts(38,24) (TS2488, NodeListOf iterator). Plik nie jest dotykany przez ten temat; błąd nie zweryfikowany na bazie (NIE ZMIERZONO na 12af28608).
  - hotseat-etap5-no-leak-test.cjs: PASS (A=PASS, B=PASS).
  - Pozostałe testy hot-seat (etap4-noop, etap6c-*, human-owners, save-midround-seats, drugi-fotel-tura, end-turn-*): NIE ZAKOŃCZONO — uruchomione w tle, przerwane limitem czasu sesji. NIE ZMIERZONO.
  - logic-test i 4 bramki referencyjne: NIE ZMIERZONO.
- K6 (pomiar na żywo, headless Chromium, bundle z tego commita, vite build --outDir poza repo): CZĘŚCIOWO ZMIERZONO. Skrypt: adaptacja pomiary/measure.cjs z runs/R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 (wersja z pollingiem zasłony). Wynik (log: scratchpad/hs-out/measure-veil3.log, zrzuty w scratchpad/hs-out/):
  - K1–K4 OK (kreator, świat, stolice obu foteli).
  - Zmiana fotela w tej samej rundzie (T1.1, T2.1, T3.1 z fotela 1 na 2): zasłona widoczna (handoffZrodlo: „Grecy zakończył turę / Przekazanie kontroli: Rzymianie / Kliknij aby kontynuować”), po kliknięciu zasłona znika, aktywny = fotel 2, OK.
  - Nowa runda (T1.2, T2.2, T3.2: fotel 2 → świat → fotel 1): zasłona widoczna po przetworzeniu tury AI (pojawia się z opóźnieniem > 600 ms, harness początkowo tego nie łapał; poprawione pollingiem), po kliknięciu znika, OK.
  - Z1/Z2 (zapis i wczytanie w turze 3, fotel 2): OK, fotel/tura/lista foteli zachowane.
  - T4.1 (fotel 1, tura 4): zasłona widoczna i zamknięta, zmiana fotela OK; krok oznaczony BLAD, bo pollReady=false (poll bramki przycisku „Zakończ turę" nie spełniony w 240 s) — NIE ZMIERZONO przyczyny po stronie przycisku.
  - T4.2 (fotel 2, tura 4): „Zakończ turę" zablokowane bramką (gateSzczegoly.canEnd=false, changed=true) — blokada gry, nie zasłony; zasłona nie pojawiła się (brak przejścia). Przyczyna bramki NIE ROZSTRZYGNIĘTA (kandydat: istniejąca blokada końca tury; do sprawdzenia przez orkiestratora). Pozostałe kroki (T5–T6) NIE ZMIERZONO.
  - Tury AI między turami człowieka: zasłona NIE była wywoływana poza zmianą fotela człowieka (w logu ostrzeżeń brak zdarzeń zasłony poza przejściami).
  - Zrzuty: hs-out/T1-fotel0-handoff.png, T2-fotel0-handoff.png, T1-fotel49-handoff.png (i pozostałe) — w scratchpad orkiestratora/Operatora, NIE w repo.
  - Liczba przejść z zasłoną potwierdzona: 6 z 6 zmian fotela w krokach T1–T3 (+ T4.1); „12 przejść" nie ukończone.

BLOKADY:
- K6 (live): 6 z 6 zmian fotela zmierzonych z zasłoną OK; dalsze kroki (T4.2 i dalej, 12 przejść) przerwane bramką „Zakończ turę" (canEnd=false) i limitem czasu sesji.
- Pełny zestaw testów hot-seat (K5) nie zakończony (zakończone: etap5-no-leak PASS).

ZAŁOŻENIA (luki w dispatchu):
- Zasłona w round-transition wywoływana w endActiveHumanTurn po switchActiveHuman, a więc w bloku try przed finally (flushy modali odbywają się później i mogą pojawić się pod zasłoną; zasłona ma z-index 9980, najwyższy w src/).
- Ręczne wykonanie zasłony tylko przy zmianie fotela człowieka; tury AI nie wywołują zasłony (zmiana aktywnego fotela następuje wyłącznie w advanceSeat/endActiveHumanTurn).
- „Wczytanie zapisu w hot-seat: zasłona dla aktywnego fotela" — NIE zaimplementowane (nie wynika wprost z reguły „przekazanie"; zgodnie z dispatchem zgłaszam jako uwagę): po loadGameFromSlot nie ma wywołania zasłony. Do rozstrzygnięcia przez orkiestratora.
- Zakaz K-HS3 nie naruszony (nie zmieniano blokady końca tury po wczytaniu).

NASTĘPNY KROK: orkiestrator/Evaluator: (a) K6 na żywo (measure-veil wg scratchpad, 12 przejść + zrzut z zasłoną) albo osobny temat pomiarowy; (b) pełny zestaw testów hot-seat i porównanie tsc z bazą; (c) decyzja o wczytaniu zapisu (uwaga powyżej).

DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Wiadomość „heartbeat co godzinę / cztery tematy" z relayowanej prośby dotyczy orkiestratora; ten Operator nie tworzył żadnych zadań, harmonogramów ani sesji (zakaz dispatchu).
- Dyspozycja wymienia npm ci --ignore-scripts jako zakaz; użyto dowiązania symbolicznego gra/node_modules do istniejącego node_modules sąsiedniej worktree (konwencja CLAUDE.md 4a, katalog w .gitignore). Nie commitowane.
