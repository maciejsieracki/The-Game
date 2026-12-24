# 10-operator-r1 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: gałąź claude-wip/d5-pin-reszta, baza a472ae7f6. SHA końcowego commita w polu `commit` wyniku. Allowlista zachowana: `src-tauri/frontend-v2/tools/repin-r4-exclusions.json` (ledger), `tools/repin-ui3-manifest.json` (tylko teksty notatek N1/N2), `tools/verify-repin-r4-exclusions.mjs` + test, `tools/verify-repin-ui3-copies.mjs` + test (N3), nowe `tools/verify-port-completeness.mjs` + test (K3), `package.json` (tylko skrypt `check`), raport i lista K4 w `runs/`. Bez zmian w `src/`, `locales/`, `gra/`, workflow.

## Pomiar PRZED (baza, port − web, liczba linii wg `portMinusWeb` po odwróceniu nakładki i18n)

Pin wybrany = pin o najmniejszej różnicy (przy remisie pierwszy z listy 07d2fbd72, 9b019a7d8, 86d510c6, edb8fb56). Dla 13 z 21 plików web jest identyczny we wszystkich czterech pinach, więc wybór pinu nie zmienia liczby.

| plik | pin wybrany | port−web | pozostałe piny (edb8 / 86d5 / 9b01 / 07d2) |
|---|---|---|---|
| src/ui/diplomacyAcceptanceBalance.ts | 07d2fbd72 | 458 | 458 / 458 / 458 / 458 |
| src/ui/diplomacyTradeBasket.ts | 9b019a7d8 | 287 | 586 / 287 / 287 / 308 |
| src/ui/entityCards/improvementAdapter.ts | 9b019a7d8 | 29 | 33 / 29 / 29 / 50 |
| src/ui/entityCards/technologyAdapter.ts | 9b019a7d8 | 14 | 14 / 14 / 14 / 175 |
| src/ui/entityCards/unitAdapter.ts | 9b019a7d8 | 19 | 19 / 19 / 19 / 68 |
| src/ui/preBattle.ts | 07d2fbd72 | 56 | 83 / 56 / 56 / 56 |
| src/ui/scienceHubHud.ts | 07d2fbd72 | 10 | 10 wszędzie |
| src/ui/sciencePicker.ts | 9b019a7d8 | 66 | 66 / 66 / 66 / 79 |
| src/ui/techDiscoveryNotice.ts | 9b019a7d8 | 19 | 19 / 19 / 19 / 58 |
| src/ui/techTreeView.ts | 07d2fbd72 | 38 | 38 wszędzie |
| src/ui/cityUxFrame.ts | 07d2fbd72 | 16 | 16 wszędzie |
| src/ui/civBrandDisplay.ts | 07d2fbd72 | 4 | 4 wszędzie |
| src/ui/entityCards/registry.ts | 9b019a7d8 | 20 | 20 / 20 / 20 / 41 |
| src/ui/icons/brandAssets.ts | 07d2fbd72 | 6 | 6 wszędzie |
| src/ui/leaderPortraits.ts | 07d2fbd72 | 8 | 8 wszędzie |
| src/ui/perfReport.ts | 07d2fbd72 | 22 | 22 wszędzie |
| src/ui/power-labels.ts | 07d2fbd72 | 16 | 16 wszędzie |
| src/ui/sceneTimingReport.ts | 07d2fbd72 | 21 | 21 wszędzie |
| src/ui/techUnlockParse.ts | 07d2fbd72 | 4 | 4 wszędzie |
| src/ui/uiParams.ts | 07d2fbd72 | 6 | 6 wszędzie |
| src/ui/unitMiniPreview.ts | 07d2fbd72 | 137 | 137 wszędzie |

Suma: 1256 linii (10 plików z dispatchu: 996; 11 plików wykrytych przez strażnika: 260). `main.ts` (39 765 linii względem weba) jest wyjątkiem jawnym, bo to inny program.

Uwaga do dispatchu: wszystkie 10 plików z dispatchu nie ma jako wpisu `path` w żadnym manifeście. Część jest tylko wymieniona w notatkach (`preBattle.ts`, `entityCards/improvementAdapter.ts` w `repin-ui2-manifest.json:overlayPortsUI2D.note`; `unitAdapter.ts`, `preBattle.ts` w `repin-ui3-manifest.json`). Notatki nie są bramką.

## Pomiar PO

Żaden plik w `src/` nie został zmieniony, więc różnice port−web są takie same jak PRZED. Zmieniły się rejestry:
- ledger `repin-r4-exclusions.json`: 33 pliki (12 DECYZJA-4 + 21 D5-33), 2204 wpisów wyłączeń (948 + 1256), klasy sumują się do `onlyPortCount` dla każdego pliku.
- klasy w nowych wpisach (suma 1256): komentarze 242, importy 174, typy 105, kod_portu_lokalny 237, kod_webu_bez_portu 498.
- strażnik `verify-port-completeness`: src=268, z odpowiednikiem w webie=123, bez wpisu=0, wyjątków=1 (`src/main.ts`).
- base a472ae7f6 (wyciągnięty do scratch i sprawdzony tym samym kodem): bez wpisu=21 (lista nazwana, czerwień).

## Wyniki kryteriów

- K1 (spełnione): 21 plików (10 z dispatchu + 11 wykrytych) w ledgerze z pinem, sha weba i portu, `onlyPort` z klasami i uzasadnieniami, suma klas = liczba. Weryfikator z git: WEB i DIFF zgodne dla 33/33 (`web_sprawdzone=33 niezgodnych=0`). Sekcja `brak-wpisu-manifestu` dla 21 plików: ledger jest ich jedynym rejestrem pinu, a strażnik K3 pilnuje, żeby plik nie trafił do manifestu bez wpisu.
- K2 (spełnione): mutacja w każdym z 21 plików (dopisana linia `const mutacjaK2Bez = 1;`) daje czerwień z nazwą pliku: w trybie `--no-git` komunikat `SHA <plik>:`, w trybie z git także `WYŁĄCZENIA-DIFF <plik>` z dopisaną linią. Wynik 21/21 w obu trybach; pliki przywrócone z kopii (cmp identyczny), `npm run check` znów rc 0. Automatycznie: 21 testów mutacji w `verify-repin-r4-exclusions.test.mjs` (wszystkie zielone).
- K3 (spełnione): `tools/verify-port-completeness.mjs` dodany do `npm run check`. Na bazie czerwony: 21 nazwanych plików. Na bieżącym drzewie zielony. Wyjątek `src/main.ts` z powodem w kodzie. Test: 6 testów, w tym mutacja (nowy plik z odpowiednikiem w webie bez wpisu).
- K4 (częściowo, bez zmiany kodu): lista kandydatów w `runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt`, 498 linii webu bez odpowiednika w porcie, format `plik:linia web (pin) | port | status | treść`. Status UDOKUMENTOWANE (312 linii: `diplomacyAcceptanceBalance.ts` 216, `unitMiniPreview.ts` 96; mechanizm opisany w komentarzach portu) i KANDYDAT-K4 (186 linii: `diplomacyTradeBasket.ts` 104, `sciencePicker.ts` 22, `preBattle.ts` 19, pozostałe małe pliki po 1–7). Nie potwierdzono linia po linii, czy KANDYDAT-K4 to zamierzona adaptacja.
- K5 (spełnione):
  - N1: w `repin-ui3-manifest.json` (newGameFlow, `note`) liczba 697 zastąpiona zmierzoną: 849 → 620 linii netto (−229); 697 oznaczone jako niebramkowane.
  - N2: w `portDomUI3BNote` dopisano, że `wylaczeniaRazem` i `onlyPortCount` liczą wpisy, nie linie netto (newGameFlow 630 wpisów = 620 netto; siegeMapPanel 72 = 70).
  - N3 (kod + test): gołe `Nazwa,` w klasie IMP jest akceptowane tylko wewnątrz bloku `import { … } from` w źródle (port albo web); wcześniej każda linia `foo,` przechodziła. Test M19 (N3) czerwieni przypadek poza importem; ui3 verifier zielony na prawdziwym manifeście; 22/22 testów ui3.
  - N4: odpowiedź w FC dotyczyła sformułowania, nie bramki (bramka zgodna); bez zmiany kodu.
- K6 (NIE WYKONANO): przebieg CI na gałęzi po pushu, zgodnie z dispatchem, po stronie działu.

## Sample 20 linii na klasę (klasy powyżej 40 linii, ręcznie z kodem weba)

- kod_webu_bez_portu (20 linii, seed 11): większość to logika bilansu i wyboru wiersza przeniesiona do Rust (DTO, `diplomacyAcceptanceBalance.ts`), importy i sygnatury zmienione w portach; `unitMiniPreview.ts` (`VIEW_W`, `gl`, `GlBundle`) to udokumentowana miniatura z Rust (P5.2 D-UI-3, atrapa MOCK); `sciencePicker.ts` (`cfg.getTempoGry`) i `technologyAdapter.ts` (`unitsData`/`buildingsData`) niepotwierdzone, trafiły do K4.
- kod_portu_lokalny (20 linii): głównie `staticCatalog()`, odczyty DTO, adaptery wołające kontroler (`diplomacyQueries`), zgodne z opisem.
- importy (20 linii): web importuje z `game/*`, `data/*.json`, `audio/*`; port z `viewmodel/types`, `controller/*`. Przykład zweryfikowany: `preBattle.ts` `startPreBattleMusic`/`stopPreBattleMusic` z `audio/muzyka-antyczna` w webie, z `controller/audio` w porcie (te same nazwy).
- komentarze (20 linii): komentarze portu odwołują się do P5.x/Rust/kontrolera; usunięte komentarze web opisują bramkę traktatu, którą port przeniósł do Rust.
- typy (20 linii): typy GL (`GlBundle`), `PnItem`, `getCivBonusy` (hook), `responderPreview`, `theirBalance`: zastąpione DTO lub usunięte razem z przeniesioną logiką.

## Kandydaci K4 (do właściwego działu, bez zmiany kodu)

1. `sciencePicker.ts` i `techTreeView.ts`: "Brak haka → koszt bazowy, tempo `standardowa`" (ZAŁOŻENIE P5.5-Z3). Jeśli hak tempa nie jest podpięty w produkcji, koszt badań może różnić się od weba.
2. `diplomacyTradeBasket.ts`: domyślne wartości `ctx.relacjaTotal ?? 0` i pokrewne. Wartość domyślna może maskować brak danych.
3. `unitMiniPreview.ts`: pusty placeholder 80×80 zamiast modelu 3D, gdy dostawca miniatur zwraca `null` (atrapa MOCK). Udokumentowane, ale widoczne dla gracza.
4. `preBattle.ts`: hak `getCivBonusy` zastąpiony polami DTO `bonusyAtakujacy`/`bonusyObronca`; wymaga potwierdzenia, że DTO niesie te same dane.
5. Pozostałe 186 linii z `k4-kandydaci.txt`.

## TESTY (dokładnie)

- `npm run check`: rc 0 (`verify-pin-copies` OK, `verify-repin-ui2-copies` OK, `verify-repin-ui3-copies` niezgodnych=0, `verify-repin-r4-exclusions` plików=33 wyłączeń=2204 niezgodnych=0, `verify-port-completeness` bez_wpisu=0, check-no-logic-imports OK).
- `node --test tools/verify-repin-r4-exclusions.test.mjs`: 40/40.
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 22/22 (w tym M19 N3).
- `node --test tools/verify-port-completeness.test.mjs`: 6/6.
- Bramki CI bez przeglądarki, w kolejności workflow: `npm run test:i18n` rc 0; `node --test` (language, main.language, localizedError, i18n-data-coverage, i18n-overlay, i18n-visible-text, viewErrors, i18nValues) rc 0; `node --test src/controller/cameraFocus.test.mjs` rc 0; `npm run harness:i18n` rc 0; `npm run typecheck:harness` rc 0; `npm run harness:i18n:mutate` rc 0; `npm run typecheck` rc 0.
- `git diff --check`: rc 0.
- NIE URUCHOMIONO: `harness:mapa-duza` i `harness:newgame` (Chromium/Playwright z CI). Zmiana dotyczy tylko `tools/` i skryptu `check`, bez zmiany `src/`. Cargo nie uruchamiano (nie dotknięto Rust), więc nie tworzono `CARGO_TARGET_DIR`.
- `npm ci` wykonano w worktree tematu (node_modules, ignorowane przez git).

## BLOKADY

- K6: CI na gałęzi nie uruchomione (po stronie działu, po pushu).
- Nowe testy (`verify-port-completeness.test.mjs`, `verify-repin-r4-exclusions.test.mjs`, `verify-repin-ui3-copies.test.mjs`) nie są na liście `node --test` w `.github/workflows/frontend-v2.yml`. `check` uruchamia weryfikatory, nie testy. Dodanie do workflow leży poza allowlistą tematu, więc decyzja dla działu.
- K4: 186 linii kandydatów nierozstrzygniętych. Nie jest to blokada kryteriów (K4 wymaga listy, nie poprawki), ale ich rozstrzygnięcie wymaga działu właściwego.
- Mechanizm klas `kod_webu_bez_portu` dla 186 linii nie jest potwierdzony linia po linii; w ledgerze są opisane jako kandydaci K4, nie jako uzasadnione adaptacje.
- Decyzja projektowa do potwierdzenia: sekcja `brak-wpisu-manifestu` (ledger jako jedyny rejestr pinu dla 21 plików, zamiast nowego wpisu w manifeście). Zmiana wymaga decyzji, jeśli dział chce pinów w manifestach.

## RUNDY

1/5. Brak FAIL i brak powtórki.

## NASTĘPNY KROK

Evaluator: przegląd diff-a (ledger, weryfikatory, strażnik, N1–N3), sprawdzenie listy K4 i decyzji o sekcji `brak-wpisu-manifestu`. Final Control po Evaluatorze. Integracja tylko przez orkiestratora po Final Control. Dział: K6 (CI na gałęzi) i rozstrzygnięcie listy K4.

DEPLOY/PUSH: NIE WYKONANO
