# R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY (diagnoza; zmiany wyłącznie w testach)
TEMAT: R-WEB-TESTDEBT-WIZARD-3-RED-TESTS-DIAG-Q1
GOAL: dla trzech czerwonych testów kreatora ustalić E (artefakt środowiska), W (wada testu) albo G (kandydat błędu gry) i wykonać minimalną poprawkę testu, jeśli E/W.
BAZA: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 (origin/main, wykorzystana przy checkout --detach)
ZMIANY/COMMIT: patrz sekcja „Commit” na dole.

## Tabela (test | przed | po | werdykt | dowód)

| Test | Przed | Po | Werdykt | Dowód |
|---|---|---|---|---|
| gra/tools/administrators-wizard-test.cjs | 57 OK / 1 FAIL (`newGameFlow: opcja w GŁÓWNEJ siatce ustawień kreatora`) | 58 OK / 0 FAIL | **W** (wada testu) | Asercja szukała literalnego `renderSettingRows(layout, [` i bloku do `]);`. Commit 6721d9bac przeniósł listę do stałej `SETT_MAIN_GRID_KEYS` (newGameFlow.ts ~l. 924) i zmienił wywołanie na `renderSettingRows(layout, SETT_MAIN_GRID_KEYS)`. Indeks = -1, blok pusty, asercja czerwona mimo że klucz `administrators_enabled` jest w siatce (l. 931). |
| gra/tools/world-detail-wizard-live-test.cjs | 0 OK / 1 FAIL (`browserType.launch`: Executable doesn't exist at `/opt/pw-browsers/chromium_headless_shell-1228/...`) | 14 OK / 0 FAIL | **E** (artefakt środowiska) | Playwright w `gra/node_modules` oczekuje rewizji 1228 (`playwright-core/browsers.json`). W `/opt/pw-browsers` jest tylko rewizja 1243 (`chromium-1243`, `chromium_headless_shell-1243`). Test nie ma wady kodu. |
| gra/tools/newgame-adv-apply-btn-test.cjs | 0 OK / 1 FAIL (ta sama FATAL o rewizji 1228) | 87 OK / 0 FAIL | **E** (artefakt środowiska) | Jak wyżej. Ta sama poprawka launchera. |

Pozostałe testy kreatora (newgame-*, wizard*): NIE ZMIERZONO. Zmiany dotykają wyłącznie trzech plików testów, a helpery (`_chrome-path.cjs`) nie zostały zmienione, więc regresji w innych testach nie ma z konstrukcji. Nie uruchamiano ich baza vs kandydat.

## Ustalenia dla (E): jak inne testy live uruchamiają Chromium

- 44 pliki w `gra/tools` czytają `process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE` i przekazują go jako `executablePath` (ten sam wzorzec w obu testach E).
- `gra/tools/_chrome-path.cjs` (R-WEB-TEST-DEBT-Q12) wybiera binarkę w kolejności `CHROME_PATH` → `CHROMIUM_PATH` → `/usr/bin/google-chrome` → `/usr/bin/chromium`. Tego helpera używa część testów, a dwa badane nie.
- Obie różnice od wzorca to: brak env → `chromium.launch` bez `executablePath` → Playwright szuka rewizji 1228, której nie ma.
- Z `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` oba testy przechodzą (87/0 i 14/0). Options launchu (`--no-sandbox`, `--disable-dev-shm-usage`, headless) są identyczne z resztą testów, więc różnica to wyłącznie brak fallbacku, a nie inne opcje.
- Nie instalowano przeglądarki (zgodnie z dispatchem).

## Zmiany (commit) — allowlista zachowana

1. `gra/tools/administrators-wizard-test.cjs` — asercja (W): wyszukuje `const SETT_MAIN_GRID_KEYS` (blok do `];`) i sprawdza `renderSettingRows(layout, SETT_MAIN_GRID_KEYS)` w `newGameFlow.ts`. Moc testu zachowana.
2. `gra/tools/newgame-adv-apply-btn-test.cjs` — launcher (E): `PLAYWRIGHT_CHROMIUM_EXECUTABLE || resolveChromePath()` z `_chrome-path.cjs`; bez env Playwright default jak wcześniej.
3. `gra/tools/world-detail-wizard-live-test.cjs` — launcher (E): ta sama zmiana.

`gra/src` i `gra/data`: BEZ zmian.

## Dowody mocy testu (mutacja)

- Mutacja: z kopii `gra/src` usunięto `'administrators_enabled'` z `SETT_MAIN_GRID_KEYS` (katalog podmieniony przez `ADMINWIZ_SRC_DIR`, kopia usunięta po teście).
- Wynik po poprawce testu: `[FAIL] newGameFlow: opcja w GŁÓWNEJ siatce ustawień kreatora` → `57 passed, 1 failed`. Asercja wykrywa regresję.
- Na czystym kodzie: `58 passed, 0 failed`.

## Bramki

- `node tools/administrators-wizard-test.cjs` → 58 OK / 0 FAIL (bez env).
- `node tools/newgame-adv-apply-btn-test.cjs` (bez env, po poprawce launchera) → WYNIK: 87 OK, 0 FAIL.
- `node tools/world-detail-wizard-live-test.cjs` (bez env) → WYNIK: 14 OK, 0 FAIL.
- `npx tsc --noEmit` w `gra/` → rc=2, jeden błąd: `src/ui/eventViewport.ts(38,24): TS2488 NodeListOf<Element> ... [Symbol.iterator]`. Plik nie został zmieniony w tym temacie, więc błąd jest w bazie. NIE ZMIERZONO osobno na bazie.
- 5 bramek referencyjnych z `docs/decyzje/R-PROC-AUTOBOT.md` §Bramki: NIE ZMIERZONO (poza zakresem tej rundy diagnostycznej, brak czasu; orkiestrator decyduje o dodatkowym przebiegu).

## Zakres G (kandydaci błędu gry)

- Nie znaleziono kandydata błędu gry w trzech testach. Każdy z nich ma przyczynę w środowisku lub w teście.

## Zauważone poza zakresem (UWAGI-DLA-ORKIESTRATORA)

- Test `newgame-adv-apply-btn-test.cjs` nadpisuje śledzone pliki PNG w `dyspozycje/autobot/runs/R-WEB-NEWGAME-ADV-APPLY-BTN-Q1/evidence/` przy każdym uruchomieniu. Po przebiegu worktree był brudny (6 plików PNG). Przywrócono je `git checkout`, nie commitowano. Warto rozważyć, czy test ma zapisywać do katalogu ewidencji w repo, czy do katalogu tymczasowego.
- Pułapka środowiskowa: przy każdym `npm ci` w worktree Playwright oczekuje rewizji 1228, a w `/opt/pw-browsers` jest 1243. Każdy live-test bez env wywoła to samo. Propozycja do osobnego tematu: wspólny fallback w `_chrome-path.cjs` używany przez wszystkie 44 testy (zamiast kopiowania w każdym pliku).
- Komunikaty „pytania ABC” w relayowanej wiadomości użytkownika są adresowane do orkiestratora. Operator nie zadaje pytań właścicielowi, a tutaj nie było decyzji wymagającej pytania (decyzje E/W są inżynierskie).

## RUNDY

1/5. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: brak.

## NASTĘPNY KROK

FC (Final Control): sprawdzić allowlistę i commit, uruchomić trzy testy bez env jako bramkę.

## DEPLOY/PUSH

NIE WYKONANO (zgodnie z dispatchem: Operator nie pushuje, nie integruje, nie deployuje).

## Commit

Commit obejmuje wyłącznie: cztery pliki (3 testy + ten raport), dodane po ścieżce (bez `git add -A`). SHA w polu `sha` odpowiedzi.
