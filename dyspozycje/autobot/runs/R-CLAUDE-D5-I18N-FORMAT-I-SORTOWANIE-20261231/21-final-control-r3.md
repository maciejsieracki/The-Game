# 21-final-control-r3 — R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: Stan badany: a4341ce64749ecba0e3b5bce63ff0cb8b81d03fc (gałąź claude-wip/d5-i18n-format), merge-base z bazą 5ee88d8276 potwierdzony. Diff 17 plików, 400+/16-, wszystkie w allowliście: src-tauri/frontend-v2/src/** (cameraFocusPanels.ts, i18n/index.ts, i18n/locale.ts [nowy], k06a-fundament.ts, k07b-p2.ts, diploListHud.ts, endScreen1E.ts, newGameFlow.ts, perfReport.ts, saveLoadDialog.ts, scienceHubSnapshotLogic.ts), src-tauri/frontend-v2/tools/i18n-overlay.mjs, tools/i18n/locale-format.test.mjs [nowy], katalog runu. Brak zmian w gra/, package.json, bramki-przed-push.map.json. git diff --check: EXIT 0.
TESTY: patrz tabela K1 poniżej (pomiary na świeżym worktree a4341ce, usunięty po pracy).
BLOKADY: brak blokad tematu. Notatki: (a) harness:c4 ma 22 różnice (pin edb8fb56) zarówno na a4341ce, jak i na bazie 5ee88d8 — wynik identyczny bajt w bajt, więc zmiana ich nie wprowadza, ale nie są to „0 różnic”; (b) harness:newgame, harness:newgame-rust-path i harness:hud nie były uruchamiane (newGameFlow.ts jest zmieniony; pomiar tylko testem pomocnika i c4/cityux/i18n); (c) K2 w realnej przeglądarce NIE_ZMIERZONO (zgodnie z dispatchem); (d) porządkowanie: nie udało się usunąć 4 plików logów utworzonych przez pomyłkę w katalogu głównym `/` (`/fc-r3-check.log`, `/fc-r3-tc.log`, `/fc-r3-node.log`, `/fc-r3-en.log`, `/fc-r3-c4.log`, `/fc-r3-cityux.log`, `/fc-r3-harness:*.log`) — komenda usunięcia została zablokowana przez zabezpieczenie; do ręcznego usunięcia przez właściciela.
RUNDY: 3/10
NASTĘPNY KROK: integracja orkiestratora (poza Final Control); Final Control nie integruje, nie pushuje.
DEPLOY/PUSH: NIE WYKONANO

## K1 — pomiar kryteriów końca (stan a4341ce64749)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis stałych 'pl-PL'/'pl' w src | `grep -rnE "['\"\`](pl-PL\|pl)['\"\`]" src` — pozostają tylko: `k04-stock.ts:82` (`getLanguage()==='pl'`, nie locale), `techTreeView.ts:641` (klasa CSS), `bridgeTypes.ts:644` (komentarz), `i18n/locale.ts` (definicje PL_LOCALE/mapowanie), testTranslator/viewRefresh.fixture (fixture PL). Żadne wywołanie localeCompare/toLocaleString/toLocaleLowerCase nie ma już literału. | spełnione |
| K1: wymienione miejsca (endScreen1E:107, saveLoadDialog:136, diploListHud:66, scienceHubSnapshotLogic:138, k06a-fundament:309, k07b-p2:461) | `grep -rnE "localeCompare\|toLocaleString" src`: endScreen1E.ts:107, saveLoadDialog.ts:137, diploListHud.ts:67, scienceHubSnapshotLogic.ts:139, k06a-fundament.ts:310, k07b-p2.ts:462 — wszystkie przez `currentLocale()`. Linie przesunięte o 1 przez dopiski, nie przez zmianę zakresu. | spełnione |
| K1: dodatkowe miejsca z listy (newGameFlow, perfReport, cameraFocusPanels) | newGameFlow.ts (2× toLocaleLowerCase), perfReport.ts:84 (tylko data), cameraFocusPanels.ts:159 — przez `currentLocale()`. perfReport: diff zmienia wyłącznie linię `Data:`. | spełnione |
| K2: jeden pomocnik zależny od języka | `i18n/locale.ts`: `localeForLanguage` (pl→pl-PL, inne→en-GB), `currentLocale()` czyta `languageSource()` przy każdym wywołaniu; `i18n/index.ts` podpina `() => i18n.language`. Test `locale-format.test.mjs:56` „currentLocale reads the language on each call” zielony. | spełnione (test pomocnika); odświeżenie widoku w przeglądarce NIE_ZMIERZONO |
| K3: test PL i EN (pomocnik, sortowanie, data) | `node --test tools/i18n/locale-format.test.mjs`: 8/8 pass; testy 24 (język), 32 (sortowanie PL/EN), 38 (data PL/EN, zgodność z Intl), 50 (liczby), 56 (odczyt przy każdym wywołaniu), 77 (K1 miejsca), 87 i 112 (odwracanie overlay). | spełnione |
| K3: mutacja M-A (localeForLanguage zawsze PL) czerwieni test | `sed` na locale.ts → `node --test tools/i18n/locale-format.test.mjs`: pass 3, fail 5. Plik przywrócony z kopii. | spełnione |
| K3: mutacja M-B (sort w diploListHud z powrotem na 'pl') czerwieni test | `sed` na diploListHud.ts → pass 7, fail 1. Plik przywrócony z kopii. | spełnione |
| K4: npm run check (frontend-v2) | EXIT 0 (łącznie z verify-pin-copies, verify-repin-*, verify-port-completeness: niezgodnych=0). | spełnione |
| K4: typecheck (`tsc --noEmit`) | EXIT 0. | spełnione |
| K4: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | tests 215, pass 210, fail 0, skipped 5 (EXIT 0). | spełnione |
| K4: check-new-code-en --base 5ee88d8276 | uruchomione z katalogu głównego repo: `new-code-en: 0 hit(s); 0 warning(s); 228 in-scope added line(s) in 13 file(s)`, EXIT 0. | spełnione |
| K4: git diff --check | `git diff --check 5ee88d8…HEAD` EXIT 0. | spełnione |
| K4: harness:i18n | `WYNIK: PASS`, EXIT 0. | spełnione |
| K4: harness:cityux (pin edb8fb56) | przypadki 164, różnice 0, EXIT 0. | spełnione |
| K4: harness:c4 (pin edb8fb56) | przypadki 1649, różnice 22, EXIT 1 — na bazie 5ee88d8 identyczny wynik (diff wyjść pusty). Różnice istnieją przed zmianą. | spełnione w sensie wpływu zmiany (zerowy); bezwzględnie 22 różnice w bazie — notatka |
| K4: harness:c4 z pinem 07d2fbd72 | Błędna ścieżka pinu przy pierwszej próbie (użyty pin 07d2fbd72 zamiast edb8fb56); wynik 1005 różnic był taki sam na bazie. Nie wpływa na wniosek. | informacyjnie |
| K4: harnessy newgame / hud / rust-path | NIE_ZMIERZONO (nie wykonano w tej rundzie; newGameFlow.ts jest dotknięty). | NIE_ZMIERZONO |
| Dopisek po r2: znacznik `// i18n-locale` nie zawiera `// i18n-overlay`; plik z samym znacznikiem nie wpada do skanu | `LOCALE_MARK` w i18n-overlay.mjs; test `locale-format.test.mjs:112` zielony; scienceHubSnapshotLogic.ts i perfReport.ts mają wyłącznie `// i18n-locale`. | spełnione |
| Dopisek po r2: perfReport tylko data, napisy poz. 132 nietknięte | Diff perfReport.ts: jedna zmieniona linia (`Data:`). | spełnione |

## Zarzuty

1. NAPRAW. Nit trafny: cameraFocusPanels.ts używał `getLanguage()` zamiast wspólnego pomocnika. Poprawka w a4341ce jest zweryfikowana: import `currentLocale` w :11, sortowanie `localeCompare(b.name, currentLocale())` w :159. `tsc --noEmit` EXIT 0 potwierdza brak pozostałości po `getLanguage`. Zakres: nie blokował kryteriów.
2. ODDAL. Zarzut nie wskazuje wady („Brak wad w zakresie tematu”), więc nie ma czego naprawiać. Potwierdzam jego tezę: K1, K3, K4 spełnione w pomiarach powyżej, diff mieści się w allowliście. Zastrzeżenie dotyczące K2 (tylko test pomocnika, bez przeglądarki) jest zgodne z dispatchem i nie jest wadą.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Notatki (c4 22 różnice w bazie, brak harnessów newgame/hud, K2 bez przeglądarki, 7 plików logów w `/` do ręcznego usunięcia) nie wymagają poprawki kodu przed integracją.

Worktree fc-AT-I-SORTOWANIE-20261231-r3 usunięty; worktree wt-i18n-format (claude-wip/d5-i18n-format) nie został ruszony. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri. Cargo nie było uruchamiane w tej rundzie (brak bramek Rust).
