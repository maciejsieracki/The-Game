# OPERATOR — runda 6/10 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: scalić do gałęzi claude-wip/d3-luki2 świeży tip wip oraz D3-2, D3-38 i D3-19, zachować obie strony i mieć zielone bramki bez osłabiania asercji (50-dispatch-r6.md).

## ZMIANY/COMMIT

Baza rundy: `49c5f9b726` (7d7fc832f7 + dispatch). Zadanie 0: raporty 22/23/25/27 są już w `49c5f9b726` (`git show --stat 49c5f9b726` pokazuje 22-operator-r4, 23-evaluator-r4, 25-final-control-r4, 27-evaluator-r5 i 50-dispatch-r6), więc nie było czego commitować.

W = `efba908e7198d4899d14549e9e9d1bf1f01650b8` (`git fetch origin rust-port-wip/civ3-claude-20261220`; `git rev-parse FETCH_HEAD`).

Przed scaleniami `git merge-base --is-ancestor 9600c4140|a2b1ee7a6|120e9dd67f HEAD` dawało rc=1 dla każdego, więc żadnego nie pominięto.

`git log --first-parent --format='%h %p %s' 7d7fc832f7..HEAD` (bez commita tego raportu):

| commit | rodzice | treść | konflikty |
|---|---|---|---|
| `3e91dd6135` | 49c5f9b726 efba908e71 | wip W | bridge_contract.rs, suites/README.md, g01–g12.rs |
| `55c6d941cc` | 3e91dd6135 9600c41400 | D3-2 | suites/README.md, g11.rs, g12.rs |
| `3a900b85e6` | 55c6d941cc a2b1ee7a68 | D3-38 | bridge.rs, bridge_contract.rs, suites/README.md (baza wirtualna, niżej) |
| `f111ffde25` | 3a900b85e6 120e9dd67f | D3-19 | brak |
| `009d2aec52` | f111ffde25 | poprawka po czerwonym teście (ramka_luki_straz) | — |
| `defac9ee67` | 009d2aec52 | poprawka po czerwonym teście (main.minimapView) | — |

Po scaleniach `git merge-base --is-ancestor` daje rc=0 dla efba908e71, 9600c4140, a2b1ee7a6, 120e9dd67f, 3f90114a7 i d8478166f0.

### Rozwiązania konfliktów
- `tests/suites/*`: `git checkout --ours` (przy D3-38: `git show HEAD:…/README.md`), potem `python3 tests/suites/generate.py` i `--check` = OK.
- `bridge_contract.rs`: suma komend. Po wip 40 (get_pre_battle i pięć komend badań), po D3-38 41 (plus get_static_catalog). Numery w `command_index` przesunięte na końcu listy (badania 35–39, katalog 40). Żadna próbka ani asercja nie zniknęła.
- `bridge.rs` (D3-38), atrapa: ramię `GetStaticCatalog` z D3-38 dodane obok ramienia `DeclareWar` z HEAD (nowsze, D6-52). Starej odmowy `DeclareWar` z D3-38 nie przeniesiono, bo HEAD ją zastąpił.

### Scalenie D3-38: baza inna niż domyślna
`a2b1ee7a6` to commit spłaszczony na `b8f003a513`, a zawiera też wspólny kod D3 w starszej wersji. Domyślne `git merge` dawało 20 konfliktów w kodzie i duplikaty tego samego dorobku. Scalono 3-way z bazą taką, jaką git wyliczyłby z historii gałęzi `claude-wip/d3-katalog` (dwie bazy: `b8f003a513` i `3985e1714c`; kod tej gałęzi i `a2b1ee7a6` jest identyczny w rust-port i src-tauri):

    VB=$(git commit-tree $(git merge-tree --write-tree b8f003a513 3985e1714c | head -1) -m virtualbase)
    git merge-tree --write-tree --name-only --merge-base=$VB 55c6d941cc a2b1ee7a6
    git merge --no-ff --no-commit -s ours a2b1ee7a6 && git read-tree -u --reset <drzewo z powyższego>

Commit ma rodziców 55c6d941cc i a2b1ee7a68. Kontrola, czy nie zginęły linie D3-38 (linie dodane przez p2 względem VB, nieobecne w wyniku): tylko stary nagłówek `COMMAND_KINDS` i stary numer `GetStaticCatalog`, czyli przenumerowanie opisane wyżej. Względem bazy gita (`b8f003a513`, tabela S3a) „brakuje” w wyniku także starszych linii wspólnego kodu D3; wszystkie są w VB, więc nie są dorobkiem D3-38.

### Tabele plików zmienionych po obu stronach
Pełne tabele (plik, blob w bazie, p1, p2, wyniku, klasa) i skrypt z wywołaniami: `30-operator-r6-tabele.tsv` obok raportu. Zbiór to `comm -12` wyników `git diff --no-renames --name-only BAZA p1` i `… BAZA p2`.

| scalenie | baza | wspólne | w tym suites | połączone | wynik = p1 | obie identyczne | pliki połączone poza suites |
|---|---|---|---|---|---|---|---|
| S1 wip | 553337ec2a | 17 | 13 | 14 | 3 | 0 | bridge.rs, domain/mod.rs, bridge_contract.rs, main.ts |
| S2 D3-2 | 19fb18e793 | 6 | 3 | 6 | 0 | 0 | render_frame.rs, view_frame_decor.rs, src-tauri lib.rs |
| S3 D3-38 (VB) | ce9f8155a1 (drzewo VB) | 11 | 2 | 10 | 1 | 0 | bridge.rs, domain/mod.rs, bridge_contract.rs, bridgeTypes.typetest.ts, commands.ts, mapWindowKeys.test.mjs, main.ts, viewRefresh.fixture.mjs |
| S3a D3-38 (baza gita) | b8f003a513 | 118 (49 w dyspozycje/) | 2 | 10 | 31 (i 2 = p2) | 75 | te same co w S3 |
| S4 D3-19 | da89388ab7 | 1 | 0 | 1 | 0 | 0 | src-tauri lib.rs |

SHA VB w tabeli jest lokalnym commitem pomocniczym; odtwarza go komenda wyżej (drzewo to samo, SHA commita zależy od czasu).

### Poprawki poza rozwiązaniem konfliktów (wszystkie)
1. `bridge.rs`, wymuszone przez kompilator (E0063), w commicie D3-38: `human_research: None` w dwóch `BridgeResponse` (katalog statyczny i pre-battle) oraz `pre_battle: None`, `static_catalog: None` w `BridgeResponse` badań.
2. `rust-port/renderer/tests/view_unit_owners.rs`: scalenie D3-38 zdublowało `zloze_ukryte: None` (E0062). Wynik = wersja z HEAD.
3. `rust-port/engine/tests/ramka_luki_straz.rs`, czerwony test `state_fields_are_the_ones_the_lists_were_checked_against`: wip (D6-75) dodał pole `human_research_by_owner`. Sprawdzono listy `RENDER_FRAME_GAPS` i `RENDER_FRAME_STATE_DEFAULTS`: żaden wpis nie dotyczy badań. Dopisano pole do `STATE_FIELDS`.
4. `src-tauri/frontend-v2/src/main.minimapView.test.mjs`, 5 czerwonych testów (`timeout: start screen`): test z wip nie odpowiadał na `get_static_catalog` wprowadzone przez D3-38. Dodano import `staticCatalogFixture` i jedną gałąź atrapy. Asercji nie zmieniono.

UWAGA: punkty 1, 3 i 4 dotyczą plików spoza listy „poprawki ręczne” w allowliście rundy 6. Wymusił je kompilator albo czerwony test (kryterium 4). Do oceny Evaluatora.

### Miejsca scalone automatycznie
- Ramka (`render_frame.rs`, S2) i `lib.rs` (S2, S4): kontrola utraconych linii pusta.
- Lista komend: `COMMAND_KINDS` ma 41 pozycji, 41 unikalnych; `bridge_contract` zielony.
- `tests/bridge_contract.cjs` uruchomiony w całości: `bridge contract tests: PASS`.
- `git grep -nE '^(<<<<<<<|>>>>>>>)( |$)' -- . ':!dyspozycje' ':!docs' ':!gra'`: 0 trafień.
- `git diff --stat efba908e71 HEAD -- gra WERSJE.md '*playbook.json'`: pusto.

## TESTY

`CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, prywatny `CARGO_TARGET_DIR` (usunięty). cargo +1.100.1, o ile nie podano inaczej.

| bramka | wynik |
|---|---|
| fmt --check: engine, view-model, client, renderer, src-tauri | rc 0 |
| clippy --all-targets -D warnings: te same pięć, src-tauri także z gpu3d | rc 0 |
| `generate.py --check` | OK |
| engine `cargo test --no-fail-fast`, na f111ffde25 | rc 101: 6123 passed, 1 failed (poprawka 3), 8 ignored |
| engine `cargo test --no-fail-fast`, na defac9ee67 | rc 0: 6124 passed, 0 failed, 8 ignored |
| engine `cargo +1.88.0 check --locked` | rc 0 |
| view-model / client / renderer `cargo test` | rc 0: 170 / 329 / 866 passed, 0 failed |
| src-tauri `cargo test --lib` | rc 0: 100 passed, 0 failed, 15 ignored |
| src-tauri `--lib --features gpu3d`, równolegle (2 przebiegi) | **rc 101**: 413 passed, 1 failed (benchmark czasu, patrz niżej) |
| src-tauri `--lib --features gpu3d -- --test-threads=1` (jak w tauri-gpu3d.yml) | rc 0: 414 passed, 0 failed, 29 ignored |
| payload_limit `--ignored` | rc 0: 13 passed |
| `node tests/bridge_contract.cjs` | rc 0, PASS |
| front `npm ci`, `tsc --noEmit`, `npm run check` | rc 0 |
| `node --test` src i tools frontu, na f111ffde25 | rc 1: 905 testów, 894 pass, 5 fail (poprawka 4), 6 skipped |
| `node --test` src i tools frontu, na defac9ee67 | rc 0: 905 testów, 899 pass, 0 fail, 6 skipped |
| `node --test` pozostałych śledzonych *.test.mjs poza gra/ | rc 0: 776 pass, 0 fail |
| `node tools/bramki-przed-push.mjs` (szybkie) | rc 0: 11 zielonych, 0 czerwonych; długie i tylko-CI przez skrypt NIE URUCHOMIONE |
| `git diff --check efba908e71 HEAD` | rc 0 |

Bramki view-model, client, renderer, src-tauri i bridge_contract.cjs biegły na drzewie z f111ffde25 albo 009d2aec52; późniejsze commity zmieniają tylko dwa pliki testów (engine i front), a te bramki powtórzono.

**payload_limit:** największa wartość `total=459008 B` (Kontynenty 99 dense wizard late SYNTHETIC), limit 500000 B; `territory=61531` (limit 70000); w tym samym scenariuszu `hexState=176737`, a największy `hexState` w przebiegu to 177310 B (Wyspy 13732 dense wizard late SYNTHETIC), limit 230000 B. W r4 było 459000 B.

**Benchmark D3-19** (`cargo test --lib render_payload_bench -- --nocapture`, debug, sam):

| stan 168x120 | total | baseline / limit | encode+json | ratio (limit 0,70) |
|---|---|---|---|---|
| start | 109253 B | 109253 / 111438 | 8,66 ms | 0,27 |
| late | 173802 B | 173802 / 177278 | 10,45 ms | 0,32 |

Rozmiar po scaleniach jest równy baseline co do bajta. W dwóch równoległych przebiegach `--features gpu3d` bramka czasu wyszła czerwona: late 0,82 (pierwszy), start 0,77 i late 0,95 (drugi, obciążenie maszyny około 11 na 4 rdzeniach, równolegle pracowały inne sesje). Progu nie zmieniono. CI uruchamia ten zestaw szeregowo i tak przeszedł. To uwaga dla właściciela D3-19: bramka czasu nie znosi obciążonej maszyny i przebiegu równoległego.

## NIE SPRAWDZONO
- Długie i tylko-CI części `bramki-przed-push.mjs` (`--pelne`, Windows, web_compare, harnessy Chromium). Część z nich pokrywają osobne bramki z tabeli.
- `cargo +1.88.0 check` poza engine (dispatch wymaga engine).
- Benchmarku w `--release` nie powtórzono.
- Natywnej aplikacji nie uruchamiano.

## Wip po W (tylko odnotowanie)
W chwili końca rundy tip to `cff160a02de5ea6450b571f2832d9d75fceab182` (146 commitów po W). `git merge-tree --write-tree --name-only HEAD FETCH_HEAD`: konflikty tylko w `tests/suites/` (README.md, g04–g12.rs), do rozwiązania generatorem. Powyższe wyniki tych commitów nie obejmują.

## BLOKADY
Brak.

## RUNDY
6/10.

## NASTĘPNY KROK
Evaluator r6, potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
