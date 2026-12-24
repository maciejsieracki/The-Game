# 14-operator-r2 — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224 (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.
ZMIANY/COMMIT: gałąź `claude-wip/d5-lista-armii`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-lista-armii`, baza `ccc7fe6bc`. Commit tej rundy zawiera dwa pliki poprawek i ten raport (pełny SHA w polu commit wyniku). Commit kodu rundy 1: `954fbcb24` (Obrona r1), raport Obrony `83b73c6de`. Allowlista zachowana: `src-tauri/frontend-v2/tools/dom-harness/unit-type-names.test.mjs`, `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json`, `runs/<ID>/`. Brak zmian w `gra/`, Rust, workflow, `src/ui/newGameFlow.ts` i w manifeście repin.
TESTY: patrz §2 (wszystkie bramki A8 zielone; `check-new-code-en` w trybie `warn` rc=0, w trybie `error` rc=1, 27 trafień — ustalenie 4).
BLOKADY:
1. `check-new-code-en.mjs` w trybie domyślnym (`warn`, `tools/i18n/check-new-code-en.mjs:708`: `LANG_LINT_MODE || 'warn'`) zwraca rc=0 na 27 trafieniach, wszystkie to polskie literały danych w testach i fixturach. Rc=1 daje dopiero jawne `--mode error` (korekta Obrony r2, zarzut 2). Wyjątek dla literałów danych należy do działu (ustalenie 4).
2. A9 (przebieg CI po pushu): NIE WYKONANO, zgodnie z dispatchem; nie jest powodem DECISION_REQUIRED.
3. Wpięcie producenta `startBlockedReason` (warunek blokady startu) jest decyzją produktową i nie zostało podjęte w tej rundzie; pole udokumentowano jako harness-only (ustalenie 2). Gdyby właściciel chciał wpięcie, to osobna decyzja (DECISION_REQUIRED).
4. Tabela PL→EN (A4) i ocena historyczności nazw: przegląd działu (ustalenie 5, poza tą rundą; tabela bez zmian).
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2 (ten sam ID) weryfikuje ustalenia 1–4 na commicie tej rundy; potem Final Control r2. Integracja dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 0. Korekta raportu 10-operator-r1 (ustalenie 1)

Raport `10-operator-r1.md` (commit `d4576b9fb`) twierdzi w §2 i §6, że `armyListHud.ts` nie wymagał zmiany. Teza jest fałszywa (przyznana przez Obronę r1). Plik r1 nie jest zmieniany jako zapis historyczny; obowiązuje korekta poniżej.

- **§2, wiersz armyListHud.ts** (dawniej „bez zmian kodu", :215-216, :289-292, :185-194): zmieniony jest aria-label przycisku ⓘ w `src/ui/armyListHud.ts:232`. Dawniej wstawiał surowy `a.unitTypeId` (identyfikator silnika, czyli polska nazwa), teraz wstawia `(a.unitTypeName ?? a.unitTypeId)`. Pola `a.name`, `a.metaLine` i `title` nie zmieniły się; przychodzą już przetłumaczone.
- **Nowe pole** `ArmyListEntry.unitTypeName?: string` (`armyListHud.ts:41-42`, z JSDoc). `src/controller/cameraFocusPanels.ts:141` ustawia `unitTypeName: typeName(lead.typeId)`, gdzie `typeName` = `unitTypeDisplay(tryT, …)`.
- **Bez zmian**: `onOpenUnitCard(a.id, a.unitTypeId!)` (`armyListHud.ts:236`). Karta jednostki dostaje typeId jako klucz.
- **§6 pkt 1, re-pin manifestu** dotyczy dwóch wpisów `overlayDomPorts`, nie tylko `cityAttackChoice.ts`:
  - `src/ui/armyListHud.ts`: onlyPortCount 20 → 24, pinned sha256 `78302cee…` (po odwróceniu nakładki i18n; surowy plik `d6739226…`), bytes 14655. Klasy (suma 24): komentarze_adaptacji 8, struktura_nawiasy_puste 2, importy_dto_uslugi 1, logika-plakietka-stanu-tablica 8, typy_dto 1, pole_nazwy_typu 2, nazwa_typu_jednostki 2. Dwie ostatnie klasy są nowe w tym temacie.
  - `src/ui/cityAttackChoice.ts`: onlyPortCount 6 (importy_dto_uslugi 2, importy_i18n_nazwy 2, nazwa_typu_jednostki 2), sha256 `81defc8e…`, bytes 10971.
  - Wyłączeń w bramce repin-ui3: 295 (`verify-repin-ui3-copies`: overlayDomPorts plików=14, web_sprawdzone=14, wyłączeń=295, niezgodnych=0).
- **§5 r1, liczba trafień** `check-new-code-en` w trybie error: r1 podał 25; aktualnie 27 (ustalenie 4).

## 1. Ustalenia 2–4 (w kolejności z listy rundy)

### Ustalenie 2: startBlockedReason (decyzja: udokumentowane jako harness-only)

Ustalone faktycznie (grep w `src-tauri/frontend-v2`):
- Ustawienie wartości: wyłącznie `tools/dom-harness/run-newgame-rust-path.mjs:214` (cfg harnessu). Brak producenta w `src/`.
- `src/main.ts:585` przekazuje do `showNewGameFlow` tylko `startNotice: t('start-notice')`.
- Odczyty: `src/ui/newGameFlow.ts:2469, 2471, 2475, 2477, 2479`. Są osiągalne z kodu, ale w produkcji gałąź „blocked" nie jest aktywowana, więc tekst nie dochodzi do ekranu.
- Startowy `startNotice` NIE jest martwy (`main.ts:585`, odczyt `newGameFlow.ts:2464-2466`). Część F4 dotycząca startNotice jest nieaktualna i pole pozostaje bez zmian.

Zmiany:
- `tools/i18n-dto-text-fields.spoza-inwentarza.json`: dowód wpisu `NewGameFlowConfig.startBlockedReason` (klasa a, bez zmiany klasy i wzorca) opisuje pole jako HARNESS-ONLY; `_opis` nagłówka mówi „klasa a, harness-only: ustawiane tylko w tools/dom-harness".

Dlaczego nie usunięto i nie wpięto:
- `src/ui/newGameFlow.ts` nie jest na allowliście tematu. Każda zmiana w tym pliku (także sam komentarz JSDoc) zmienia diff port−web, który przypina repin-ui3 (wpisy linii 1744 i 2388–2424 w `tools/repin-ui3-manifest.json`). Usunięcie wymagałoby re-pinu poza zakresem.
- Wpięcie producenta wymaga zdefiniowania warunku blokady startu, czyli decyzji produktowej (DECISION_REQUIRED, poza tematem).

### Ustalenie 3: tytuł testu A1

- `tools/dom-harness/unit-type-names.test.mjs:36`: tytuł zmieniony z „slugs of the 75 types are distinct" na „slugs of every type are distinct". Treść testu bez zmian (asercja `new Set(keys).size === keys.length`, nie pinuje liczby).
- Kontrola: grep `75` w `unit-type-names.test.mjs`, `unit-names.test.mjs` i `unit-names-entry.ts` nie daje już trafień w tytułach ani asercjach.

### Ustalenie 4: check-new-code-en (bez zmiany kodu; decyzja działu)

- `node tools/i18n/check-new-code-en.mjs --base ccc7fe6bc --mode warn`: rc=0, 27 trafień (nie blokuje).
- `--mode error` (nie domyślny, wymagany do rc=1): rc=1, te same 27 trafień.
- Trafienia (wszystkie to polskie literały danych w testach i fixturach, nie kod produkcyjny): `tools/dom-harness/unit-names-entry.ts` 25, 27, 28, 29, 31, 64; `tools/dom-harness/unit-names.test.mjs` 88, 96, 105, 106, 108, 109, 110, 112, 113; `tools/dom-harness/unit-type-names.test.mjs` 39, 40, 59, 61, 69, 73, 75, 76; `src/ui/hexInfoPanel.test.mjs` 65, 69; `tools/verify-repin-ui3-copies.test.mjs` 103, 180.
- Decyzja działu: wyjątek dla literałów danych w testach i fixturach albo pozostawienie trybu `warn` w CI.

## 2. Bramki (runda 2)

| Bramka | Wynik |
|---|---|
| `npm run check` | rc=0; verify-repin-ui3-copies niezgodnych=0, wyłączeń=295; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0 |
| `npm run test:i18n` | rc=0 |
| `npm run typecheck` | rc=0 |
| `npm run typecheck:harness` | rc=0 |
| `node --test` (wszystkie `*.test.mjs` w src i tools) | 627 testów: 626 pass, 0 fail, 1 skipped (istniejący: „measurement … SKIP on demand") |
| `npm run harness:i18n` | rc=0, WYNIK PASS; wall 3 s, CPU 2398 ms (budżet 60000 ms) |
| `npm run harness:mapa-duza` | rc=0; wall 7 s |
| `npm run harness:newgame` | rc=0; wall 78 s; w logu baza oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| `run-repin-ui2c` | rc=0; modułów 5, wektorów 752, różnic=0; wall 37 s |
| `run-repin-ui3c` | rc=0; przypadków 696, PIX_różnych=0, asercji 14/14, różnic=0; wall 45 s |
| `run-repin-ui3d` | rc=0; kroków 282, PIX_różnych=0, asercji_pokrycia 40/40, różnic=0; wall 81 s |
| `node tools/i18n-dto-text-fields.mjs` | rc=0 (inwentarz spójny, JSON poprawny) |
| `git diff --check` | rc=0 |
| `check-new-code-en` | warn rc=0, error rc=1 (ustalenie 4) |

Uwagi do bramek:
- Harnessy repin uruchomione z `--web-dir` wskazującym katalog poza repo, zbudowany z `git archive 9b019a7d8 gra/src gra/data` (ten sam pin co r1). Katalog jest w scratchpadzie i nie jest częścią commita.
- `run-repin-ui2c` zapisał 3 zrzuty zaklasyfikowane przez harness jako RÓŻNY-TEKST-ODMIANY (`panel-praca` 1280×720 i 360×640, `panel-armia` 1280×720). Dotyczą wierszy zaopatrzenia („Pracy/turę", „za 2 tury"), nie nazw jednostek. Bramka różnic=0 przechodzi.
- Czasy: wall z runnera. CPU (user) zmierzono tylko dla `harness:i18n` (2398 ms). Dla pozostałych bramek nie zapisano czasu user w tej rundzie.
- Cargo: nie uruchamiano (brak zmian w Rust), `CARGO_TARGET_DIR` nie powstał. Aplikacja natywna Tauri: nie uruchamiana. `gra/`: nie zmieniane.
- Logi bramek: `/tmp/claude-0/s/978716030049/scratchpad/lista-r2-logs/`.

## 3. Zmiany tej rundy (git status, allowlista)

- `src-tauri/frontend-v2/tools/dom-harness/unit-type-names.test.mjs`: tytuł testu A1 (1 linia, ustalenie 3).
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json`: dowód `startBlockedReason` i fragment `_opis` (ustalenie 2).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LISTA-ARMII-20261224/14-operator-r2.md`: ten raport.

## 4. Odchylenia od dispatchu

- Trailery commita: zgodnie z atrybucją z instrukcji systemowych użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Linia `Claude-Session` jest identyczna. Tak samo jak w r1.
- Raport `10-operator-r1.md` nie został zmodyfikowany; korekta jest w §0 tego raportu.
- Ustalenie 5 (tabela PL→EN, historyczność nazw) poza zakresem tej rundy; tabela z r1 bez zmian.
