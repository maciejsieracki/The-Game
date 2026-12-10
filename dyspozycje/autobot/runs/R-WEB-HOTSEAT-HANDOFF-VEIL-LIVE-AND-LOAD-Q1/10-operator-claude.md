STATUS: BLOCK
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1
GOAL: zasłona przekazania fotela w całym cyklu hot-seat na żywo (12 przejść), zasłona po wczytaniu zapisu, wyjaśnienie blokady „Zakończ turę” w T4.2.
ZMIANY/COMMIT: brak zmian kodu gry. Baza 4fc11d24f (origin/main). Tylko ten raport.
TESTY:
- npm ci --ignore-scripts w gra/: OK (rc=0).
- vite build do /home/user/vb-hsveil2 (poza repo): OK (index.html 17,87 MB, build 1m09s).
- gra/tools/hotseat-drugi-fotel-tura-test.cjs (harness live): NIE ZALICZONY. Harness sam buduje bundle do katalogu w os.tmpdir() (czyli w /tmp, wbrew dyspozycji). Trzy próby padły na pollUntil(world-generated), ostatni stan {"ready":false,"overlayVisible":true,"awaitingFirstPlayerCity":true,"turn":1}; kolejne próby na "Target page ... has been closed". Przebieg ubity limitem czasu tła. Log: /tmp/claude-0/hsveil2-tura.log.
- Pomiary 12 przejść, zrzuty zasłony, instrumentacja endTurnBlockers (K2), test czerwony zasłony po wczytaniu (K3), bramki K4 (tsc, logic-test, tech-tree, research, unit-replace, combat, hotseat-*-test.cjs, save-roundtrip): NIE WYKONANO. Brak działającego przebiegu live, więc nic nie zmierzono.
- Uwaga środowiskowa: logi Chromium pokazują błędy dbus/zygote; stan przeglądarki nie został zdiagnozowany.
BLOKADY:
1. Harness nie dochodzi do stanu „świat wygenerowany” w tym środowisku (overlay kreatora widoczny, turn 1). Przyczyna nieustalona (czas generowania mapy vs limit pollUntil, kliknięcia kreatora czy przeglądarka).
2. Harness buduje bundle do os.tmpdir() (/tmp), co łamie zasadę „vite poza repo i poza /tmp” z dyspozycji.
3. Brak zmierzonego dowodu dla K1–K5; w gra/src nic nie zmieniono.
RUNDY: 1/5 (Operator). Brak werdyktu Evaluatora.
NASTĘPNY KROK: uruchomić live na zbudowanym bundlu /home/user/vb-hsveil2 własnym skryptem Playwright (zrzut stanu co kilka sekund), albo poprawić harness (ścieżka bundla, limit world-generated). Decyzja orkiestratora. Przed kolejną rundą sprawdzić, czy headless Chromium działa w tej sesji.
UWAGI-DLA-ORKIESTRATORA: własne katalogi (/home/user/vb-hsveil2, /tmp/civ-hotseat-drugi-fotel-tura-*) do posprzątania po raporcie. Nie dotykano cudzych katalogów.
DEPLOY/PUSH: NIE WYKONANO
