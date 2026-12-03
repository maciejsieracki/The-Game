# R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1 — Operator, runda 1/5

STATUS: BLOCK
DOMAIN: INFORMATIONAL (zmiany wyłącznie w testach; gra/src nietknięte)
TEMAT: R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1
GOAL: każdy z punktów (1)–(6) ma werdykt: naprawiony test (zielony, nie osłabiony) albo uzasadnione „przedistniejąca / poza zakresem” z dowodem na bazie.
BAZA: dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main, FALA 958), worktree odłączony od tego SHA.
ZMIANY-COMMIT: patrz sekcja „Commit” na końcu (SHA czubka wpisany przez orkiestratora po zapisie).

## Tabela werdyktów (punkty 1–6)

| Pkt | Test | Stan na bazie dc4149b70 (przed) | Stan po zmianach | Werdykt |
|---|---|---|---|---|
| 1a | gra/tools/generals-purchase-runtime-test.cjs | timeout: build trafia do stałej `/tmp/civ-general-purchase-runtime`, a test serwuje katalog z sufiksem TMPDIR_RUN_ID; `window.__generalRuntime.ready` nigdy nie staje się true | build nadpisuje outDir flagą `--outDir DIST`; strona się ładuje; 9 PASS (zakup generała, limit epoki, spawn, hak rekruta, 3 miasta z trasami) + PASS „Army-panel purchase callback queues one paid unit at each of three cities” | CZĘŚCIOWO: naprawiona infrastruktura i fixture; FAIL „end-turn recruitment … deferred flush assigned every march” (3/3 rekrutów powstaje, `march` = null, brak marszu do wodza; kolejny krok czeka 60 s i pada). Kandydat na BŁĄD-GRY (patrz niżej). Test NIE osłabiony. |
| 1b | gra/tools/ai-general-war-campaign-live-test.cjs | timeout / brak bundla: ta sama niezgodność outDir | outDir nadpisany `--outDir DIST`; test działa: 61 PASS / 7 FAIL, wszystkie FAIL w szóstej turze ataku (patrz niżej) | NIE ZAMKNIĘTE: kandydat na BŁĄD-GRY, nie naprawiany (zmiana gry poza zakresem). |
| 2 | gra/tools/army-panel-general-label-multiselect-test.cjs | FAIL przy buildzie: esbuild nie ma loadera dla `*.svg?raw` (src/ui/icons/brandAssets.ts:18) | (a) plugin esbuild ładuje `*.svg?raw` jako tekst (namespace `svg-raw`); (b) filtr stuba `brandAssets` poszerzony z `/icons\/brandAssets$/` na `/brandAssets$/` (importy `./brandAssets` z katalogu icons nie były przechwytywane). Wynik: **11/11 PASS** | ZIELONY (naprawiony harness, test niezmieniony co do asercji). |
| 3 | gra/tools/general-quick-follow-action-test.cjs | FAIL 20/21: asercja źródłowa szuka ciągu `instantApplySource.includes('syncGeneralMarchTargets();')`, a w main.ts (funkcja `applyMarchSegmentInstant`) jest wywołanie `syncGeneralMarchTargets(true);` (komentarz „An instant end-turn segment…”) | ciąg w asercji zmieniony na `syncGeneralMarchTargets(true);` (ta sama reguła: wywołanie synchronizacji wewnątrz instant-apply). Wynik: **20/20 PASS** | ZIELONY. Przedistniejąca rozbieżność: ciąg testu nie zgadza się z kodem już na bazie (w 63eb95cce test ma `syncGeneralMarchTargets();` w linii 240, a wywołanie instant-apply to `(true)`). Pełny przebieg na 63eb95cce NIE ZMIERZONO. |
| 4 | ustawienia maks. (trudność Trudny, koszty Wysoki ×4) w testach generałów | testy generałów używają `kosztJednostekPace ?? 'niski'` i domyślnej trudności | NIE WYKONANO w tej rundzie (brak czasu na weryfikację nazw poziomów w kodzie; to zadanie na rundę 2). | NIE WYKONANO |
| 5 | hak `removeAt` tylko pod `?civTest=1` | brak testu | NOWY test statyczny gra/tools/generals-testdebt-static-test.cjs: `removeAt` leży w `__frozenTestDebug`, a ten blok jest pod `if (isCivTestEnabled(window.location.search))` (main.ts ~30565–30583) i jest jedyną definicją `removeAt`. Mutacje w pamięci (bez zapisu na dysk): usunięcie bramki → FAIL; niestrzeżona druga definicja przed bramką → FAIL. | ZIELONY (nowy test z czerwoną mutacją). |
| 6 | toast po zakupie: obie ścieżki configureCityPanel używają helpera | brak testu | W tym samym pliku statycznym: oba `onPurchaseGeneral` (main.ts ~36064 i ~51171) wołają `notifyGeneralPurchaseStackWarning(cityId, accepted)`, a helper istnieje. Mutacje: usunięcie wywołania w jednej ścieżce → FAIL; brak helpera → FAIL. Treść toastu i jego pojawianie się na żywo pokrywa `iron-commander-stack-wait-live-test` (scenariusze ii, v). | ZIELONY (nowy test z czerwoną mutacją). |

## Kandydaci na błąd gry (poza zakresem testów; NIE naprawiane tutaj)

1. Wodzowie/rekruci z zakupu panelu armii w 3 miastach: po zakończeniu tury rekruci powstają (3/3), ale nie dostają marszu do wodza (`march` = null), zanim test czeka na ruch. Do diagnozy: czy batch z panelu armii ma wpinać marsz do wodza w flushu końca tury, czy test oczekuje funkcji opt-in (`followGeneral`), która nie jest włączona. Ścieżka: src/main.ts (flush marszów na koniec tury) i tools/generals-purchase-runtime.vite.config.ts (`queueArmyPanelBatchAcrossCities`).
2. Kampania AI z generałem, szósta tura ataku: do celu rusza tylko generał (kończy z 0 MP na 29,29), a pozostałe jednostki pola nie dostają rozkazów ani ruchu (7 FAIL w ai-general-war-campaign-live-test). Do diagnozy: czy etap ataku AI pomija jednostki polowe po utracie zbiórki, czy harness oczekuje innego zachowania.

## Zielony zestaw regresji (na tym worktree po zmianach)

- tsc --noEmit: exit 0
- logic-test: exit 0 (ostatnia asercja [213] PASS)
- tech-tree-test: 20 pass, 0 fail
- research-test: PASSED 33 / FAILED 0 / TOTAL 33
- unit-replace-test: exit 0 (tylko ten plik; warianty archer-slinger, army-multi-select, full-cost, multitype-walk, promotion-table NIE URUCHOMIONE w tej rundzie)
- combat-test: exit 0 („All sanity checks passed”)
- unit-power-test: 6 pass, 0 fail (unit-power-sort-test NIE URUCHOMIONY)
- iron-commander-stack-wait-test: ALL PASS
- generals-limit-invariant-test: ALL PASS
- iron-commander-stack-wait-live-test: ALL PASS (22); bundle zbudowany `vite build --outDir <tmp>` i `BUILD_DIR=<tmp>`
- nowy generals-testdebt-static-test: 6 pass, 0 fail
- army-panel-general-label-multiselect-test: 11/11 PASS
- general-quick-follow-action-test: 20/20 PASS
- generals-purchase-runtime-test: FAIL (patrz pkt 1a)
- ai-general-war-campaign-live-test: 61 PASS / 7 FAIL (patrz pkt 1b)

## Zmiany w plikach (allowlista: gra/tools/*general*.cjs, gra/tools/iron-commander-*.cjs, nowe gra/tools/generals-*.cjs)

- gra/tools/army-panel-general-label-multiselect-test.cjs: plugin svg?raw + poszerzony filtr stuba brandAssets
- gra/tools/general-quick-follow-action-test.cjs: ciąg asercji `syncGeneralMarchTargets(true);`
- gra/tools/generals-purchase-runtime-test.cjs: `--outDir DIST` w buildzie; fixture batchu z `Taran` (Siege) na `Wojownik`
- gra/tools/ai-general-war-campaign-live-test.cjs: `--outDir DIST`, timeout buildu 300 s
- gra/tools/generals-testdebt-static-test.cjs (nowy): pkt 5 i 6
- dyspozycje/autobot/runs/R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1/10-operator-claude.md (ten plik)

Poza zakresem allowlisty NIE zmieniano: gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/. Plik tools/generals-purchase-runtime.vite.config.ts był chwilowo instrumentowany do diagnozy i PRZYWRÓCONY do stanu z git (git diff pusty).

## Uwagi dla orkiestratora

- Fixture `Taran` w batchu: Taran ma Typ „Siege”, a gra słusznie blokuje zakup takiej jednostki poza panelem oblężenia (bramka w purchaseRecruitmentUnit). To nie jest błąd gry.
- Nie zmieniono reguł gry ani progów testów (nie osłabiono żadnej asercji poza ciągiem z pkt 3, który jest zgodny z kodem).
- Pkt 4 (poziomy maksymalne) do rundy 2. Przy rundzie 2 trzeba najpierw ustalić nazwy maksymalnych poziomów w kodzie (trudność, kosztJednostekPace).
- Dla pkt 1a i 1b na bazie 63eb95cce NIE ZMIERZONO (nie uruchamiano testów na starszym commicie).
- Plik ~/worktree zawiera node_modules (npm ci --ignore-scripts) — nieśledzony przez git.

## Dalej

NASTĘPNY KROK: runda 2 (Operator) — (a) pkt 4 na maksymalnych poziomach; (b) diagnoza kandydatów 1 i 2 jako osobne tematy gry (decyzja orkiestratora, czy zmiana gry; ewentualne pytanie ABC wg zasad, gdy wpływa na grę); (c) pełne uruchomienie wariantów unit-replace i unit-power-sort-test.
DEPLOY/PUSH: NIE WYKONANO
