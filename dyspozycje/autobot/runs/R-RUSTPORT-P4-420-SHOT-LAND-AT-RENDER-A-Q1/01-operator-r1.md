# R-RUSTPORT-P4-420-SHOT-LAND-AT-RENDER-A-Q1 · Operator #420 A r1/5

## Zakres i stan

- Baza: `98136c80b643fb256f6fa012386961586722b147` (worktree detached, czysty przed zmianą).
- Zmieniony wyłącznie `siege_battle_client.rs`; test używa rzeczywistego `RenderClient`, `EngineBridge<CivEngineAdapter>` i deterministycznego stanu z dwoma obrońcami `Łucznik`.
- Kolizja zdalna: `git ls-remote --heads origin '*420*'` oraz `git ls-remote origin '*R-RUSTPORT-P4-420*'` nie zwróciły wyniku; znaleziony `backup/unpushed/keep_s4-b8420478` jest niezwiązany.
- Wolne miejsce przed bramkami: `16,326,283,264 B` (`df -B1 /workspace/scratch/62ccd77a6698`). Po pełnym przebiegu: `15,774,871,552 B` przed Clippy (wolumen nadal miał ponad 14 GiB).

## Dowód scenariusza

Test `fq_speed_bridge_strzal_w_locie_i_callback_obrazen` wykonał 64-ms kroki na starej siatce 1×, aż wybrany cel był żywy, a pocisk pozostawał w locie. Odczyt z tej samej próby (`420-evidence.log`):

| Pole | Wartość |
|---|---:|
| `Shot.t0` | `135360` |
| `Shot.land_at` (stara siatka 1×) | `135744` |
| zegar klienta przed `SetSpeed` | `135744` |
| wybrany target | `0` |
| `Damage.t0` po zmianie 1× → 2× | `135760` |
| `Damage.dmg` | `2` |
| zegar klienta przy callbacku / etykiecie | `135760` |

`SetSiegeBattleSpeed(1, false)` nie dodał akcji, ramki, odpowiedzi ani czasu ściennego. Następny krok 16 ms dostarczył dokładnie jedną autentyczną akcję `Damage` dla celu, bez konkurencyjnego `Shot`, bez błędu playbacku; `FloatLabel.start` równał się `135760`. Assercje testu sprawdzają także żywy cel, kolejność i `Shot.land_at != Damage.t0`.

## Bramki

- `cargo +1.97.0 fmt --manifest-path client/Cargo.toml -- --check`: EXIT 0.
- `cargo +1.97.0 test --manifest-path client/Cargo.toml --locked --test siege_battle_client fq_speed_bridge_strzal_w_locie_i_callback_obrazen -- --nocapture`: EXIT 0, `1 passed`.
- `cargo +1.97.0 clippy --manifest-path client/Cargo.toml --locked --tests --test siege_battle_client -- -D warnings`: EXIT 0.
- `cargo +1.97.0 test --manifest-path client/Cargo.toml --locked`: EXIT 0; `24 + 8 + 35 = 67` testów, doc-tests `0`, wszystkie PASS.

Logi terminalne (poza worktree, zachowane dla Evaluatora):

- `/workspace/scratch/62ccd77a6698/420-evidence.log`
- `/workspace/scratch/62ccd77a6698/420-clippy.log`
- `/workspace/scratch/62ccd77a6698/420-full-test.log`

Kandydat lokalny `d3db9be93a5c2d3ae4b8d2459a1b3b018e074d8e`, blob testu `84c67e205216c2208a40f892c84b72a8a01335a3`. SHA-256 logu świadka `7ca606e326f082af7e6c1696fbe190309fb67453c46b7afbdd9f03fec8be83e9`, pełnej bramki `0115374c81adc029ee21995be6f38d1b586c35286f3aaa1a1a75d314be0e5073`, Clippy `daad7f56deddd4f5bf4bdc7b6172e56628c0373bf7552ca6c7d1a999b0476297`.
