# #424 A · Operator r1/5 — autentyczne pudło i kontrolne trafienie

**Werdykt pomiaru: PASS (oba przypadki rozstrzygnięte).** Pomiar wykonano na worktree `run-424-a-20261202`, bazie `dc287e5411a1547a474e63bb9e00416fd304275d`, dla Web/Rust pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Dispatch: `d4f3208cd07f22636f443e4837ab71b858587fa1`. Czas odczytów i uruchomień: 2026-12-02, UTC+01.

## Zakres i stan

- Odczytano #423 FC `423-final-control/03-final-control-r1.md`, w tym kwalifikację #424 i zakaz użycia atrap `_singleBlow`; odczytano świadka #420 `420-evidence.log` (wcześniejszy `Shot`/`Damage` z lotem).
- Stan przed pomiarem: `HEAD dc287e5411a1547a474e63bb9e00416fd304275d`, brak konkurencyjnego `cargo`/`rustc`, wolumen `/workspace` miał 14 GB wolnego. Worktree nie miał zmian produktu.
- Jedynym nowym katalogiem jest `424-a-operator/`; nie zmieniono `rust-port`, Web, klienta, rendererów ani locków produktu. Sonda Rust była odczytem publicznego `ProdBody.blows` z już istniejącego producenta sesji.

## Web — rzeczywista formuła pinu

`424-a-operator/web_probe.mjs` wykonał tekst pinu przez `git show`, a nie kopię formuły. Fragment `_singleBlow` ma SHA-256 `fb878df9ff05f36b298eaf878895124104edeb95d5ac38e73fd08548bd5e12e3`.

| przypadek | wejście RNG | `hitPct` | `roll` | wynik | HP celu | callbacki |
|---|---:|---:|---:|---:|---:|---|
| MISS | 0.99 | 70 | 99 | `0` | 20 | brak |
| HIT | 0.10 | 70 | 10 | `58` | 0 | `UpdateHpBar`, `ResolveBlow` |

Pudło spełnia dokładnie `roll >= hitPct` i wraca przed HP/callbackiem obrażeń. Trafienie spełnia `roll < hitPct`, liczy `rangeDamage`, mutuje HP i dochodzi do callbacku. Log Web i JSON: `web-probe.log`, `web-probe.json`.

## Rust — producent sesji i callback DTO

Uruchomiono istniejący test produkcyjnej sesji z diagnostyką pinu, a następnie jednorazową sondę `rustc` (bez Cargo i bez zmian kodu), która użyła publicznych `SiegeBattleSession`, `BattleAction` i `ProdBody.blows` dla wektora `rt_mur_machiny_wylom`. Deterministyczny strumień: `SessionRolls::derive(seed, battle_index)` z `domain/rng.rs`; sesja zakończyła się `Finished`, 70 rzutów.

### Kontrolne trafienie

- Producent rekordu: `attacker=Defender[1]`, `target=Attacker[2]`, `missed=false`, `hitPct=39`, `roll=16.185780870728195`, `dmg=2`, `hpAfter=20`.
- Akcja producenta: `Shot t0=138864`, `landAt=139248`; dokładnie w `landAt` wyemitowano `Damage t0=139248 target=Attacker[2] dmg=2`.
- To jest konkretne `Shot` → rozstrzygnięcie (`roll < hitPct`) → callback `Damage`, nie obce obrażenie wieży: rekord `Blow` ma tego samego strzelca i celu, a czas `Damage` równa się `landAt`.

### Autentyczne pudło

- Producent rekordu: `attacker=Attacker[5]`, `target=Defender[1]`, `missed=true`, `hitPct=40`, `roll=61.068209051154554`, `dmg=0`, `hpAfter=16`, łuk `Flank`.
- Akcja producenta: `Shot t0=148944`, `landAt=149328`; w całym logu brak `Damage` dla tego `Shot` w `landAt` (ani późniejszego `Damage` tego celu z tego lotu).
- Rozstrzygnięcie jest konkretne: `61.0682 >= 40`, rekord ma `missed=true`, `dmg=0`, a brak etykiety/callbacku wynika z warunku producenta `dmg > 0`, nie z no-op ani braku etykiety. Sąsiadujące `Damage` w logu mają inne cele/czasy i nie zostały przypisane do tego pocisku.

Ślad `Shot`/`Damage` i pełne rekordy `Blow`: `prod-probe.log`. Deterministyczne przypisanie po parze `(attacker,target)` i oknie `Shot.landAt` zapisano w `prod-association.json`: oba rekordy mają zgodne pary; pierwszy ma callback w `landAt`, drugi ma pustą listę callbacków. Ślad istniejącego testu produkcyjnej pętli: `cargo-trace-path-env.log` (m.in. `SHOT 138864`, `DMG 139248`, `SHOT 148944`, brak `DMG 149328`). SHA-256 logów zapisano podczas pomiaru:

| plik | SHA-256 |
|---|---|
| `web-probe.json` | `366ce684bd4edfb5979714901ce0a20416017deb0b43bfa38ff9ba9f03566c2c` |
| `web-probe.log` | `a013068ae4b94ae06f192f95f3214abcf90579280826a679307ca324abe2bd14` |
| `prod-probe.log` | `cfaed4ed022f6fdc4ba9e86f3d3746fa7644c60ac49e6cea3cabde0e2c997236` |
| `prod-association.json` | `b7716862b32f919062330a0313981f6f5d02017b9bae8f117769d723f1d6b610` |
| `cargo-trace-path-env.log` | `b8702aa87b861b589368c7496f393438b30e07ddb11cd9e6e17db574074ca9f6` |

## Ograniczenia i ślad wykonania

Pierwsze wywołanie `cargo` nie znalazło binarki w `PATH`; drugie absolutne wywołanie nie znalazło `rustc` w `PATH`. Trzecie użyło kompletnego toolchainu `/workspace/scratch/62ccd77a6698/rust-tools/rustup/toolchains/1.97.0-x86_64-unknown-linux-gnu/bin/{cargo,rustc}` i zakończyło kompilację/test `slad_diagnostyczny_na_zadanie ... ok` w 1m25s. Sonda `rustc` zakończyła się kodem 0. Wygenerowane lokalnie `rust-port/engine/Cargo.lock` i `rust-port/engine/target/` są artefaktami kompilacji, nie częścią raportowanego diffu.

Najmniejsza potwierdzona różnica producenta: brak — dla obu rozstrzygnięć Rust zachowuje pinowy warunek, deterministyczny rzut, HP i warunkowy `Damage`. Nie kwalifikuję naprawy produktu ani konsumenta.

Przy odtwarzaniu próby `prod_probe.rs` używa kopii `p6_k5loop_wiring_a_pin.rs` z bazy `dc287e54` jako `pin_probe.rs`. W kopii zamień początkowe komentarze `//!` na `//` i skieruj `include_str!` dla katalogu wektorów na istniejący `rust-port/engine/tests/p6_k5loop_wiring_a_pin_vectors/`. Nie zmieniaj źródła sesji. `web_probe.mjs` uruchamiaj po skopiowaniu do `424-a-operator/` przy korzeniu checkoutu z obiektem pinu. `prod-probe.log` pokazuje wewnętrzny `BattleAction`; zakres kontraktu mostu podlega jeszcze ocenie.
