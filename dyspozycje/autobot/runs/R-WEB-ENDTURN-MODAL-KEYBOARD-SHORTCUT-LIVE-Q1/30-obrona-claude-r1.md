STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1
GOAL: ustalić na żywo (Chromium), czy skrótem N, klikiem myszą lub funkcją końca tury przy otwartej karcie technologii, audiencji dyplomatycznej i panelu łączenia armii tura się kończy, i które wejścia są zasłonięte w DOM.
BAZA/KANDYDAT: b5c152d45ee13c435d98f8f69d9b922b947ba069 (origin/main); raport obrony na kandydacie 2501542d8c9785bb719a2a31228c67affc587513 (worktree detached, gra/src nietknięte).
ZMIANY/COMMIT: tylko pliki nowe (git add po ścieżkach):
- dyspozycje/autobot/runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1/30-obrona-claude.md (ten raport)
- dyspozycje/autobot/runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1/evidence/r2/ (12 logów JSON, 12 zrzutów PNG, stdout przebiegu)
- gra/tools/endturn-modal-live-probe2.cjs (sonda: 4 scenariusze x 3 wejścia)
- gra/tools/endturn-modal-live-army.vite.config.cjs (bundle pomiarowy poza repo; wstrzykuje tylko otwarcie panelu armii)
SHA: czubek pracy w polu sha odpowiedzi strukturalnej.
Zero zmian w gra/src, gra/data, istniejących testach, WERSJE.md.

## 0. Odpowiedź na zarzuty Evaluatora

1. Karta technologii NIE zmierzona na żywo — PRZYJMUJĘ, poprawiono. Karta otwarta hakiem __eraTestDebug.openTechDiscovery('Brązownictwo') (publiczna funkcja testowa, ta sama showTechDiscoveryNotice co w grze, main.ts ~30703). Zmierzono wszystkie 3 wejścia (sekcja 2). Zastrzeżenie: karta otwarta hakiem, nie naturalnym zdarzeniem tury (emitOrDeferNotice, main.ts ~18953); naturalna droga nie była mierzona.
2. Panel łączenia armii NIE zmierzony — PRZYJMUJĘ, poprawiono. Panel otwarty sondą w buildzie pomiarowym (endturn-modal-live-army.vite.config.cjs wstrzykuje __endturnModalProbe.openArmy() wołające publiczne showArmyMergePanel). Zastrzeżenie: otwarcie sztuczne, nie przez ruch jednostki na sojuszniczy heks.
3. Skutek kliku nie zmierzony (sonda bez mouse.click) — PRZYJMUJĘ, poprawiono. Sonda r2 wykonuje page.mouse.click w środek przycisku i czyta turę dwa razy (sekcja 2, wiersz „klik myszą”).
4. Brak próby hakiem przy otwartym modalu; brak układu wejście x modal — PRZYJMUJĘ, poprawiono. Macierz 3 wejścia x 4 scenariusze (kontrola + 3 modale), wszystkie z dwoma odczytami tury.
5. Dwa „[EndTurn] blocked: preBattleOpen” bez komentarza — ODRZUCAM jako skutek modala, z dowodem. Źródło: poprzednia sonda w turnOf() na każdym odczycie wołała h.canEnd() (endturn-modal-live-probe.cjs), a canEnd to canPlayerInitiateEndTurn() bez quiet (main.ts:33378), które loguje warn (main.ts:43986). Dowód: te same linie pojawiają się w kontrolnym przebiegu bez modala (evidence r1 control-log.json, pending:false). W 12 nowych logach r2 (evidence/r2/*.json) jest 0 linii „blocked”, bo nowa sonda nie odpytuje canEnd po zakończeniu tury.
6. Skutek dla gracza tylko częściowo — PRZYJMUJĘ w zakresie niezmierzonym. Zmierzono: okno pozostaje otwarte w turze 2 (audiencja, panel, karta technologii przy N i hooku). NIE ZMIERZONO: wpływ na oferty i negocjacje, czy karta odkrycia technologii gubi odkrycie, czy panel armii scala/przesuwa jednostki po zakończonej turze, zachowanie AI.
7. Drobne (numery linii przybliżone, brak SHA) — PRZYJMUJĘ. Numery linii poniżej sprawdzone grepem na kandydacie 2501542d8; SHA kandydata w nagłówku.

## 1. Tabela wejść kończących turę (kod, sprawdzone grepem na 2501542d8)

| Wejście | Gdzie w kodzie | Gate | Wywołuje canPlayerInitiateEndTurn()? | Modale w gate? |
|---|---|---|---|---|
| Przycisk „Zakończ turę” (button.end-turn[data-end]) | src/ui/bottomBarHud.ts:264 -> handler w main.ts -> advanceSeat() | advanceSeat() | TAK (advanceSeat ~main.ts:50336 i endActiveHumanTurn ~main.ts:50064) | NIE |
| Klawisz N | main.ts ~50520-50530 (window keydown) -> advanceSeat() | advanceSeat() | TAK | NIE |
| Hak __eraTestDebug.endTurn (=advanceSeat, main.ts ~30704) | advanceSeat() | j.w. | TAK | NIE |
| endActiveHumanTurn() | main.ts ~50064 (pierwszy strażnik) | canPlayerInitiateEndTurn() | TAK | NIE |
| Spacja | main.ts ~50426 | nie kończy tury (cykl jednostek) | - | - |

Gate canPlayerInitiateEndTurn(): main.ts 43962-44040 (sprawdza m.in. isPreBattleOpen/hasPendingAutoPreBattle w ~43984-43986). NIE sprawdza isDiplomacyAudienceOpen(), isArmyMergePanelOpen(), isTechDiscoveryNoticeOpen(). hintEndTurnBlocked() (main.ts ~44041-44060) ma gałęzie dla trzech modali, ale wywoływana jest tylko po zablokowaniu, więc nie blokuje.

## 2. Pomiar na żywo (Chromium, /usr/bin/google-chrome, bundle vite z b5c152d45 zbudowany poza repo, ?playtest=mapa&civTest=1&civSeed=4242, welcome zamknięty, pierwsze miasto hakiem, zwycięstwo wyciszone suppressVictoryForTest)

Tura odczytywana przez __aiTradeWiringTestDebug.info().turn dwa razy: po 3 s i po kolejnych 3 s od wejścia. Zrzuty i logi: evidence/r2/.

| Wejście \ scenariusz | Brak modala (kontrola) | Audiencja (.civ-diplo-aud) | Karta technologii (#civ-tech-discovery-notice-host) | Panel armii (#civ-amp-title) |
|---|---|---|---|---|
| Klawisz N | tura 1->2 (odczyt 2/2) | tura 1->2 (2/2); audiencja nadal widoczna | tura 1->2 (2/2); karta nadal widoczna | tura 1->2 (2/2); panel nadal widoczny |
| Klik myszą w „Zakończ turę” | tura 1->2 (2/2) | tura 1->1 (1/1); przycisk zasłonięty (elementFromPoint = DIV overlay); okno nadal otwarte | tura 1->1 (1/1); klik ZAMYKA kartę (nie kończy tury) | tura 1->1 (1/1); klik ZAMYKA panel (tło = onMerge) |
| Hak __eraTestDebug.endTurn (=advanceSeat) | tura 1->2 (2/2) | tura 1->2 (2/2); audiencja nadal widoczna | tura 1->2 (2/2); karta nadal widoczna | tura 1->2 (2/2); panel nadal widoczny |

Kontrola bez modala: klawisz N, klik i hak kończą turę (1->2), przycisk nie jest zasłonięty (BUTTON).

## 3. Werdykty per modal

- AUDIENCJA DYPLOMATYCZNA: skrót N i hak kończą turę przy otwartym oknie (NIE BLOKUJE). Klik myszą zablokowany przez DOM. Werdykt: BŁĄD-GRY (klawisz i funkcja końca tury omijają modal).
- KARTA TECHNOLOGII: skrót N i hak kończą turę przy otwartej karcie (NIE BLOKUJE). Klik myszą nie kończy tury, tylko zamyka kartę. Werdykt: BŁĄD-GRY na żywo (wcześniej przewidywany z kodu), z zastrzeżeniem o sposobie otwarcia karty.
- PANEL ŁĄCZENIA ARMII: skrót N i hak kończą turę przy otwartym panelu (NIE BLOKUJE). Klik myszą nie kończy tury, tylko zamyka panel. Werdykt: BŁĄD-GRY na żywo, z zastrzeżeniem o sztucznym otwarciu.

Wspólne: wejścia ruchu myszą są zasłonięte lub zamykają okno; wejścia klawiaturowe i hak nie są blokowane. Klawisz N jest jedynym skrótem kończącym turę (window keydown, main.ts ~50520).

Skutek dla gracza (zmierzony): gracz naciska N przy otwartym oknie, tura przechodzi do 2, a okno zostaje na ekranie (audiencja, panel armii, karta technologii). NIE ZMIERZONO: skutki dla ofert i negocjacji, czy odkrycie technologii się zachowuje, czy panel armii nie zmienia stanu jednostek po turze, co robi AI w tej sytuacji.

## 4. Minimalna poprawka (propozycja, NIE wdrożona, decyzja o grze do właściciela)

W canPlayerInitiateEndTurn(), po sprawdzeniu isAwaitingFirstPlayerCity(), dodać blokadę trzech modali (warn + return false). Konsekwencje nieoceniane: testy kończące turę hakiem przy otwartym oknie mogą zmienić wynik; trzeba rozstrzygnąć, czy gra ma blokować skrót, czy zamykać okno automatycznie (decyzja o grze, pytanie ABC).

## 5. Testy i bramki

- Build bundla pomiarowego poza repo: vite build (OK, index.html ~15 MB). Bundle z sondą armii: vite build --config gra/tools/endturn-modal-live-army.vite.config.cjs (OK).
- Przebieg: 12 uruchomień probe2 (4 scenariusze x 3 wejścia), wszystkie zakończone (stdout: evidence/r2/run-all-stdout.log). Brak pageerror.
- Testy jednostkowe/bramki repo nie uruchamiane (pomiar live, zero zmian gra/src).
- node --check: probe2 i config .cjs — OK (uruchomione przebiegi potwierdzają składnię).

## 6. Uwagi dla orkiestratora

- Dwie sondy: endturn-modal-live-probe.cjs (r1, zostaje bez zmian) i endturn-modal-live-probe2.cjs (r2). Poprzednia sonda odpytywała canEnd() w turnOf() (źródło logów „blocked”).
- Dodatkowe zastrzeżenie: otwarcie karty i panelu sztuczne (haki/bundle pomiarowy); natural flow (emitOrDeferNotice main.ts ~18953; flushDeferredMergePrompts) nie mierzony.
- Procesowo: serwery statyczne (python3 http.server 8765/8766) i procesy Chromium zatrzymane po pracy; /tmp/claude-0-endturn-q1-r2 usunięty po skopiowaniu evidence do runs/.

NASTĘPNY KROK: orkiestrator/właściciel: pytanie ABC o poprawkę §4 (blokować skrót czy zamykać okno) i ewentualnie temat naturalnego otwarcia karty technologii i ruchu jednostki do panelu armii.
RUNDY: 2/5
BLOKADY: brak; poza zakresem: wpływ na oferty/negocjacje i stan jednostek/technologii po turze (NIE ZMIERZONO).
DEPLOY/PUSH: NIE WYKONANO
