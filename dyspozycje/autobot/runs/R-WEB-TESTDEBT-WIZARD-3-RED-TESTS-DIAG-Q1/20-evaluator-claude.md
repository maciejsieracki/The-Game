# R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY
TEMAT: R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1
GOAL: niezależnie ocenić kandydata 250464bdc (baza 3e81324e83d727dd4bacedaf045f3d95b5def0e5): diagnoza E/W/G trzech czerwonych testów kreatora, minimalna poprawka testów bez osłabienia mocy.
ZMIANY/COMMIT: ten raport (commit tylko tego pliku). Kandydat: 250464bdc.

## Allowlista
`git diff --name-only 3e81324e8..250464bdc` = 3 testy w gra/tools (administrators-wizard, newgame-adv-apply-btn, world-detail-wizard-live) + 10-operator-claude.md. gra/src i gra/data: 0 zmian. Helper `_chrome-path.cjs` niezmieniony. OK.

## Testy (odtworzone samodzielnie, detached 250464bdc, npm ci --ignore-scripts)
- administrators-wizard-test: 58 passed, 0 failed (baza wg Operatora 57/1).
- newgame-adv-apply-btn-test: 87 OK / 0 FAIL. Baza (plik z 3e81324e8 uruchomiony u mnie): 0 OK / 1 FAIL.
- world-detail-wizard-live-test: 14 OK / 0 FAIL. Baza: 0 OK / 1 FAIL.
- tsc --noEmit: 1 błąd `src/ui/eventViewport.ts(38,24) TS2488` (plik niezmieniony kandydatem, więc błąd identyczny na bazie z konstrukcji; referencja §6 mówi 0 — rozjazd środowiska/wersji lib, NIE ZMIERZONO osobno na bazie).
- Bramki: logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0. Wszystkie zgodne z referencją.
- Mutacje własne (ADMINWIZ_SRC_DIR na kopii src): M1 usunięcie `administrators_enabled` z SETT_MAIN_GRID_KEYS, M2 wywołanie `renderSettingRows(layout, [])`, M3 zamiana klucza na inny — każda: 57 passed, 1 failed (asercja „opcja w GŁÓWNEJ siatce” czerwienieje). Moc testu zachowana. Dla dwóch testów live zmiana dotyczy wyłącznie launchera; ich asercje nie zmienione.
- Pozostałe testy newgame-* (7 plików): nieuruchamiane; kandydat nie zmienia src ani helperów, więc bez wpływu z konstrukcji.

## Zarzuty
1. (nota, niski wpływ) 10-operator-claude.md, sekcja (E): wyjaśnienie, że testy przechodzą „bo w /opt/pw-browsers jest rewizja 1243”, jest nieprecyzyjne. Poprawka działa przez fallback `_chrome-path.cjs` → w tym środowisku CHROME_PATH/`/usr/bin/google-chrome`, nie przez 1243. Na maszynie bez żadnego z kandydatów (CHROME_PATH, CHROMIUM_PATH, /usr/bin/google-chrome, /usr/bin/chromium) i bez PLAYWRIGHT_CHROMIUM_EXECUTABLE oba testy nadal padną z rewizją 1228 — poprawka jest warunkowa środowiskowo. Dowód: `ls /usr/bin/google-chrome` istnieje, CHROME_PATH=/usr/bin/google-chrome.
2. (nota, kosmetyka) gra/tools/newgame-adv-apply-btn-test.cjs l. 82–83: komentarz „Bez zahardkodowanych ścieżek: domyślny Chromium Playwrighta, a gdy go brak — ścieżka z env” jest teraz nieaktualny (kolejność: env → _chrome-path → domyślny); nowy komentarz l. 85 go koryguje, ale stary został.
3. (nota) Raport Operatora: 5 bramek referencyjnych oznaczył „NIE ZMIERZONO”; tu zmierzone (zielone, patrz wyżej). tsc ma 1 błąd identyczny w bazie z konstrukcji.

Brak zarzutów blokujących; nie znaleziono osłabionych asercji ani zmian logiki gry. Werdykt G: brak kandydata błędu gry (zgodnie z Operatorem: W, E, E — potwierdzone).

## UWAGI-DLA-ORKIESTRATORA
- newgame-adv-apply-btn-test nadpisuje śledzone PNG w runs/R-WEB-NEWGAME-ADV-APPLY-BTN-Q1/evidence/ (6 plików) przy każdym uruchomieniu; przywróciłem `git checkout`.
- Wspólny fallback launchera dla pozostałych ~44 testów live to osobny temat.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (Haiku) → Final Control
DEPLOY/PUSH: NIE WYKONANO
