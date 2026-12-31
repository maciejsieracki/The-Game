# 22-operator-r4 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku, który czytają kroki frontend-v2.yml, uruchamia ten workflow, a test pilnuje tego na przyszłość (dopisek działu D5 r4: skaner statyczny i plik wyjątków usunięte, zostaje pomiar w czasie działania i mały skrypt porównujący z paths).
PUNKT STARTOWY: dddb61c1ba01b720fb8b5e435756eb37a54a49e3 (wip 8f365db53 dołączony).
RUNDA: 4/5

## ZMIANY/COMMIT

Commit w worktree tematu (gałąź claude-wip/d5-frontend-sciezki), bez push, merge, PR i deployu. SHA podaje pole `commit` wyniku (raport nie może zawierać własnego SHA).

Allowlista (`git add` konkretnych plików, bez `-A`):
- `.github/workflows/frontend-v2.yml`: `paths` od nowa z pomiaru (push = pull_request), krok startowy logu, zmienne probe na 8 krokach node, końcowy krok `Check the reads of the node steps against paths` (`if: always()`), usunięty stary krok `Check test reads against paths (dynamic probe log)`.
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs`: przepisany na mały strażnik działający wyłącznie na logu probe (bez skanera statycznego), 110 linii.
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs` i `...probe-hooks.mjs`: probe zapisuje `<ścieżka>\t<główny skrypt>`; obejmuje wywołania sync fs, ładowanie CommonJS (`Module._extensions`) i rozwiązywanie modułów ESM (hook `resolve`).
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 8 testów (fixture w katalogu tymczasowym, bez przypinania liczb).
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.exceptions.json`: usunięty (2752 linie).
- `tools/bramki-przed-push.map.json`: reguła paths frontend-v2.yml (wzorce = nowe paths), opisy strażnika i rozbieżności (ten sam wzorzec `node tools/check-frontend-ci-paths.mjs --dynamic`).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/22-operator-r4.md`: ten raport.

Linie strażnika razem z testami i probe: 110 (strażnik) + 127 (test) + 41 (probe) + 25 (hooks) = **303** (cel 250 nieosiągnięty o 53 linie; usunięto 892 + 742 + 2752 linie skanera, testów skanera i wyjątków).

Uwaga o trailerach: commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`, zgodnie z atrybucją systemową. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; ta różnica jest świadoma.

## POMIAR (punkt 2 dopisku)

Pomiar w czasie działania: replay kroków node z workflow w worktree (`npm ci` wykonane; probe z `NODE_OPTIONS`/`CI_PATHS_PROBE_LOG`), 9 kroków: testy `node --test` (78 plików *.test.mjs, 711 testów), `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `harness:newgame-rust-path` (pin-dir z edb8fb56), `typecheck`, `harness:mapa-duza` i `harness:newgame` (Chromium z /opt/pw-browsers). Wszystkie 9 kroków rc=0 na końcowym kodzie (ostatni przebieg `final4`), z wyjątkiem flake'a testu opisanego w BLOKADACH.

Wynik pomiaru (końcowy log, 220 istniejących plików repo poza frontend-v2):

| katalog | pliki | czyta (skrypty) | w paths przed | w paths po |
|---|---|---|---|---|
| rust-port/engine/data | 108 | 11 skryptów (testy, tsc) | `rust-port/engine/data/**` | bez zmiany |
| src-tauri/src/gpu3d (cały katalog) | 43 | `tools/dom-harness/mutate-i18n-panels.mjs` (cpSync całego katalogu) | tylko `testdata/**` | `src-tauri/src/gpu3d/**` |
| locales/en, locales/pl | 47 | wiele testów | `locales/**` | bez zmiany |
| .github/workflows (12 plików) | 12 | `tools/check-dom-harness-ci.test.mjs`, `tools/check-frontend-ci-paths.test.mjs` | 12 plików osobno | `.github/workflows/**` |
| dyspozycje/autobot/runs/... | 7 | `tools/dom-harness/verify-*-copies.mjs`, `run-k01a.mjs` | 7 plików osobno | bez zmiany (te same 7 plików) |
| rust-port/view-model/src | 2 | `src/controller/diploList.test.mjs`, `turnEvents.test.mjs` | 2 pliki | bez zmiany |
| gra/data/ui-params.json | 1 | 4 skrypty | `gra/**` | `gra/**` (uzasadnienie niżej) |

Uzasadnienie `gra/**`: z dysku czytany jest tylko `gra/data/ui-params.json`; pozostałe ścieżki `gra/src/...` są sondowane i nie istnieją w drzewie. Odczyty web przez `git show <pin>:` nie liczą się. Zostawiono `gra/**` jako konserwatywny wybór; zawężenie do jednego pliku jest możliwe, ale nie wykonane.

Odczyty nie z node: w ramach jednego strace kroku testów (strace `-f -e trace=file`, 290 s) wykryto 86 ścieżek repo poza frontend-v2. Probe nie zobaczył 11: katalogi-przodkowie (`src-tauri`, `src-tauri/.git`, `rust-port`, `rust-port/engine`), listingi `locales/`, oraz dwa odczyty CJS `rust-port/engine/data/buildings.json` i `e-start-params.json`. Te dwa są w `rust-port/engine/data/**`. Luka CJS została zamknięta wrapperem `Module._extensions`, sprawdzonym mutacją M5 i przebiegiem `final4`. Strace nie powtórzono po tej zmianie i nie wykonano go dla kroków harness (esbuild, Chromium); git nie został sprawdzony poza pinami.

Liczba commitów z ostatnich 100 (first-parent, gałąź `rust-port-wip/civ3-claude-20261220`), które uruchomiłyby workflow: **przed 23, po 36** na tipie c6906a4c3 (+13: 9 tylko przez `.github/workflows/**`, 2 tylko przez `src-tauri/src/gpu3d/*.rs` (89503c1c8, b40cf0f4c), 2 mieszane (63f633d5b, fd0740bcd)). **Korekta r5** (`26-operator-r5.md`): zdanie „przed 37, po 40, wszystkie trzy gpu3d (…8e1077256)” było błędne; 8e1077256 nie należy do 100 pierwszych rodziców żadnego z tipów. Na tipie 2e7a11f60 (stan z fetchu r5) wynik to 21 → 34.

## PUNKTY DOPISKU RUNDY 4

1. Skaner statyczny, plik wyjątków i testy skanera usunięte. Zostały: probe (3 pliki), mały skrypt porównujący (`check-frontend-ci-paths.mjs --dynamic`), test. Rząd 303 linie (cel 250 nieosiągnięty, opisany wyżej).
2. Probe obejmuje wszystkie kroki node jednym logiem: `Start the read log of the node steps` (touch przed `npm ci`), zmienne `NODE_OPTIONS`/`CI_PATHS_PROBE_LOG` w krokach Testy, `npm run check`, harness i18n, typecheck harness, mutacje i18n, harness Rust path, typecheck, mapa-duza, newgame. Porównanie w ostatnim kroku `if: always()`. Dla nieznanych odczytów spoza node: patrz pomiar (strace jednego kroku).
3. Komunikat błędu: `read outside paths: <plik> (read by <główny skrypt>); add to paths of .github/workflows/frontend-v2.yml: "<linia>"`; dla katalogu linia to `<katalog>/**`.
4. `paths` od nowa z pomiaru (tabela wyżej): 26 wpisów -> 15 wpisów; katalogi zamiast list tam, gdzie krok czyta cały katalog.
5. F3 (mutacje na prawdziwym repo, przywracanie kopią pliku, wynik poniżej).
6. Mapa bramek: reguła paths zgodna z nowymi wzorcami; `tools/bramki-przed-push.test.mjs` 46/46 pass; gate `frontend-ci-sciezki-testy` (node --test strażnika) wybierany dla każdego wpisu paths.
7. Narzut czasu: patrz tabela niżej (alternująco, 3 + 3).

## MUTACJE (F3) — `mutate.sh` na końcowym logu `final3`/`final4`

| przypadek | wynik | rc |
|---|---|---|
| base: końcowy log vs paths | 220 odczytów, 0 niepokrytych | 0 |
| M1: usunięcie `src-tauri/src/gpu3d/**` z push i pull_request (listy równe) | 43 niepokryte, czerwono | 1 |
| M2: usunięcie tego wpisu tylko z push | komunikat "paths of push and pull_request differ" + 43 niepokryte | 1 |
| M3: nowy test frontendu czyta `AUTOBOT.md` (poza paths) | "read outside paths: AUTOBOT.md (read by src/zz-mutation-outside.test.mjs)" | 1 |
| M4: nowy test buduje ścieżki ze zmiennych: w frontend-v2 i w `locales/` | 47 odczytów w locales (pokryte), 0 niepokrytych | 0 |
| M5: nowy test `require` JSON poza paths (CJS) | "read outside paths: rust-port/renderer/assets/badge/civ-icon-map.json" | 1 |

Testy tymczasowe usunięte; po mutacjach `cmp` z kopią potwierdził przywrócenie workflow. `git status` po teście: tylko 7 zaplanowanych plików.

## TESTY I BRAMKI

- `node --test tools/check-frontend-ci-paths.test.mjs`: 8/8 pass.
- `node --test tools/bramki-przed-push.test.mjs` (repo root): 46/46 pass.
- Replay kroków node (`final4`): testy 711 (710 pass, 0 fail w tym przebiegu), `npm run check` rc=0, `harness:i18n` rc=0, `typecheck:harness` rc=0, `harness:i18n:mutate` rc=0, `harness:newgame-rust-path` rc=0, `npm run typecheck` rc=0, `harness:mapa-duza` rc=0, `harness:newgame` rc=0.
- Guard na końcowym logu `final4`: `check-frontend-ci-paths: ok` (220 odczytów, 0 niepokrytych).
- `actionlint -no-color` (cały .github/workflows): rc=0.
- `tools/cargo-locked-check.mjs`: naruszeń=0, rc=0.
- `git diff --cached --check`: rc=0.
- `tools/i18n/check-new-code-en.mjs`: uruchomiony po commicie (base dddb61c1b), wynik w StructuredOutput/summary.
- Cargo nie był uruchamiany; katalog `.target` nie powstał.
- `npm ci` wykonane w `src-tauri/frontend-v2` worktree (node_modules ignorowane przez git).

## NARZUT CZASU (punkt 7)

Krok Testy, 3 przebiegi każdego wariantu, naprzemiennie, te same pliki i ten sam ambientowy `NODE_OPTIONS`; host współdzielony z innymi tematami (duży rozrzut):

| wariant | real s (3 przebiegi) | średnia real | user+sys s (średnia) | fail |
|---|---|---|---|---|
| plain | 135.4 / 181.2 / 161.1 | 159.2 | 300.0 | 0 |
| probe | 149.4 / 158.4 / 116.2 | 141.3 | 306.1 | 1 (mapState w run 2) |

Różnica CPU (user+sys): +2,0%, w szumie. Różnica real nie dowodzi narzutu (średnio probe szybszy). Cel <10% spełniony.

## BLOKADY I OGRANICZENIA

1. Flake istniejącego testu `src/main.mapState.test.mjs` "each gesture on the map closes the open army list exactly when the web does": w pełnym kroku Testy failował w 2 z 6 przebiegów z probe (final3, overhead probe 2) i w 0 z 4 przebiegów plain (run0, overhead plain 1-3). Test używa stałego okna `wait(40)` w `callsOf`; sam przebieg testu przechodzi 2/2 plain i 2/2 probe. Mechanizm nie został ustalony. Test jest poza allowlistą, nie zmieniano go. Decyzja dla Final Control: czy akceptować, czy osobny temat naprawy flake'a (np. zamiana okna czasowego na oczekiwanie na zdarzenie).
2. `NODE_OPTIONS` w kroku Testy (i w pozostałych krokach probe) zastępuje wartość środowiska, a nie ją dopisuje. W tym sandboxie środowisko ustawia `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`; po zastąpieniu domyślny limit sterty to 2 GB i `src/main.newgame-error.test.mjs` kończył się OOM (5 przebiegów z zastąpieniem). Replay i pomiar narzutu dopisują ambientowy `NODE_OPTIONS` (`${NODE_OPTIONS:-} --import=...`), co usuwa błąd. **Korekta r5:** to zdanie dotyczyło tylko replayu; workflow w commicie 5c88ba20c nadal zastępował `NODE_OPTIONS` w 9 krokach node. Dopisywanie przez `$GITHUB_ENV` jest w 806767f8b (weryfikacja: `26-operator-r5.md`). Na runnerze GitHub nie sprawdzono, czy `NODE_OPTIONS` jest ustawione; jeśli tak, workflow trzeba zmienić na dopisywanie (w `run:`).
3. Strace: jeden krok (testy) przeanalizowany przed poprawką CJS; kroki harness nie.
4. F6 (przebieg CI po pushu): NIE WYKONANO (brak pushu, zgodnie z dispatchem).

## NASTĘPNY KROK

Evaluator r4 (ten sam ID, ta sama gałąź). Pliki do przeglądu: `.github/workflows/frontend-v2.yml`, cztery pliki strażnika w `src-tauri/frontend-v2/tools/`, `tools/bramki-przed-push.map.json`, ten raport. Decyzja Final Control dotyczy flake'a mapState (BLOKADA 1) i przekroczenia 250 linii.

RUNDY: 4/5 (po r4 pozostaje 1 runda).

DEPLOY/PUSH: NIE WYKONANO
