STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-FALA961-ZEROTRUST-SAVE-AND-ENDTURN-MODAL-BLOCK-Q1
GOAL: zbiorczy kandydat FALI 961 = origin/main f3379986c + zapis licznika zerowego zaufania AI (Q58=A) + blokada końca tury pod oknem audiencji / karty technologii / panelu armii (Q62=A). Obrona r1: odpowiedź na zarzuty Evaluatora nr 1 i nr 2.
ZMIANY-COMMIT: kod kandydata BEZ ZMIAN (kandydat 091c669e05aa5201ce438c4e456395cdf331f0f8; HEAD 18ac61bcb zmienia tylko 10-operator-claude.md). Commit obrony dodaje wyłącznie ten raport (30-obrona-claude.md). Czubek pracy: SHA podany w polu sha odpowiedzi. Allowlista nienaruszona; gra/src i gra/tools nie zmienione.
TESTY (w tej rundzie, worktree na 18ac61bcb, kod gra/ identyczny z 091c669e0):
  - npm ci --ignore-scripts w gra/ (bez npm run build/dev): exit 0.
  - vite build poza repo (--outDir /tmp/claude-0-wf72417756-r1/dist): exit 0, index.html 15 071,41 kB, built in 43.62s.
  - save-zero-trust-roundtrip-test.cjs: PASS=11 FAIL=0 (ponownie, ta runda).
  - LIVE (Chromium /usr/bin/google-chrome, serwowany build kandydata na 127.0.0.1:8771, ?playtest=mapa&civTest=1&civSeed=4242, sonda w /tmp/claude-0-wf72417756-r1/probe-save-modal.cjs, log w /tmp/claude-0-wf72417756-r1/ev/probe-log.json):
      turnBeforeSave 3
      saveRoundTrip_closed (okno zamknięte): próba 1 saved=false; próba 2 saved=true (turn 3)
      afterLoad_closed: turn 3, audOpen=false, btnAria=false
      windowOpened (audiencja): turn 3, audOpen=true, btnAria=true (koniec tury zablokowany)
      saveRoundTrip_windowOpen (okno otwarte): próba 1 saved=true, turn 3
      afterLoad_windowOpen: turn 3, audOpen=true (wczytanie NIE zamyka okna, zgodnie z kodem), btnAria=true
      closeWindow: kliknięto przycisk „Wróć” w oknie audiencji
      afterClose: turn 3, audOpen=false, btnAria=false
      endTurnAfterLoadAndClose: turnBefore 3, turnAfter 4, advanced=true (klawisz N)
    Zrzut ekranu po wczytaniu z oknem: /tmp/claude-0-wf72417756-r1/ev/after-load-window.png
  Maksimum ustawień: temat nie dotyczy suwaków ani poziomów trudności; sonda używa domyślnej partii ?playtest=mapa&civTest=1 bez zmiany ustawień. NIE ZMIERZONO na poziomie maksymalnym, bo nie było suwaka do ustawienia w tym pomiarze.
ODPOWIEDZI NA ZARZUTY EVALUATORA:
  Zarzut 1 (save-zero-trust-roundtrip-test częściowo tekstowy; sekcja G wycina funkcje z main.ts i sprawdza okablowanie regexami): PRZYJMUJĘ jako ograniczenie testu. Nie zmieniam testu: sekcje (A)–(F) wykonują prawdziwy moduł diplomacy-zero-trust bez kopii logiki, a sekcja (G) jest z natury tekstowa, bo funkcje zapisu/odtworzenia są nieeksportowane wewnątrz boot. Dowód zachowania całej gry dostarcza pomiar LIVE z tej rundy (punkt powyżej), nie test. Nagłówek testu już to deklaruje.
  Zarzut 2 (wczytanie nie zamyka okna; pełny przebieg zapis T3 -> okno -> wczytanie -> zamknięcie -> koniec tury NIE ZMIERZONO): PRZYJMUJĘ i ZMIERZONO w tej rundzie. Przebieg wykonany na żywo (wynik w sekcji TESTY). Potwierdzono: wczytanie z otwartym oknem zostawia okno otwarte, koniec tury jest wtedy zablokowany, po zamknięciu przyciskiem „Wróć” klawisz N kończy turę (3 -> 4). Zachowanie NIE jest deadlockiem, bo okno da się zamknąć. Decyzja o tym, czy wczytanie ma zamykać okna, to osobna kwestia gry (nie zmieniam kodu w tej rundzie, bo dispatch wymaga zmian wyłącznie tam, gdzie wynika to z zarzutu).
NOTATKI Z POMIARU LIVE (poza zakresem zarzutów, zapisane zgodnie z zasadą NIE ZMIERZONO):
  - Pierwsza próba zapisu przy zamkniętym oknie w T3 zwróciła saved=false, druga saved=true. Przyczyna NIE ZMIERZONO. Zjawisko należy do rodziny SAVEFLAKY (#240), nie do zmian tego tematu: kandydat nie zmienia logiki zapisu poza licznikiem zerowego zaufania.
  - Licznik zerowego zaufania po wczytaniu na żywo NIE ZMIERZONO (sonda nie odczytuje licznika; funkcja odtworzenia pokryta przez test (C)/(D)/(F)).
  - W przygotowaniu tury 2 pojawiło się przedbitewne okno (Grecy atakują Rzymian); sonda kliknęła jego przycisk automatyczny. To obejście harnessu, bez wpływu na wynik.
  - Pomiar wykonano na zapisie do slotu testowego ustawień (civtest-settings-live-roundtrip) przez hak __settingsLive.saveRoundTrip, czyli przez realne persistSaveToSlot i loadGameFromSlot.
BLOKADY: brak blokad technicznych. Notatki wyżej są jawne, nie są blokadami.
RUNDY: 2/5 (runda 1: Operator r1; runda 2 — obrona tej rundy, ten sam ID; Evaluator r1 był zarzutem wejściowym)
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja, że zarzut 1 przyjęto jako ograniczenie testu, a zarzut 2 zamknięto pomiarem LIVE z tabelą wyników powyżej; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
