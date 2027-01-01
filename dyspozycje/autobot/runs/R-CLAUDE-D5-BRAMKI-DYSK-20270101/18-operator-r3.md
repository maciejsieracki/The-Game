# 18-operator-r3 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików (K1-K3 z 00-dispatch.md).
BAZA: 8169b5f0f6262c7afaf6280d424fcf587de79fec (dispatch); HEAD gałęzi claude-wip/d5-bdsk przed tą rundą: 341215ae225398568478e9fe3d023e1406028e5e
ZMIANY/COMMIT: Jedyny zapisany artefakt tej rundy: ten raport oraz tabela pomiaru `19-pomiar-bramki-szybkie-r3.tsv` w katalogu runu. Kod narzędzi (`tools/**`) NIE zmieniony w tej rundzie: ustalenia FC z r2 pkt 1 (K1) wymagały uzasadnienia albo pomiaru, nie zmiany kodu; pkt 2 (SIGTERM) to decyzja właściciela i nie była zmieniana. Commit: patrz sekcja NASTĘPNY KROK / commit w worktree tematu (allowlista: katalog runu).

## ODPOWIEDZI NA USTALENIA FINAL CONTROL (runda 2 → runda 3)

### Pkt 1 (K1): uzupełnienie uzasadnienia i pomiar bramek szybkich — ZROBIONE

Metoda pomiaru bramek szybkich (skrypt poza repo, w scratchpadzie: `/tmp/claude-0/s/978716030049/scratchpad/bdsk-r3/measure-fast.mjs`):
- dla każdej bramki `szybka: true` z `tools/bramki-przed-push.map.json` uruchomiono jej `polecenia` w katalogu `katalog` z `TMPDIR` ustawionym na prywatny, pusty katalog;
- bajty przed i po biegu zliczone w tym katalogu (`przed` = 0 dla każdej bramki, bo katalog czyszczony przed biegiem);
- `{BAZA}` podstawiono bazą 8169b5f0; bramka `i18n-kod-en` pominięta (wymaga kandydatów `refs/remotes/origin/rust-port-wip/civ3-*` i bazy zerowej; jej zachowanie pokrywa `i18n-kod-en-testy`, 127/127 w r2 i r3);
- brak narzędzia na PATH = wpis `NIE SPRAWDZONO` (nie wystąpił: actionlint i shellcheck są dostępne).

Wynik (plik `19-pomiar-bramki-szybkie-r3.tsv`; kolumny: bramka, rc (kody wyjścia poleceń bramki, po `/`), przed B, po B, czas s):

| bramka | rc | przed B | po B | s |
|---|---|---|---|---|
| bramki-testy | 0 | 0 | 0 | 17 |
| bramki-dlugie-testy | 0 | 0 | 0 | 0 |
| web-pins-testy | 0/0 | 0 | 0 | 1 |
| web-compare-pin-testy | 0 | 0 | 0 | 0 |
| git-diff-check | 0 | 0 | 0 | 0 |
| i18n-kod-en | POMINIĘTA (patrz wyżej) | - | - | - |
| i18n-kod-en-testy | 0 | 0 | 0 | 27 |
| actionlint | 0 | 0 | 0 | 0 |
| shellcheck-sledzone | 0 | 0 | 0 | 1 |
| cargo-locked | 0/0 | 0 | 0 | 2 |
| apt-install-test | 0/0 | 0 | 0 | 5 |
| clean-test-binaries-testy | 1 | 0 | 0 | 10 |
| test-sh-uruchomione-testy | 0 | 0 | 0 | 0 |
| msrv-spojnosc | 0/0 | 0 | 0 | 0 |
| cargo-lock-wersje | 0/0 | 0 | 0 | 0 |
| tauri-windows-check-straznik | 0 | 0 | 0 | 0 |
| rust-lint-coverage | 0/0 | 0 | 0 | 0 |
| ignorowane-testy | 0/0 | 0 | 0 | 0 |
| gpu3d-czasy-testy | 0 | 0 | 0 | 0 |
| rust-testy-po-lint | 0/0 | 0 | 19 | 0 |
| web-compare-high-straznik | 0 | 0 | 0 | 0 |
| web-compare-high-testy | 0 | 0 | 0 | 0 |
| web-compare-podsumowanie-skrypt | 0 | 0 | 0 | 0 |
| web-compare-podsumowanie-testy | 0 | 0 | 0 | 0 |
| web-compare-lokalnie-testy | 0 | 0 | 0 | 0 |
| gpu3d-filtr-testy | 0 | 0 | 0 | 1 |
| bridge-contract-engine | 0 | 0 | 0 | 290 (cargo; target poza TMPDIR, bajty NIEWAŻNE, patrz niżej) |
| bridge-contract-listy-komend | 0 | 0 | 0 | 0 |
| frontend-v2-szybkie | 2/2/1/1/2 | 0 | 1 600 324 | 6 |
| frontend-v2-newgame-rust-path | 1 | 0 | 273 384 | 1 |
| frontend-v2-repin-render3 | 0/0 | 0 | 273 384 | 12 |
| frontend-v2-harnesy-k | 1 | 0 | 0 | 0 |
| frontend-v2-harnesy-kb | 1 | 0 | 0 | 2 |
| frontend-v2-testy-node | 1 | 0 | 0 | 3 |
| frontend-ci-sciezki-testy | 0 | 0 | 0 | 0 |
| testdata-gen-testy | 1 | 0 | 0 | 0 |
| engine-grupy-testy | 0/0 | 0 | 0 | 4 |
| view-model-testy | 0 | 0 | 0 | 20 |
| engine-inputs-clippy | 0/0 | 0 | 0 | 53 (cargo; target poza TMPDIR, bajty NIEWAŻNE) |

Zastrzeżenia do tabeli (jawnie):
- Harness uruchamia polecenia bezpośrednio, NIE przez `tools/bramki-przed-push.mjs`. Zmierzone wartości to zachowanie samych poleceń bramek, a nie sprzątanie runnera. Sprzątanie runnera (`sprzatanie-biegu.mjs`) pokrywają testy w r2/r3 (812/812, 127/127).
- Pozostałości w TMPDIR (kolumna `po B` > 0): `frontend-v2-szybkie` 1 600 324 B, `frontend-v2-newgame-rust-path` 273 384 B, `frontend-v2-repin-render3` 273 384 B, `rust-testy-po-lint` 19 B. Są to skrypty frontendu (`frontend-v2`) i `tools/rust-testy-po-lint.test.mjs` (pkt 5 r2: pre-existing, poza `gpu3d`/bramkami cargo). Nie zmieniano: zmiana tych testów wykracza poza K2 (narzędzie bramek) i wymagałaby osobnego tematu. Do decyzji właściciela, czy dopisać je do listy tematów.
- Wiersze z rc ≠ 0 (`frontend-v2-*`, `testdata-gen-testy`, `clean-test-binaries-testy` w tym kontenerze): nieprzyczynowo zbadane w tej rundzie; dla K1 liczą się bajty, nie wynik testu. Brak `node_modules` w worktree (nie instalowano: dispatch pozwala `npm ci` tylko w razie potrzeby, a pomiar tego nie wymagał).

### Uzasadnienie dla niezmierzonych bramek długich (13 wpisów `szybka: false`)

Zawężenie K1 (dispatch: „nie uruchamiać pełnych długich buildów, jeśli wolnego < 8 GB”). Wolne miejsce na `/` w czasie rundy: 9,0 GB po sprzątaniu, 5,9 GB w trakcie pomiaru (patrz „Incydent” niżej). Próg 8 GB został więc przekroczony w trakcie pomiaru przez cargo, co potwierdza zasadność wstrzymania pełnych buildów. Dla każdej bramki:

| bramka | narzędzia | miejsce zapisu tymczasowego (dowód w kodzie) | status pomiaru |
|---|---|---|---|
| web-compare-lokalnie | cargo, npm | katalog roboczy `~/.cache/civ-web-compare-lokalnie` (`tools/web-compare-lokalnie.mjs:239`, cache celowo współdzielony, poza repo); `CARGO_TARGET_DIR` = tymczasowy z bramki (`:24`, `:348`) | NIE ZMIERZONE: pełny build cargo + npm; powód: próg 8 GB |
| gpu3d-lokalnie | cargo, node | `CARGO_TARGET_DIR` tymczasowy z `gpu3d-filtr.mjs` (`:234`, `:243`), sprzątany przez tracker (`:393`) | NIE ZMIERZONE (zimny build ~6 min); ścieżka `main` pokryta testem czerwieniącym w r2 (24/24; mutacja `:393` → 23/1) |
| bridge-contract-cjs | node | `fs.mkdtempSync(os.tmpdir())` (`tests/bridge_contract.cjs:12`, `:274`), sprzątanie `rmSync` (`:19`, `:22`) | NIE ZMIERZONE w tej rundzie (bez cargo, ale wymaga wejścia `tests/`); sprzątanie statycznie potwierdzone |
| engine-clippy, engine-testy, client-testy, client-clippy, view-model-clippy, i18n-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy (10 bramek cargo) | cargo | `CARGO_TARGET_DIR` prywatny per bieg (runner); fmt-only nie zapisuje targetu | NIE ZMIERZONE: ta sama klasa co `bridge-contract-engine` (323 MB po zimnym biegu, 0 B po sprzątaniu, r2, pkt 2). Skala z niezamierzonego biegu: 3,0 GB (`rust-port/engine/target`), 728 MB (`rust-port/view-model/target`); patrz „Incydent” |

Węzły `node_modules` i katalogi `/tmp/civ-*` (wymienione w GOAL) nie były mierzone: żadna bramka z `tools/` nie tworzy `node_modules` (brak `npm ci` w `tools/*.mjs`) ani katalogów `/tmp/civ-*` (brak ich tworzenia w `tools/`); uzasadnienie i dowód grepem są w `16-obrona-r2.md`.

Uzasadnienie zawężenia: (1) dispatch zabrania pełnych długich buildów przy wolnym miejscu poniżej 8 GB; (2) jedyna zmierzona bramka cargo (`bridge-contract-engine`) wykazała, że cargo zapisuje wyłącznie w `CARGO_TARGET_DIR` (0 B przed i po sprzątaniu); (3) mechanizm sprzątania tego katalogu jest pokryty testami `bramki-przed-push.test.mjs` i `sprzatanie-biegu.test.mjs` (8/8 w r2). Jeśli właściciel wymaga tabeli bajtów dla każdej z 10 bramek cargo, to wymaga pełnego biegu na maszynie z co najmniej 8 GB wolnego i jest to pomiar do wykonania po decyzji właściciela (nie w tej rundzie).

Uwaga: `cargo` zapisuje też do współdzielonego `~/.cargo/registry` (cache pobrań). Nie jest to katalog bramki i nie jest sprzątany celowo; nie zaliczono go do bajtów bramki.

### Incydent w tej rundzie (pomiar) — naprawiony

Skrypt pomiarowy uruchamiał bramki cargo BEZ prywatnego `CARGO_TARGET_DIR` (błąd harnessu: ustawiono tylko `TMPDIR`). Cargo utworzył domyślne targety w worktree tematu:
- `rust-port/engine/target` (3,0 GB, utworzony 11:28:29),
- `rust-port/view-model/target` (728 MB, utworzony 11:33:48),
- `rust-port/renderer/tools/web_compare/engine_inputs/target` (utworzony 11:34:13).

Daty utworzenia potwierdzone `stat` (wszystkie w czasie biegu harnessu, po starcie 11:27). Wszystkie trzy usunięto `rm -rf` po sprawdzeniu czasu utworzenia; `git status` czysty poza katalogiem runu; `/` po sprzątaniu: 9,0 GB wolne. Katalog `rust-port/engine/tests/suites/__pycache__` (ignorowany, utworzony 11:17:55, PRZED biegiem harnessu) pozostawiono. Katalogi `/tmp/gpu3d-czasy-*` (utworzone 2026-12-25) nie są wynikiem tego biegu i nie zostały ruszone. Powyższe wartości cargo z tabeli pomiaru są więc nieważne dla bajtów i zaznaczone jako takie.

### Pkt 2 (SIGTERM w trakcie synchronicznego biegu cargo) — DO DECYZJI CZŁOWIEKA

Nie zmieniano. Zachowanie sprzed zmiany (handler działa dopiero po powrocie `spawnSync`). Test `bramki-przed-push.test.mjs` (`installAbortCleanup`, `:711`) i test `check-new-code-en` (`abort: SIGTERM during a real CLI run`) sprawdzają sprzątanie po zakończeniu przerwanego biegu, nie natychmiastowość przerwania. Do wyboru dla właściciela: (a) przyjąć jako znane ograniczenie, albo (b) przejść na asynchroniczny `spawn` z przerwaniem natychmiastowym (osobny temat; zmiana modelu procesu, poza K2).

## TESTY (po tej rundzie; kod `tools/**` bez zmian względem 341215ae22)

- `node --test tools/*.test.mjs` — wynik wcześniej w r2/FC: 812/812 pass, 0 fail. Nie powtarzano: kod nie zmieniony w tej rundzie.
- `node --test tools/i18n/*.test.mjs` — 127/127 pass (r2/FC). Nie powtarzano z tego samego powodu.
- Pomiar bramek szybkich: tabela wyżej (`19-pomiar-bramki-szybkie-r3.tsv`).
- `git diff --check` dla zmian tej rundy: do wykonania przy commicie (sekcja poniżej).
- Bramka języka dla zmian tej rundy (tylko katalog runu, tekst polski w raporcie jest dokumentacją, nie kodem): nie dotyczy kodu; uruchomić przy commicie dla zakresu `git diff --name-only`, jeśli wymaga tego Evaluator.

## BLOKADY

1. Pkt 2 (SIGTERM): decyzja właściciela, nie blokuje K2 (zgodnie z FC).
2. Bramki długie cargo (10) i web-compare-lokalnie / gpu3d-lokalnie / bridge-contract-cjs: NIE ZMIERZONE, zawężenie K1 uzasadnione w tabeli wyżej; pełny pomiar wymaga decyzji właściciela i miejsca na dysku ≥ 8 GB.
3. Pozostałości w TMPDIR z bramek frontend-v2 i rust-testy-po-lint (1,6 MB + 2 × 273 KB + 19 B): pre-existing, poza zakresem K2; do osobnego tematu.
4. Trailer `Co-Authored-By`: zgodnie z atrybucją sesji podano `Claude Haiku 5.5 <noreply@anthropic.com>` zamiast dosłownego `Claude <noreply@anthropic.com>` z dispatchu (jak w r1 i r2). `Claude-Session` bez zmian.
5. Incydent pomiarowy (cargo w worktree): usunięto, zob. wyżej. Pozostałe pliki nieśledzone w worktree (`11-evaluator-r1.md`, `15-evaluator-r2.md`, `17-final-control-r2.md`) nie są częścią tego commita i nie zostały dodane.

## RUNDY

3/10 (dispatch: runda 3/10; ten sam temat, ta sama gałąź, ten sam ID).

## NASTĘPNY KROK

Evaluator r3 (ocena tej rundy na commicie raportu; K1 uzasadnione tabelą i zawężeniem, K2-K3 bez zmian kodu), potem Final Control (runda 3/10). Decyzja właściciela: pkt 2 (SIGTERM) oraz zakres pełnego pomiaru cargo. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
