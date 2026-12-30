# 13-final-control-r1 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT: FC nie zmienił kodu i niczego nie commitował. Weryfikowany stan: d5fc80b05e4d29bf66987175e1207746971ade7a (gałąź claude-wip/d5-testdata-gen). Merge-base z bazą 525a321574d84f10c7cab20baa1c4208eae16d1f: zgodny. Zakres względem bazy (7 plików, +541/-2): .github/workflows/frontend-v2.yml; tools/bramki-przed-push.map.json; src-tauri/frontend-v2/tools/testdata-gen.test.mjs (nowy); src-tauri/frontend-v2/tools/testdata-gen.registry.json (nowy); katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md). Poza allowlistą: tylko krok workflow (zarzut 1, zaakceptowany poniżej). Nie dotknięto gra/, src-tauri/frontend-v2/public/, src-tauri/src/gpu3d/. git diff --check: czysto. Uwaga: 11-evaluator-r1.md jest nieskomitowany w worktree tematu i nie wchodzi do d5fc80b05.
TESTY: pomiary na d5fc80b05 w świeżym worktree FC (fc-ENERATORY-GPU3D-20261225-r1, node_modules podlinkowane z worktree tematu; po pracy worktree usunięty). Cargo nie uruchamiano, CARGO_TARGET_DIR nie powstał. Szczegóły w tabeli K1 niżej.
BLOKADY:
  1. Wyjątek allowlisty (zarzut 1): zmiana .github/workflows/frontend-v2.yml (l. 204: three@0.169.0 w istniejącej instalacji; l. 218-225: krok „Generatory danych testow gpu3d”). Dosłowny warunek allowlisty („tylko gdy test nie wchodzi do CI sam”) nie jest spełniony, bo test wchodzi do CI sam (krok „Testy frontend-v2”, find src tools). Zaakceptowane przez FC: D4 wprost wymaga, by generatory three i Chromium działały w CI w tym jobie, a bez kroku po instalacji Playwright biegną tylko 5 z 8 wyjść. Zmiana minimalna. Wyjątek obowiązuje tylko dla tej zmiany.
  2. Luka pokrycia: gen-battle-panels.cjs nie jest objęty żadnym testem node. Tryb excluded jest pomijany z powodem z rejestru. Zmiana samego generatora nie czerwieni testu; wykrywa ją dopiero cargo test the_panels_show_what_the_web_counts (siege_tests.rs:2304-2306, include_str! committed JSON). Cargo poza planem tego tematu.
  3. Znana luka pinu: skopiowane bloki kodu weba w gen-battle-mouse.cjs (klasa Web) i gen-key-layouts.cjs (stałe z camera.ts i battleScene.ts) nie są porównywane z pinem 07d2fbd72 bajt po bajcie. Test registry 3 sprawdza tylko obecność 9 znaków SHA w pliku. Repin wymusza dotknięcie pliku, ale stała przepisana razem z JSON-em przejdzie. Opisane w polu about rejestru.
  4. Środowisko pomiaru trybu zewnętrznego: three 0.169.0 i Playwright 1.63.0 z rejestru npm (poza repo), przeglądarka lokalna /usr/bin/google-chrome (Chrome 159) przez CHROMIUM. CI używa chromium z instalacji Playwright; bajty wyszły zgodne.
  5. Nie zmierzone w tym FC: battle-panels (cargo poza planem); check-web-pins-ci.mjs --job frontend-v2 (wymaga logu probe z CI); treści RUNDY i BLOKADY w raportach operatora i obrony (katalog raportów poza zakresem odczytu FC).
  6. Premisa dispatchu: „Siedem generatorów”. W katalogu są 8 plików gen-*.cjs. Rejestr obejmuje wszystkie 8 (test registry 1). Nie wada kodu.
RUNDY: 1/5; ostatni werdykt: PASS-WITH-NOTES (Final Control R1, ten raport).
NASTĘPNY KROK: Orkiestrator przed integracją: (a) grep -n '^RUNDY' dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/10-operator-r1.md (oczekiwana 1 linia); (b) potwierdzić, że 12-obrona-r1.md zawiera BLOKADY pkt 1-3 z tego raportu. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora po tych kontrolach.
DEPLOY/PUSH: NIE WYKONANO.

## K1: kryteria końca zmierzone na d5fc80b05

Polecenia uruchamiane w katalogu src-tauri/frontend-v2 worktree FC, chyba że podano inaczej.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| D1 spis generatorów i JSON-ów | Rejestr: 8 gen-*.cjs (wszystkie w `generators`), 23 JSON = 8 wyjść generatorów + 15 wpisów `manual` z powodem. Testy registry 1 i 2 zielone. | spełnione |
| D1 źródło i polecenie każdego generatora | Rejestr porównany z kodem (grep require / git show / readFileSync / esbuild): battle-bars i battle-mouse nie wołają git (pin podaje test); battle-panels: `git show 07d2fbd72:gra/src/battle/battleScene.ts`; battle-city-keys czyta city-panel.json (manual, w reads_json) i żywe input.js / cameraKeys.ts; map-drag i mouse-buttons: git show; key-layouts i battle-mouse: kopie kodu weba. | spełnione |
| D1 deterministyczność (dwa uruchomienia) | Dwa przebiegi testu (tryb domyślny i zewnętrzny) odtworzyły zapisane bajty w każdym przebiegu, w którym generator biegł. Battle-panels nie biegł. | spełnione dla 7 z 8 |
| D2 odtwarzanie bajt w bajt | Tryb domyślny: 5 zgodnych (battle-city-keys, battle-mouse, key-layouts, map-drag, map3d-input). Tryb zewnętrzny (CIV_TESTDATA_EXTERNAL=1, CIV_THREE_DIR, PLAYWRIGHT_DIR, CHROMIUM): 7 zgodnych, w tym battle-bars i mouse-buttons; battle-panels pominięty z powodem. Brak różnic do wyjaśnienia, brak zmian JSON w diffie. | spełnione dla 7 z 8 |
| D2 battle-panels | Wymaga cargo test (wejście STORMS.json). Cargo poza planem. | NIE DA SIĘ ZMIERZYĆ tutaj |
| D3 test Node bez zależności, nie nadpisuje repo | Importy testu: wyłącznie node:* (assert, child_process, fs, os, path, url, test). Po obu przebiegach `git status --short` pusty. Komunikat niezgodności (mutacja M1): „... First difference at byte 112 (line 3, column 47) ... Reproduce with: ...". | spełnione |
| D3 nowy gen bez wpisu czerwieni | M3: usunięcie wpisu gen-map-drag z rejestru → test 1 czerwony: „gen-map-drag.cjs: generator not in tools/testdata-gen.registry.json". | spełnione (przez usunięcie wpisu) |
| D3 nowy JSON bez generatora wymaga wpisu „ręczny” z powodem | Kod testu 2 (l. 122-125: owners === 1, reason wymagany). M3: JSON bez właściciela → test 2 czerwony. Nowego JSON-a nie dodawano. | spełnione (logika i skutek M3) |
| D4 działa w CI w istniejącym jobie | frontend-v2.yml: job z defaults.run.working-directory src-tauri/frontend-v2 (l. 87-89). Paths zawierają src-tauri/frontend-v2/** i src-tauri/src/gpu3d/**. Krok generatorów (l. 218-225) po instalacji Playwright. actionlint .github/workflows/frontend-v2.yml rc=0. Krok „Testy frontend-v2” zbiera test sam (find src tools). Wyjątek allowlisty: BLOKADY pkt 1. | spełnione |
| D4 pin weba z web-pins.tsv | Wiersz repin-r4-07d2fbd7 (tsv l. 9): jobs frontend-v2,rust-engine. Generatory z kopią SHA: test registry 3 zielony. Mutacje M4 i M5: czerwone. | spełnione |
| D4 lokalnie w bramkach | `node tools/bramki-przed-push.mjs --base 525a321574d84f10c7cab20baa1c4208eae16d1f --plan` wybiera testdata-gen-testy (zmiana pliku testu). Wzorce mapy obejmują src-tauri/src/gpu3d/testdata/**, src-tauri/frontend-v2/public/map3d/**, testdata-gen*, cameraKeys.ts. Przy zmianie samego generatora lub JSON-a wybór wynika z wzorców (nie uruchamiano planera dla takiej zmiany). | spełnione (częściowo zmierzone) |
| D4 czas podany | Tryb domyślny: 1,35 s realnie (1,29 s CPU). Krok zewnętrzny: 31,3 s realnie, 7,8 s CPU (operator podał ok. 28 s). | spełnione |
| D5 strażnik ścieżek CI (poz. 69) | node --test tools/check-frontend-ci-paths.test.mjs: pass 11, fail 0. | spełnione |
| D5 strażnik pinów weba (poz. 53) | bash .github/scripts/web-pins.test.sh: rc=0. node --test tools/check-web-pins-ci.test.mjs: pass 9, fail 0. | spełnione |
| D5 check-web-pins-ci --job frontend-v2 (kontrola CI) | Wymaga logu probe z CI. | NIE DA SIĘ ZMIERZYĆ lokalnie |
| D6 zmiana jednej wartości w JSON | M1: battle-mouse.json, clientX 640 → 641 (pierwsze wystąpienie) → test 6 czerwony. Przywrócone (cmp zgodne). | spełnione |
| D6 zmiana w input.js zmieniająca wynik | M2: input.js l. 20 `return v * s;` → `return v * s + 1;` → czerwone: test 6 (battle-mouse), 9 (map-drag), 10 (map3d-input). Przywrócone (cmp zgodne). | spełnione |
| D6 usunięcie generatora z listy | M3 (poprawna, przez node): usunięcie gen-map-drag z rejestru → testy 1 i 2 czerwone. Przywrócone. | spełnione |
| D6 (dodatkowo) repin | M4: SHA w tsv zmienione → test 3 czerwony. M5: 07d2fbd72 → 07d2fbd00 w gen-battle-mouse.cjs → test 3 czerwony. Przywrócone. | spełnione |
| D7 actionlint | actionlint .github/workflows/frontend-v2.yml: rc=0. | spełnione |
| D7 node --test tools/*.test.mjs tools/i18n/*.test.mjs | tests 356, pass 356, fail 0 (ok. 14 s). | spełnione |
| D7 testy frontendu zmienionych narzędzi | testdata-gen: domyślnie pass 9 / skip 3; zewnętrznie pass 11 / skip 1 (battle-panels). check-frontend-ci-paths: 11/11. | spełnione |
| D7 mapa bramek | node --test tools/bramki-przed-push.test.mjs: pass 63, fail 0. | spełnione |
| D7 KOD-EN z --base | node tools/i18n/check-new-code-en.mjs --base 525a321574d84f10c7cab20baa1c4208eae16d1f: 0 trafień, 190 linii w zakresie, mode=error, rc=0. | spełnione |
| D7 git diff --check | git diff --check 525a321574d84f10c7cab20baa1c4208eae16d1f d5fc80b05: rc=0. | spełnione |
| Plan: cargo niepotrzebne | Cargo nie uruchamiano. | spełnione |
| Granice: bez zmian w gra/ i public/, bez push, PR, merge, uruchomienia Tauri i rerunów CI | git diff --stat względem bazy: brak plików w gra/, public/, src-tauri/src/gpu3d/. Nie uruchamiano natywnej aplikacji ani CI. | spełnione |
| Premisa dispatchu „Siedem generatorów” | W katalogu 8 gen-*.cjs; rejestr obejmuje wszystkie 8. | nota (premisa błędna, kod poprawny) |

## Rozstrzygnięcia zarzutów

1. ODDAL (wyjątek zaakceptowany, zakres nie poszerzony). Zarzut ma rację co do litery allowlisty: test wchodzi do CI sam, więc zmiana workflow nie spełnia warunku. D4 wymaga jednak działania generatorów three i Chromium w CI w tym jobie, co bez zmiany workflow nie nastąpi. Zmiana jest najmniejsza możliwa (jedna linia instalacji i jeden krok). Zweryfikowano: actionlint, working-directory joba, zgodność PLAYWRIGHT_DIR i CIV_THREE_DIR z katalogami instalacji, tryb zewnętrzny lokalnie 11 zielonych. Wpisane w BLOKADY pkt 1.

2. ODDAL (naprawa wykonana). skipReason (l. 152-158) zwraca dla excluded powód z rejestru, a ciało testu nie ma już ścieżki zaliczającej po existsSync (l. 161-170). Dowód: w trybie domyślnym „ok 7 ... # SKIP not run here, its input comes from a cargo test". Pozostała luka (zmiana gen-battle-panels.cjs bez testu node) wpisana w BLOKADY pkt 2.

3. ODDAL CZĘŚCIOWO. Przyjęte: webPin dodany do gen-battle-mouse i gen-key-layouts (rejestr). Zweryfikowano mutacją M5 (czerwony test 3) i M4. Stałe skopiowane w gen-battle-mouse.cjs zgadzają się z git show 07d2fbd72:gra/src/battle/battleScene.ts: L755 TILE_S=1.0; L3440 *0.92; L3442 *0.07; L3443 *1.65; L10788 *0.18; L10797 exp(deltaY*0.0012); L10837 *0.28; L10857-10858 camDist*1.2/h i stepPx=14. Odrzucone: dpr w gen-map3d-input.cjs:12 (`const dpr = 1.5`) jest argumentem wywołania toWindowInput (l. 58), a nie kopią wartości weba; web czyta window.devicePixelRatio w runtime (battleScene.ts:3414 @07d2fbd72), więc nie ma czego pinować. Luka (stałe kopii nie są porównywane z pinem bajt po bajcie) zapisana w BLOKADY pkt 3 i w polu about rejestru. Pełne domknięcie strażnikiem git show to decyzja zakresu właściciela, nie warunek tego runu.

4. ODDAL WARUNKOWO. FC nie czyta katalogu raportów, więc treści odpowiedzi (linia RUNDY w 10-operator-r1.md) nie zweryfikowano. Przyjęto ją na słowo pod warunkiem kontroli orkiestratora z pkt NASTĘPNY KROK (a).

5. ODDAL (odrzucenie zaakceptowane). Powtórka testu kosztuje ok. 1,4 s. Zawężenie przez --test-name-pattern wyłączyłoby po cichu nowe generatory three/browser z CI. Bez zmiany.

## Werdykt

PASS-WITH-NOTES, defenseNeeded=false. W kodzie testu, rejestrze, workflow i mapie bramek nie znaleziono defektu. Wszystkie zmierzone kryteria są spełnione. Trzy luki (BLOKADY pkt 2-3, zakres pkt 1) są zawężone i zapisane. Nie wymagają poprawki przed integracją. Punkty 4-5 w BLOKADY to niezweryfikowane tutaj treści raportów oraz kontrole CI-only, które orkiestrator sprawdza przed integracją.
