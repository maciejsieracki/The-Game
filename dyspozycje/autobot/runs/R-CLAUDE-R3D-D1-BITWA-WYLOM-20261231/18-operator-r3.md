STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.
ZMIANY/COMMIT: gałąź claude-wip/d1-bitwa-wylom. Scalenie wip 96355643a7, poprawka aafcbaf60f6f308a8fba9a1098ee0d0d19d93ea0 (jeden plik: rust-port/renderer/tests/gpu_web_compare/terrain_kinds.rs, +10 -4), potem commit z tym raportem.
TESTY: clippy bez cech i z gpu, fmt, cargo +1.88, testy renderera z gpu 1028/0 (3 pominięte), 3 sceny terenu medium i high, strażnik scen i 21 szybkich bramek: wszystko zielone. Szczegóły niżej.
BLOKADY: brak.
RUNDY: 3/10.
NASTĘPNY KROK: Evaluator, Final Control, integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

# Operator, runda 3

## Scalenie z wip

- `git merge` z `origin/rust-port-wip/civ3-claude-20261220`, bez konfliktów.
- Uwaga: wiadomość commita scalenia podaje b1a4d89422 (stan po moim fetchu), a drugim rodzicem jest 1481635c9c. Ref zdalny przesunął się w międzyczasie o jeden commit (`Rejestr D1: D1-67 po FC`, jedna linia w ZADANIA-DZIALOW.md). 1481635c9c jest na wip. Commita nie przepisywałem.
- Po scaleniu wip poszedł dalej do 578aee89fa (dwa commity w ZADANIA-DZIALOW.md). Nie scalałem ich; `git merge-tree` przechodzi bez konfliktów.
- Różnica od merge-base z wip poza katalogiem raportów: tylko `rust-port/renderer/tests/**`, `rust-port/renderer/tools/web_compare/**` i `.github/workflows/rust-renderer.yml`. `renderer/src` bez różnic.

## Poprawka

Cztery miejsca `chunks_exact(3)` w `terrain_kinds.rs` przepisane na `as_chunks::<3>()`, wzorem commita 0be343067c (D5-59) z wip:

- `add_patch` (wierzchołek pryzmatu morza),
- `solid_box` (rzut wierzchołków i pętla po trójkątach),
- `scene` (`top` w `terrainPrisms`).

Reszta z podziału była ignorowana i nadal jest. Nie dodałem żadnego `allow`. Pozostałe `chunks_exact(width)` w `tests/jsmath_v8_parity.rs` ma rozmiar niestały, więc lint go nie dotyczy.

Dowód braku zmiany zachowania: `rust.png`, `map.json` i `scene.json` przed i po poprawce, medium i high, dla `terrain_flat`, `terrain_relief`, `terrain_water` i negatywu `WEB_COMPARE_TERRAIN=patch:laka=1.5` (przechodzi przez `add_patch`): 24 z 24 sha256 identyczne.

## Testy (na scalonym drzewie z poprawką)

| Bramka | Wynik |
|---|---|
| `cargo +1.100.1 clippy --locked --all-targets --features gpu -- -D warnings` | rc 0 |
| `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` | rc 0 |
| `cargo +1.100.1 fmt --check` | rc 0 |
| `cargo +1.88 check --locked --all-targets`, bez cech i z `gpu` | rc 0 |
| `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1` | rc 0, 1028 zaliczonych, 0 czerwonych, 3 pominięte (`ignored`), 0 linii `SKIPPED ... no GPU adapter` |
| `run.sh` medium: `terrain_flat terrain_relief terrain_water` | rc 0, 3 razy PASS (SwiftShader) |
| `run.sh` high: te same sceny | rc 0, 3 razy PASS (llvmpipe, MSAA 4) |
| `node tools/check-web-compare-high.mjs` | rc 0 (112 / 112 / 0 wyjątków) |
| `node tools/bramki-przed-push.mjs` (z actionlint 1.7.12 i shellcheck 0.12.0 w PATH) | rc 0, 21 zielonych, 0 czerwonych, 0 niesprawdzonych |
| `git diff --check` | rc 0 |

Czerwonych bramek szybkich nie ma, więc nie było czego porównywać z samym wip. `shellcheck-sledzone` i `clean-test-binaries-testy`, czerwone w rundzie 2, są teraz zielone.

## Nie uruchomiono

- Długie bramki i tylko-CI (`--pelne`): m.in. `run.sh all`, testy `src-tauri` i `client`. Gałąź nie zmienia `src` względem wip.
- Osobne `cargo test` bez cechy `gpu`: według komentarza w `rust-renderer.yml` nazwy testów CPU są podzbiorem przebiegu z `gpu`, a kompilację bez cech pokrywa clippy.
- Negatywy scen wyłomu: poprawka nie dotyka ich kodu (mierzone w rundzie 2 przez Final Control).

## Sprzątanie

Katalogi `.target` i katalog roboczy `run.sh` usunięte po bramkach. Bramki szybkie używały własnego katalogu tymczasowego.
