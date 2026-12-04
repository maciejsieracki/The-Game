STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1
GOAL: ustalić na żywo (Chromium), czy skrótem klawiaturowym można zakończyć turę przy otwartej karcie technologii, audiencji dyplomatycznej lub panelu łączenia armii, oraz które wejścia są zasłonięte w DOM.
BAZA/KANDYDAT: b5c152d45ee13c435d98f8f69d9b922b947ba069 (origin/main), worktree detached, gra/src nietknięte.

ZMIANY/COMMIT: tylko pliki nowe:
- dyspozycje/autobot/runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1/10-operator-claude.md (ten raport)
- dyspozycje/autobot/runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1/evidence/ (zrzuty i logi dwóch przebiegów)
- gra/tools/endturn-modal-live-probe.cjs (narzędzie pomiarowe, Playwright, zero zmian w gra/src i gra/data)
SHA: patrz pole sha w odpowiedzi strukturalnej (commit tylko tych plików, git add po ścieżkach).

## 1. Tabela wejść kończących turę (kod, bez zmian)

| Wejście | Gdzie w kodzie | Gate | Wywołuje canPlayerInitiateEndTurn()? | Modale w gate? |
|---|---|---|---|---|
| Przycisk „Zakończ turę” (`button.end-turn[data-end]`) | src/ui/bottomBarHud.ts:264 -> onEndTurn/endTurn w src/main.ts (29735, 30696, 31175, 33118, 33376, 35244) | advanceSeat() | TAK (przez advanceSeat, main.ts:50299 -> gate ~:50317) | NIE |
| Klawisz N | src/main.ts:50520-50530 (window keydown) -> advanceSeat() bezpośrednio | advanceSeat() | TAK | NIE |
| Hak testowy `__aiTradeWiringTestDebug.endTurn` / `__eraTestDebug.endTurn` | src/main.ts ~33xxx i 30696 -> triggerPlayerEndTurn() / advanceSeat() | j.w. | TAK | NIE |
| endActiveHumanTurn() (koniec rundy po ostatnim fotelu) | src/main.ts:50062-50065 | canPlayerInitiateEndTurn() jako pierwszy strażnik | TAK | NIE |
| Spacja | src/main.ts:50426 | NIE kończy tury (cykl jednostek) | - | - |

Gate canPlayerInitiateEndTurn() (src/main.ts:43962-44040) sprawdza: playtestWalkaActive, isAwaitingFirstPlayerCity, isPreBattleOpen/hasPendingAutoPreBattle, galleryOn, gameOver, endTurnInProgress, aiTurnAwaitingBattle/aiCmdResume, hasBlockingAiTradeOfferForPlayer, nnsGateForPlayer, pendingForcedPeace. NIE sprawdza: isDiplomacyAudienceOpen(), isArmyMergePanelOpen(), isTechDiscoveryNoticeOpen().
Funkcja hintEndTurnBlocked() (main.ts ~:44041-44060) ma gałęzie dla trzech modali, ale wywoływana jest tylko gdy gate już zwrócił false, więc nie blokuje niczego sama (tylko podpowiada „Zamknij okno ..., potem zakończ turę”).
Uwaga: isOtherEndTurnModalOpen() (main.ts:36114-36116) zawiera te trzy modale, ale z tego, co przejrzałem, służy do haków preBattle; nie prześledziłem wszystkich jego użyć i nie traktuję tego jako dowodu gate.

## 2. Pomiar na żywo (Chromium 153 /usr/bin/google-chrome, Playwright 1.63, bundle vite zbudowany poza repo z b5c152d45, ?playtest=mapa&civTest=1&civSeed=4242, wiedza: welcome zamknięty, pierwsze miasto założone hakiem foundFirstCity, victory wyciszone hakiem suppressVictoryForTest)

Odczyt tury: __aiTradeWiringTestDebug.info().turn. Dwa odczyty po 3 s i 5 s (warunek z dispatchu).

| Scenariusz | Tura przed | Klawisz N: tura po (odczyt 1 / 2) | Przycisk (klik myszą) | Audiencja otwarta po końcu tury | Log konsoli |
|---|---|---|---|---|---|
| KONTROLA: brak modala | 1 | 2 / 2 | klik trafia w BUTTON (nie zasłonięty), tura 1->2 (run 1) | nie dotyczy | „triggerPlayerEndTurn: START tura 1”, „DONE tura 2” |
| AUDIENCJA (.civ-diplo-aud) run 1 | 1 | 2 / 2 | klik zasłonięty: elementFromPoint = DIV (nakładka audiencji), tura pozostała 1 | TAK (nadal widoczna w turze 2) | START tura 1 / DONE tura 2 |
| AUDIENCJA run 2 (po zmianie kolejności) | 1 | 2 / 2 | zasłonięty (DIV) | TAK | j.w. |

Wniosek dla audiencji: klik myszą jest zablokowany przez DOM, ale skrót N kończy turę przy otwartej audiencji (dwukrotnie). Gra nie blokuje tego wejścia.

Kontrola N bez modala: scenariusz „control” w run N-first: tura 1 -> 2 przy N, bez modala (potwierdza, że N w tej fazie działa normalnie).

Ograniczenia / NIE ZMIERZONO:
- KARTA TECHNOLOGII (#civ-tech-discovery-notice-host): NIE ZMIERZONO na żywo. Próby: __eraTestDebug.prepareNonEraCompletion() + endTurn (tech „Obróbka drewna”, po turze era=2, zbadane 23) — karta nie pojawiła się w DOM (ani po 6 s, ani po 20 s polling; brak elementów [class*=tdn]). Powód niejasny: powiadomienie idzie przez emitOrDeferNotice (main.ts:14076) do kolejki odroczonej; nie prześledziłem jej opróżniania. Próba naturalnej gry (25 tur, natural.cjs) nie zaobserwowała żadnego modala i została przerwana po ~25 min bez wyniku.
- PANEL ŁĄCZENIA ARMII (#civ-amp-title): NIE ZMIERZONO na żywo. Brak haka do otwarcia panelu; panel otwiera się przy ruchu jednostki na hex z własnymi jednostkami (main.ts ~16273/16636). Nie zrealizowane w tym przebiegu.
- Harness z gra/tools/live-harness-endturn.cjs nie był uruchamiany w całości (wymaga pełnej partii; w tym przebiegu wystarczyło sterowanie krokowe).

## 3. Werdykt per modal

- AUDIENCJA DYPLOMATYCZNA: NIE BLOKUJE dla skrótu N (tura minęła mimo otwartego modala, dwa odczyty 2/2, dwa przebiegi). DOM blokuje tylko klik przycisku. Gra: BŁĄD-GRY (kandydat, wymaga decyzji o zakresie poprawki, patrz §4).
  Scenariusz gracza: gracz otwiera audiencję, naciska N (np. odruchowo lub w pośpiechu) -> tura kończy się pod otwartą audiencją; okno pozostaje widoczne w nowej turze. Nie zmierzono skutków dla ofert/negocjacji (stół negocjacji widoczny, „Brak naszych ofert”, „Stan: WOJNA” w tym przebiegu).
- KARTA TECHNOLOGII: NIE ZMIERZONE na żywo. W kodzie: ten sam gate bez sprawdzenia modala (przewidywanie: N kończy turę). Werdykt przewidywany BŁĄD-GRY (kod), niepotwierdzony na żywo.
- PANEL ŁĄCZENIA ARMII: NIE ZMIERZONE na żywo. W kodzie: ten sam gate bez sprawdzenia modala (przewidywanie: N kończy turę). Werdykt przewidywany BŁĄD-GRY (kod), niepotwierdzony na żywo.
- Kontrola (bez modala, N): tura minęła (działa poprawnie).

## 4. Minimalna poprawka (propozycja, NIE wdrożona)

W canPlayerInitiateEndTurn() (src/main.ts ~:43962), po sprawdzeniu isAwaitingFirstPlayerCity(), dodać:
  if (isDiplomacyAudienceOpen() || isArmyMergePanelOpen() || isTechDiscoveryNoticeOpen()) {
    if (!quiet) console.warn('[EndTurn] blocked: otwarte okno (audiencja/panel armii/karta technologii)');
    return false;
  }
Konsekwencje do rozstrzygnięcia przed wdrożeniem (nie sprawdzone): (a) testy, które kończą turę hakiem przy otwartym oknie, mogą zmienić wynik; (b) hintEndTurnBlocked już ma właściwe teksty; (c) ścieżka endActiveHumanTurn/era-hook dziedziczy zmianę; (d) decyzja, czy gra ma zamykać okno automatycznie, czy tylko blokować skrót — to jest decyzja o grze (do ustalenia przez orkiestratora / właściciela wg zasad ABC).

## 5. Testy i bramki

- Zero zmian w gra/src, gra/data, istniejących testach, WERSJE.md, gra-robocza/, rust-port/.
- Build: node ./node_modules/vite/bin/vite.js build --outDir /tmp/claude-0-endturn-q1/dist --emptyOutDir — OK (1 m 4 s, index.html 15,07 MB).
- Nie uruchamiano bramek testowych (pomiar live, nie zmiana kodu).
- Node --check gra/tools/endturn-modal-live-probe.cjs: OK.

## 6. Uwagi dla orkiestratora

- Wynik dla audiencji jest powtarzalny (2 przebiegi), ale nie obejmuje karty technologii ani panelu armii; ten temat nie jest zamknięty w pełni. Do dokończenia potrzebny hak otwierający kartę technologii i panel armii (lub ręczne sterowanie ruchem jednostki), co wymaga zgody na dodanie haka do testowego bundle (poza gra/src) albo osobnego tematu.
- Hak __truceTestDebug.suppressVictoryForTest() jest konieczny: bez niego victory screen (.vsc-overlay.win) pojawia się w turze 2 i blokuje wejścia.
- Wejście klawiaturowe: tylko N (KeyN). Nie znaleziono innych skrótów kończących turę w window keydown (main.ts:50426-50530).
- Procesowo: sleep w łańcuchach Bash zablokowany przez środowisko; długie przebiegi uruchamiane nohup i odpytywane Monitor. Serwer statyczny (python3 http.server 8765) i profile Chromium po pracy zatrzymane.

NASTĘPNY KROK: orkiestrator decyduje o poprawce §4 (pytanie ABC: czy modal ma blokować skrót, czy zamykać się automatycznie) oraz o dopomiarze karty technologii i panelu armii.
RUNDY: 1/5
BLOKADY: karta technologii i panel armii nie otwarte na żywo (brak ścieżki); brak zgody na hak testowy poza gra/src.
DEPLOY/PUSH: NIE WYKONANO
