# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-opisy, gałąź claude-wip/d5-opisy, baza 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2, wejście do rundy 1: acc30350780697a5510a2c768903b6949cbc3c5e. Commit obrony (SHA: `git log -1 claude-wip/d5-opisy`) zmienia wyłącznie allowlistę: tools/bramki-przed-push.map.json. Plik tools/bramki-przed-push.test.mjs bez zmian w tej rundzie. Nie zmieniono gra/, nie pushowano, nie mergowano. Nieśledzony plik 11-evaluator-r1.md NIE jest w commicie (cudzy raport).
TESTY: patrz sekcja „Testy” niżej.
BLOKADY: Brak blokad technicznych. Pozostała luka K1 opisana w „Odpowiedziach” pkt 1 (czasy i liczby nie re-mierzone w tej rundzie).
RUNDY: 1/10 (obrona rundy 1).
NASTĘPNY KROK: Evaluator, runda 2, na nowym SHA commita obrony. Orkiestrator decyduje, czy niepomierzone czasy z opisów (pkt 1 poniżej) zamykają K1.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

**1. PRZYJMUJĘ (częściowo) — K1 przegląd tekstów.**
Przeczytałem wszystkie teksty: 44 bramki (`opis`, `polecenia`, `katalog`, `tylkoCI`/`powod`/`extra`), 13 wpisów `workflowy` (`lokalne`, `rozbieznosci`, `tylkoCI`, `wyjatki`), 31 `reguly`, 8 `crate` oraz `pozaCrate`. Dla kroków CI zweryfikowałem tekst względem plików workflow. Znalazłem trzy niezgodności i je naprawiłem:

- (a) `gpu3d-lokalnie`, `opis`: tekst podawał `cargo test --features gpu3d`, a skrypt buduje `cargo test --locked --features gpu3d`. Dowód: `tools/gpu3d-filtr.mjs:222` (`['test', '--locked', '--features', 'gpu3d', ...]`). Poprawiono: `tools/bramki-przed-push.map.json`, opis gate `gpu3d-lokalnie` (dodano `--locked`).
- (b) `rust-engine.yml`, krok `Test groups are up to date` (linia 87–91: `python3 -m unittest discover -s tests/suites -p 'test_*.py'` i `python3 tests/suites/generate.py --check`, katalog `rust-port/engine`) nie był w mapie wcale: ani w `lokalne`, ani w `rozbieznosci`. Dowód: `rg 'generate.py|tests/suites' tools/bramki-przed-push.map.json` → 0 trafień. Poprawiono: dodano bramkę `engine-grupy-testy` (katalog `rust-port/engine`, `szybka: true`, dwa polecenia z CI), wpisano ją do `crate."rust-port/engine".bramki`, `workflowy."rust-engine.yml".lokalne` i nowej reguły `reguly` (wzorce `rust-port/engine/tests/suites/**`, `rust-port/engine/tests/*.rs`, `rust-port/engine/Cargo.toml`). Pomiar lokalny: `python3 -m unittest ...` → `Ran 7 tests ... OK`, rc 0; `python3 tests/suites/generate.py --check` → `OK: grupy i Cargo.toml zgodne z generatorem`, rc 0; razem ok. 1,5 s. Krok nie ma odpowiednika w jobie windows (`rust-engine.yml` linie 153–229 tego kroku nie zawierają), więc wpis dotyczy tylko linux.
- (c) `bridge-contract.yml`, krok `Test leaves the repository unchanged` (linie 101–110: `git status --porcelain` po teście mostu) nie był opisany nigdzie. Poprawiono: dodano `tylkoCI` do `workflowy."bridge-contract.yml"` (krok nie jest poleceniem cargo/node/actionlint, więc nie wchodzi w test K2; opis podaje powód, że robi go CI).

Zweryfikowane bez zmian (tekst zgodny z plikiem CI):
- `client-testy` — `rust-lint.yml:177-181` (dwa kroki: `-- --skip "bridge::"` i `--test engine_bridge_renderer "bridge::"`).
- `frontend-v2-testy-node` — `frontend-v2.yml:136-145` (`find src tools -name '*.test.mjs' | sort`, bez `check-frontend-ci-paths.test.mjs` w bramce lokalnej; plik ma `frontend-ci-sciezki-testy`).
- `frontend-v2.yml` rozbieżność `check-web-pins-ci.mjs --job frontend-v2` — `frontend-v2.yml:325`.
- `i18n-clippy` (kolejność `clippy --all-targets --locked`) — `rust-engine.yml:151`.
- `src-tauri-clippy` (CI buduje `npm run build` przed clippy) — `rust-lint.yml:246-250`.
- `renderer-testy` (testy renderera w kroku Tests z `--features gpu`) — `rust-renderer.yml:152-156`.
- `gpu3d` CI (`cargo test --locked --features gpu3d -- --test-threads=1`, REQUIRE_GPU=1) — `tauri-gpu3d.yml:193-202`.
- `actionlint` (`actionlint -no-color`) i `apt-install-test` — `actionlint.yml:76,80-83`.
- `tools-testy.yml` (jeden proces node na plik, liczenie skipped/todo) — `tools-testy.yml:62,68-136`.
- `tauri-windows.yml` gałąź `autobot/real24-staging` — `tauri-windows.yml:6-7`.
- `web-compare-lokalnie` domyślne sceny `terrain cities`, jakości `medium high` — `tools/web-compare-lokalnie.mjs:44,51`.
- `web-compare-podsumowanie` limit 1 MiB — `tools/web-compare-podsumowanie.mjs:32`.
- `EXPECTED_TAURI_HANDLERS` — `tests/bridge_contract.cjs:67`.
- `msrv` (`cargo check --locked --all-targets` na 1.88) — `msrv.yml:101,151`.
- commit `27047333e1` (D5-94) istnieje w repo (`git cat-file -t` → commit).

Nie zamknięte w tej rundzie (liczby i czasy z opisów, niere-mierzone): `view-model-testy` 10,7 s i 160 testów; `frontend-v2-szybkie` ok. 113 s i 99–102 s; `frontend-v2-testy-node` ok. 128 s; `client-testy` 11 min 20 s (sprzed zmiany); `gpu3d-lokalnie` ok. 20 min i „26 z 29 modułów”; `bridge-contract-cjs` ok. 20 min; `frontend-v2-newgame-rust-path` 0,4 s i 1,5 s; `web-compare` „87 scen” (CI, nie sprawdzane lokalnie). Liczby 293/210/35×6/83/118 z `cargo test --list` zweryfikował Evaluator niezależnie (11-evaluator-r1, pkt K3); liczby 160 testów view-modelu nie sprawdzano. Pozostałe czasy są pomiarami historycznymi zapisanymi w opisie jako „pomiar ...”, bez ponownego pomiaru. Orkiestrator decyduje, czy to wystarcza do zamknięcia K1 (pkt „DO DECYZJI” poniżej).

**2. PRZYJMUJĘ — ponowna ocena Evaluatora (runda 2) na nowym SHA.**
Zmiany z pkt 1 są w commicie obrony. Dowód uruchomienia bramek po zmianach (poniżej). Ponowna ocena wymaga nowego SHA; wykonuje ją Evaluator.

## Testy (po zmianach, w worktree wt-opisy)

- `node --test tools/bramki-przed-push.test.mjs` → `# tests 67 / # pass 67 / # fail 0`.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → `# tests 757 / # pass 757 / # fail 0`.
- `actionlint .github/workflows/*.yml` → rc 0 (workflowy niezmienione).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2` → `0 hit(s); 0 warning(s); 22 in-scope added line(s) in 1 file(s) checked`, rc 0.
- `git diff --check` → rc 0.
- Gate `engine-grupy-testy` (dwa polecenia z CI, katalog `rust-port/engine`) → rc 0, opisane w pkt 1(b).
- Cargo: nie uruchamiano w tej rundzie (zmiany tylko w mapie i tekście); katalog `.target` nie powstał.

## Zmieniony plik

- `tools/bramki-przed-push.map.json`: (a) opis `gpu3d-lokalnie` z `--locked`; (b) nowa bramka `engine-grupy-testy`, wpisy w `crate."rust-port/engine"`, `workflowy."rust-engine.yml".lokalne` i nowa reguła w `reguly`; (c) pole `tylkoCI` w `workflowy."bridge-contract.yml"`.

## DO DECYZJI CZŁOWIEKA (orkiestrator)

- Czy zamknąć K1 bez ponownego pomiaru czasów i liczb z opisów (lista w pkt 1), czy wymagać ich re-pomiaru. Obrona nie rozstrzyga tego sama: czasy wymagają pełnych przebiegów (kilkanaście minut), a dispatch nie nakazuje ich powtarzać.

## Zakres i granice

Brak zmian poza allowlistą (`tools/bramki-przed-push.map.json`, katalog runu). Brak deployu, pusha, merge'a, PR, zmian w `gra/`, uruchomień natywnej aplikacji Tauri. Commit: `git add` konkretnych plików.
