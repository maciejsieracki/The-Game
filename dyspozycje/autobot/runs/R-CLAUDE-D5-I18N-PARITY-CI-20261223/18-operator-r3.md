# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Operator · runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: commit na gałęzi `claude-wip/d5-parity-ci` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-parity-ci`, parent b761c2549). Allowlista tej rundy: tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/18-operator-r3.md` (nowy plik). Kod (`.github/workflows/frontend-v2.yml`, treści testów, `src-tauri/frontend-v2/package.json`, `tools/`, `locales/`, `gra/`): bez zmian. SHA: pole `commit` wyniku. `14-operator-r2.md` zostaje bez zmian jako historia rundy 2; poprawiona treść jest w tym pliku. Nieśledzone `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` nie wchodzą do commita.

## Poprawki wg ustaleń Final Control r1

### 1. K4, kandydaci z korzenia `tools/` (ustalenie 1) — NAPRAWIONE

- `tools/clean-test-binaries.test.sh` jest w sekcji kandydatów raportu r2 (`14-operator-r2.md`, pierwszy punkt listy), ale bez wyniku lokalnego. Dowód braku odwołań w r2 był wadliwy: polecenie `grep ... package.json` wskazywało root `package.json`, którego w repo nie ma, więc rc=2 oznaczało błąd ścieżki, a nie brak trafień.
- Poprawny dowód braku odwołań (ta runda):
  - `grep -rn "clean-test-binaries" .github src-tauri/frontend-v2/package.json` → rc=1, 0 trafień;
  - `git grep -n clean-test-binaries HEAD -- . ':!dyspozycje'` → trafienia tylko w `tools/clean-test-binaries.sh` i w `tools/clean-test-binaries.test.sh` (samo narzędzie i jego test).
- Wynik lokalny (`bash tools/clean-test-binaries.test.sh`, tryb testów bez `--mutations`): `== wynik: 85 ok, 0 FAIL, 0 SKIP`, rc=0; wall 14,1 s, user 6,6 s, sys 1,1 s. Pomiar na maszynie współdzielonej (load average ok. 6 na 4 rdzeniach). Tryb `--mutations` nie był uruchamiany w tej rundzie.
- Kandydat dopisany w sekcji „Kandydaci poza workflow” z tym wynikiem (zob. niżej).
- `tools/cargo-locked-check.test.mjs` nie jest kandydatem: uruchamia go `.github/workflows/cargo-locked.yml:45` (`node --test tools/cargo-locked-check.test.mjs`), strażnik na repo `cargo-locked.yml:48`. Potwierdzone w tej rundzie przez `git show HEAD:.github/workflows/cargo-locked.yml | sed -n '45p;48p'`.
- Status K4: spełnione (kandydat i wynik lokalny w raporcie). Zmiana dotyczy wyłącznie raportu, kod bez zmian.

### 2. K5, czas joba (ustalenie 2) — POPRAWIONE

Poprzedni szacunek „około 5 min” pominął pobranie pinów. Poniżej składniki szacunku, każdy z podanym źródłem. To jest szacunek, nie pomiar na runnerze GitHub.

| Składnik | Źródło | Wall | CPU (user + sys) |
|---|---|---|---|
| Baza joba przed zmianą | dispatch, nie mierzona w tej rundzie | 3,5 min | n/d |
| Pobranie pinów: 4 × `git fetch --no-tags --depth=1 origin <pin>` + `cat-file -e` | pomiar tej rundy na płytkim klonie (`/tmp/claude-0/s/978716030049/scratchpad/shallow-d5-r3`, bez katalogów kontenera); Final Control r1 zmierzył 97,8 s wall / 31,6 s user | 99,4 s, czyli ok. 1,7 min | 26,4 + 5,2 = 31,6 s |
| Nowy krok testów (find + `node --test`, 38 plików, 280 testów) | Ewaluator r2 49,7 s; Obrona r2 65,8 s; Final Control r1 71,2 s; przyjęto ok. 1,2 min (wartość Final Control, nie odejmuję czasu usuniętych kroków) | ok. 1,2 min | 55–57 s |
| `npm run check` z czterema pinami | Ewaluator r2 18,4 s; Obrona r2 17,5 s; przyjęto ok. 0,5 min | ok. 0,5 min | 15–17 s |

Suma: 3,5 + 1,7 + 1,2 + 0,5 = 6,9 min, czyli **około 6–7 min**, poniżej limitu 15 min (`timeout-minutes: 15`, `.github/workflows/frontend-v2.yml:42`).

Obciążenie maszyny podczas pomiaru pinów: load average 6,1 (1 min), 8,6 (5 min), 8,9 (15 min) na 4 rdzeniach; inne tematy działały równolegle. Czasy należy traktować jako porównywalne tylko w tych warunkach.

Scenariusz pesymistyczny: Final Control r1 zanotował pobranie pinów 504 s wall przez proxy w swojej sandboxie. Przy tej wartości suma wyniesie ok. 13,6 min (3,5 + 8,4 + 1,2 + 0,5), nadal poniżej 15 min, ale z małym zapasem. Pobranie pinów jest więc głównym ryzykiem czasowym; realny czas da dopiero przebieg na runnerze po pushu (K6, po stronie działu).

Status K5: filtry paths obejmują pliki, od których testy zależą (bez zmian, zob. Ewaluator r2 i Final Control r1); czas w szacunku poniżej 15 min: spełnione z zastrzeżeniem, że to szacunek.

### 3. nit, poza tematem (ustalenie 3) — NIE ZMIENIANE

- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs:517` wypisuje `DELTA portDomUI3B sprawdzone ${pdDelta}/${pdB} (brak historii git — git fetch / pełny klon)`. Potwierdzone w tej rundzie. Komunikat sugeruje pełny klon, co jest sprzeczne z komentarzem `frontend-v2.yml:61–62` (depth 1 wystarcza, wymagany jest obiekt pinu).
- Plik jest poza allowlistą tego tematu i problem jest sprzed zmiany, więc nie zmieniany. Do osobnego tematu.

### 4. Warunek na przyszłość (ustalenie 4) — ZAPISANY, nie blokuje

Jeśli kandydat `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs --self-test` trafi do CI, filtr `paths` w `frontend-v2.yml` musi dostać `rust-port/renderer/**`, bo skrypt czyta `rust-port/renderer/src/` (`verify-repin-render3-scope.mjs:151–153`). Obecnie kandydat nie jest w CI, więc nic nie zmieniano.

### 5. Ograniczenie oceny (ustalenie 5) — PRZYJĘTE

Final Control nie czytał katalogu raportów. Ta runda zawiera wszystkie wyniki liczbowe w treści tego pliku, a nie tylko w odwołaniach do poprzednich raportów. Liczby z `14-operator-r2.md` i z raportów Ewaluatora r2 oraz Obrony r2 zostały powtórnie sprawdzone w repo tam, gdzie to było możliwe (np. numery linii workflow, liczba 38 plików, liczba 280 testów).

## Kandydaci poza workflow (K4, stan po rundzie 3)

- `tools/clean-test-binaries.test.sh` (korzeń `tools/`): test powłoki, tryb testów i tryb `--mutations`. Zero odwołań w `.github/` i w `src-tauri/frontend-v2/package.json` (grep rc=1). Wynik lokalny: `85 ok, 0 FAIL, 0 SKIP`, rc=0, 14,1 s wall / 6,6 s user. Kandydat do osobnego workflow.
- `src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs`: nie pasuje do globu `*.test.mjs`, nie wołany przez workflow (jedyne odwołanie: `src-tauri/frontend-v2/package.json:62`, skrypt `verify:repin-ui3d:self-test`). Poza K4, wpisany dla kompletności.
- `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs --self-test` (npm `verify:repin-render3:mutate`, `src-tauri/frontend-v2/package.json:49`): nie biegnie w żadnym workflow (brak trafień `render3` w `.github/`). Czyta `rust-port/renderer/src/`, ścieżka poza filtrem paths; przy dopisaniu do CI dodać `rust-port/renderer/**` (warunek z pkt 4). Pomiar lokalny z poprzedniej rundy: `self-test: 20/20`, rc=0, 3,1–3,3 s wall.
- `tools/cargo-locked-check.test.mjs`: NIE kandydat (uruchamia go `cargo-locked.yml:45`).

## Pomiar PRZED i PO (bez zmiany względem r2)

Stan bazy 7f9244c16: frontend CI uruchamiał 10 z 38 plików `*.test.mjs` (64 testy), w tym `tools/i18n-parity.test.mjs` nie biegł. Po zmianie krok find-based uruchamia 38 plików, 280 testów, 280 pass, 0 fail, 0 skipped. Root `tools/`: 18 testów w `cargo-locked.yml:45`, bez zmian. Liczby uruchamiane w CI: przed 82 (64 + 18), po 298 (280 + 18). Pełna tabela per plik jest w `14-operator-r2.md` i nie była zmieniana w tej rundzie.

## Gates tej rundy

Kod workflow nie zmienił się w tej rundzie. Ostatnia zmiana w `frontend-v2.yml` (komentarz, linie 61–62) była w `b761c2549`. Pełny krok testów i `npm run check` zmierzono i zaliczono w rundzie 2 (Ewaluator r2, Obrona r2) na tym samym układzie kroków. W tej rundzie wykonano bramki sprawdzające zmieniony raport i stan repo:

- `/usr/local/bin/actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `node tools/cargo-locked-check.mjs`: rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18 pass, 0 fail, 0 skipped, rc=0.
- `npm run typecheck` (w `src-tauri/frontend-v2`): rc=0.
- `bash tools/clean-test-binaries.test.sh`: 85 ok, 0 FAIL, 0 SKIP, rc=0.
- `git diff --check HEAD`: rc=0.
- Cargo: nie uruchamiano (brak zmian w kodzie Rust); `CARGO_TARGET_DIR` nie utworzono, nic do usunięcia.

## Atrybucja commita (rozbieżność z dispatchem)

Dispatch r3 wymaga trailera `Co-Authored-By: Claude <noreply@anthropic.com>`. Reguła atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Zastosowano regułę sesji, tak jak w commitach 3454f60e, 7e800645 i b761c2549. Dispatch nie ma pierwszeństwa nad regułą systemową. Decyzja orkiestratora, jeśli ma być inaczej.

## BLOKADY

Brak blokad technicznych. Pozycje do decyzji właściciela (nie blokują K1–K6):

1. **Automatyzacja pinów** (`.github/workflows/frontend-v2.yml:68–71`): cztery SHA na sztywno; manifesty `tools/repin-*` używają tych samych pinów. Nowy pin w manifeście bez dopisania w yml daje czerwień `NIE_ZMIERZONO`, nie cichy pass. Decyzja: ten temat czy follow-up.
2. **Luka w `verify-repin-ui3-copies.test.mjs`**: test przechodzi 21/21 bez obiektu `dde5e903` (bramka DELTA portDomUI3B); pokrywa ją `npm run check` w CI. Naprawa wymaga zmiany treści testu zamrożonej w dispatchu i pliku poza allowlistą. Decyzja: odmrozić w tym temacie czy w osobnym.
3. **Pobranie pinów jako ryzyko czasu** (K5): 99,4 s w tej rundzie, 504 s w sandboxie Final Control r1. Realny czas na runnerze poznać dopiero po pushu (K6).
4. **Atrybucja commita** (zob. wyżej): decyzja orkiestratora.
5. **Nit `verify-repin-ui3-copies.mjs:517`** (zob. pkt 3 poprawek): osobny temat.

K6 (przebieg CI na gałęzi) NIE WYKONANO: po stronie działu, bez pushu.

RUNDY: 3/5
NASTĘPNY KROK: Obrona r3 i Final Control r3 (ten sam ID, nowy commit, sprawdzany tylko zmieniony raport; K4 i K5 wg pkt 1–2). Potem integracja orkiestratora. Push i rerun CI wyłącznie przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO
