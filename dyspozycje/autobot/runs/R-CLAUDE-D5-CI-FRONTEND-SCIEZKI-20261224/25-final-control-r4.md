> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 25-final-control-r4 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
RUNDA: 4/5 (Final Control r4). Po FAIL zostaje runda 5/5; po niej LIMIT-5-EXCEEDED.
GOAL: zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test to pilnuje (zlecenie + dopisek r4: uproszczenie strażnika).
STAN: 19199801a1808d0184769585e41709854b676ca5 (claude-wip/d5-frontend-sciezki), detached worktree w scratchpad, usunięty po pomiarze.
ZMIANY/COMMIT: FC niczego nie zmieniło w repo i nie commitowało. Jedyny zapis: ten raport. Zmiany tematu względem dddb61c1b (9 plików, wszystkie w allowliście r4): .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/check-frontend-ci-paths{.mjs,.test.mjs,.probe.mjs,.probe-hooks.mjs}; check-frontend-ci-paths.exceptions.json (usunięty); tools/bramki-przed-push.map.json; runs/.../22-operator-r4.md, 24-obrona-r4.md. Brak zmian w gra/. `git diff --check dddb61c1b HEAD`: rc 0.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty (numer = numer zarzutu)

1. NAPRAW (potwierdzone). Zastępowanie NODE_OPTIONS usunięte. `grep -cE '^\s+NODE_OPTIONS:'`: 9 na 5c88ba20c, 0 na HEAD. Krok startu logu stoi za `npm ci` (wf. l. 84–90), zapis przez GITHUB_ENV z `${NODE_OPTIONS:+...}`. Ambient `--use-openssl-ca --max-old-space-size=8192` + probe: `src/main.newgame-error.test.mjs` 21/21, pass 21, fail 0. Korekta BLOKADY 2 w 22-operator-r4.md:99 nie była sprawdzana (katalog raportów poza zakresem FC). Od strony kodu jej teza jest już prawdziwa, bo poprawka jest w 806767f8b.
2. NAPRAW (przeliczenie potwierdzone). Metoda: first-parent, 100 ostatnich commitów, `git diff --name-only --no-renames c^ c`, `globToRegExp` ze skryptu, paths z revów. Tip c6906a4c3: baza 290eb9f81 = 23, r3 8edacf5f9 = 34, r4 19199801a = 36 (+13 względem bazy: 9 tylko przez .github/workflows/**, 2 tylko gpu3d, 2 mieszane, 0 tylko przez inne wzorce; +2 względem r3, oba gpu3d). Tip d86cc2de0 (aktualny origin wip): 22 / 33 / 35. Commit 8e1077256 jest w historii d86cc2de0, ale nie w oknie 100 first-parent żadnego z tipów. Teza „przed 37, po 40, trzy gpu3d” jest błędna. Czy plik 22-operator-r4.md:47 został sprostowany, nie sprawdzono (katalog raportów nie był czytany). Korekta w 24 jest zgodna z pomiarem.
3. NAPRAW (wykonane; patrz N3 co do sformułowania). check-frontend-ci-paths.mjs:64–67 ma komentarz z uzasadnieniem pominięcia przodków, a :70–73 opisuje nieistniejące ścieżki jako znane ograniczenie. Testy „file below ancestor” i „absent path … lookup” są w check-frontend-ci-paths.test.mjs (11/11 w pełnym kroku).

## 2. Nowe ustalenia FC

N1 — WADA (ważne). Moduł hooków probe'a (`register(...)` w check-frontend-ci-paths.probe.mjs:40 i cały plik check-frontend-ci-paths.probe-hooks.mjs) powoduje przerywane czerwienie `src/main.mapState.test.mjs:554` („each gesture on the map closes the open army list exactly when the web does”, asercja `get_city_panel` vs `create_session, render_session`). Pomiary:
- pełny krok „Testy” z probe (hooks + fs): przebiegi 1, timing on-1, on-2 czerwone, on-3 zielony (3 z 4);
- pełny krok bez probe: 0 z 3 czerwonych (timing off-1..3, 713/713);
- pełny krok z probe bez hooków (tylko łatki fs): 0 z 1 czerwonych, 713/713;
- równoległy mini-eksperyment (4 kopie main.mapState.test.mjs, 2 powtórzenia): hooki 6 z 8 czerwonych; bez probe 0 z 8; fs-only 0 z 8.
Prawdopodobny mechanizm (niepotwierdzony): hooki rozwiązywania ESM działają poza głównym wątkiem, więc `await import(main.js)` (main.mapState.test.mjs:243) jest wolniejszy, a start gry nie kończy się przed oknem `wait(40)` z `callsOf` (l. 196–200). Hooki pojawiły się w r3 (8edacf5f9 też ma `register`), więc ta wada prawdopodobnie była już w CI r3. r4 rozszerza probe na wszystkie kroki node i zostawia wadę.
Pokrycie: po wyłączeniu hooków zbiór odczytów repo w pełnym kroku „Testy” jest identyczny (2518 wspólnych wpisów, 0 różnic), checker na logu fs-only: 84 pliki, 0 nieobjętych, rc 0. Statyczne importy ESM z plików node poza frontend-v2 nie występują (skan 576 plików: 4 trafienia to ciągi testowe w check-no-logic-imports.mjs, 7 to importy .ts bundlowane przez esbuild, których hooki i tak nie widzą; ten ostatni przypadek pokrywa `rust-port/engine/data/**`).

N2 — FAŁSZYWA TEZA (do poprawy). .github/workflows/frontend-v2.yml:7 mówi: „gra/src is probed but absent”. `git ls-files gra/src` daje 889 plików, więc gra/src nie jest nieobecne. W zmierzonych krokach nie ma żadnego wpisu gra/src w logu probe. Kroki przeglądarkowe (harness:mapa-duza, harness:newgame) nie były mierzone, więc „probed” nie jest potwierdzone. Realny odczyt z dysku to gra/data/ui-params.json (testy cityPick, main.cityPanel, main.mapState oraz mutate-i18n-panels.mjs przez cpSync). Zachowanie jest poprawne, bo gra/** pokrywa odczyt. Zarzut dotyczy uzasadnienia, które r4 pkt 4 wymaga osobno. W pomiarze gra/** nie dodaje uruchomień w 100 commitach wip (kategoria „inne” = 0). Sugerowany tekst: „gra/**: gra/data/ui-params.json czytają z dysku testy (cityPick, main.cityPanel, main.mapState) i mutate-i18n-panels.mjs (cpSync); gra/src nie jest czytany z drzewa roboczego (web przez git show/archive z pinu); gra/** zostaje, bo koszt w 100 commitach wip wynosi 0” albo zawężenie do gra/data/**.

N3 — NIT. check-frontend-ci-paths.mjs:65 zdanie „Node does not read a directory's content this way” nie jest ścisłe: readdirSync na przodku czyta nazwy wpisów. Poprawniej: „listing katalogu przodka nie jest liczony; odczyty plików pod przodkiem są liczone; zmiana nazw wpisów w przodku nie uruchamia workflow (znane ograniczenie)”.

N4 — UWAGA (miękka). Cel r4 pkt 1 „rząd 250 linii razem z testami” jest przekroczony: 118 (checker) + 41 (probe) + 25 (hooks) + 158 (test) = 342. Po usunięciu hooków (N1) będzie 317. Nie blokuje, do decyzji orkiestratora.

## 3. Kryteria końca K1 (dispatch F1–F6, zlecenie r4 pkt 1–7, reguła przeciw samooszukiwaniu)

Pomiary na 19199801a. Kroki zmierzone: pobranie pinów (git fetch, 5 obiektów + gra/src/ui/newGameFlow.ts), Testy (node --test, 78 plików, 713 testów), npm run check, harness:i18n, typecheck:harness, harness:i18n:mutate, harness:newgame-rust-path, typecheck. Probe włączony we wszystkich tych krokach.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| F1 paths push = pull_request | parseTriggerPaths na 19199801a: 15 = 15, identyczne | spełnione |
| F1 paths obejmują każdy odczyt | probe, wszystkie zmierzone kroki: 220 plików repo spoza frontend-v2; `node tools/check-frontend-ci-paths.mjs --dynamic <log>`: 0 nieobjętych, rc 0 | spełnione (dla zmierzonych kroków) |
| F1 testdata/** w całości | wpis `src-tauri/src/gpu3d/**` obejmuje testdata | spełnione |
| F1 rust-port/engine/data: wybór i skutek | wybrano `rust-port/engine/data/**` (odczyty: civs, ui-params, terrain-improvements, units, derived/ulepszenia-reguly). Liczba uruchomień w 100 commitach wip (c6906a4c3): baza 23, r3 34, r4 36; wyłącznie przez wpis katalogowy: 0 | spełnione |
| F2 test czerwieni przy odczycie spoza paths | mutant b (test czyta docs/decyzje/R-PROC-AUTOBOT.md): rc=1, komunikat nazywa plik, czytającego i linię do paths | spełnione |
| F2 ścieżki budowane typowo | mutant e (path.join ze zmiennej: gra/data w paths i plik w frontend-v2): rc=0 bez wpisów. `new URL` nie sprawdzany osobno | częściowo |
| F2 ścieżka nierozstrzygalna | nieistniejące ścieżki pominięte jako wyjątek z powodem w skrypcie (l. 70–73) i w teście „absent path” | spełnione (wyjątek jawny, nie cichy) |
| F2 zero odczytów = czerwień | pusty log: rc=1 „no reads outside frontend-v2 recorded”; brak logu: rc=1 | spełnione |
| F3 usunięcie gpu3d z paths czerwieni | checkWorkflow na realnym pliku bez wpisu `src-tauri/src/gpu3d/**`: 43 błędy | spełnione |
| F3 nowy odczyt spoza paths czerwieni | mutant b: rc=1 | spełnione |
| F3 różnica push/PR czerwieni | usunięty jeden wpis z push: błąd „paths of push and pull_request differ” | spełnione |
| F4 test w istniejącym kroku, bez pobierań | test w kroku „Testy frontend-v2” (find + node --test), bez dodatkowych pobrań; strażnik i probe w `src-tauri/frontend-v2/**` (w paths) | spełnione |
| F5 mapa bramek zgodna | wzorce wpisu frontend-v2 w tools/bramki-przed-push.map.json = 15 wpisów push workflow, identycznie; `node --test tools/bramki-przed-push.test.mjs`: 46/46 | spełnione |
| F6 przebieg CI po pushu | wymaga push i CI, nie mierzalne tutaj | NIE WYKONANO (wymienione osobno) |
| R4-1 usunięcie skanera, wyjątków i ich testów | exceptions.json usunięty (−2752 linii), skaner 940 → 118 linii, wyjątki tylko jako reguła w skrypcie | spełnione |
| R4-1 cel ok. 250 linii | 342 linie (N4) | niespełnione (miękkie) |
| R4-2 jeden log, wszystkie kroki node, krok końcowy if: always() | start po npm ci (wf. l. 84–90), krok końcowy `if: always()` (l. 198–202); objęte: Testy, check, i18n, typecheck:harness, mutate, rust-path, typecheck. Nie objęte pomiarem: harness:mapa-duza, harness:newgame | spełnione (struktura) / częściowo (pomiar) |
| R4-2 odczyty spoza node | strace -f na npm run check, harness:newgame-rust-path, typecheck: 60 plików repo spoza frontend-v2 (bez .git i node_modules), wszystkie w logu probe. Ograniczenie opisane w probe.mjs:3 | spełnione dla 3 z 9 kroków |
| R4-3 komunikat błędu | wynik mutanta b: plik, skrypt, gotowa linia dla paths | spełnione |
| R4-4 katalogi zamiast list, uzasadnienie gra/** | katalogi: .github/workflows/**, gra/**, src-tauri/src/gpu3d/**, locales/**, rust-port/engine/data/**; uzasadnienie gra/** w wf. l. 7 jest fałszywe (N2) | niespełnione (gra/**) |
| R4-5 mutacje F3 + odporność | a, b, c, e jak wyżej; nowy test z odczytem wewnątrz frontend-v2 nie wymaga wpisu (e) | spełnione |
| R4-6 mapa i jej test zgodne; env w krokach dozwolone | j.w. (F5); wf. nie ma step-level NODE_OPTIONS | spełnione |
| R4-7 narzut czasu kroku testów < 10% | przemiennie 3 + 3, user CPU: średnia off 276,1 s, on 294,4 s (+6,6%); mediana 287,3 vs 284,2 (−1,1%). Wall nie nadaje się do porównania (obciążenie maszyny od innych tematów: 121–363 s) | spełnione co do narzutu (hooki: patrz N1) |
| Reguła: strażnik nie przepuszcza pustego pomiaru | pusty log → rc=1 (F2) | spełnione |
| Gate: node --test pełnego kroku Testy | probe on: 3 z 4 przebiegów z 1 fail (N1); probe off: 713/713 (3 z 3); fs-only: 713/713 | niespełnione (N1) |

Bramki z dispatchu:
- actionlint dla wszystkich workflow: rc 0.
- tools/cargo-locked-check.mjs: rc 0 (workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0).
- tools/i18n/check-new-code-en.mjs --mode error: 0 trafień, 265 linii, rc 0. Test tools/i18n/check-new-code-en.test.mjs: 60/60.
- git diff --check dddb61c1b HEAD: rc 0.
- npm run check: rc 0. npm run typecheck: rc 0. npm run typecheck:harness: rc 0. harness:i18n: rc 0. harness:i18n:mutate: rc 0 (145 s). harness:newgame-rust-path: rc 0.
- cargo: nie uruchamiany, bo nie ma zmian w Rust.

Nie zmierzone (z powodem):
- harness:mapa-duza i harness:newgame: brak Playwright i Chromium w sandboxie (pw-tool nie zainstalowany). Ich odczyty nie są w logu, więc pokrycie kroków przeglądarkowych jest niezweryfikowane (dotyczy też tezy o gra/src z N2).
- F6 i wynik CI po pushu: poza zakresem tutaj.
- Pełny strace: tylko 3 z 9 kroków.
- Raporty w runs/ (22, 24) nie były czytane zgodnie z dispatchem; sprawdzono tylko cytowane tezy.

## 4. Obserwacja ogólna

Przyczyna N1 leży w probe, nie w teście. Probe zmienia czas ładowania modułów, a test ma okno 40 ms. Usunięcie hooków nie zmienia zbioru pomiarów (pkt 2 wyżej). Przed kolejną rundą trzeba mieć powtórzone pomiary po poprawce.

## 5. Poprawki wymagane w rundzie 5/5 (Obrona)

1. N1 (ważne): usunąć `register(...)` z check-frontend-ci-paths.probe.mjs:40 oraz plik check-frontend-ci-paths.probe-hooks.mjs; zaktualizować komentarz probe.mjs:1–3 (bez ESM hooków; ograniczenie: odczyty przez loader ESM i procesy nie-node nie są widziane). Potem dowód: mapState ×4 równolegle ×2 z probe: 0 czerwonych; pełny krok Testy z probe ×2: 0 czerwonych; checker na logu: 0 nieobjętych.
2. N2 (fałszywa teza): poprawić komentarz w .github/workflows/frontend-v2.yml:7 wg sugestii w N2 albo zawęzić gra/** do gra/data/**. Nie wolno zostawić „probed but absent”, dopóki nie zmierzono kroków przeglądarkowych.
3. N3 (nit): poprawić zdanie w check-frontend-ci-paths.mjs:65.
4. N4 (miękkie, do decyzji): akceptować 317–342 linie czy skrócić test.

NASTĘPNY KROK: Obrona r5/5 (ostatnia runda) z poprawkami 1–2 (3 i 4 opcjonalnie), potem FC r5/5 z powtórzeniem pomiarów N1 i N2. Po FAIL w r5 wynik to LIMIT-5-EXCEEDED.
DEPLOY/PUSH: NIE WYKONANO
