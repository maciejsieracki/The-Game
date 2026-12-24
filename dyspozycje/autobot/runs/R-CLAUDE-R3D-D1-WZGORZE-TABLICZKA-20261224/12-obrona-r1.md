# Obrona, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224 (poz. 37, 46, 38)
GOAL: Wzgórza z tarasami oraz tabliczki jednostek wyglądają w porcie tak jak w webie, a sceny web_compare podają obu stronom ten sam stan mapy.

## Odpowiedzi

1. PRZYJMUJĘ — naprawione. `rust-port/renderer/src/units/overlay/mod.rs:208-210` brzmi teraz: „black diffuse, the whole colour through `emissive` (and `emissiveMap`), plus the specular light of the scene, see `gpu/plates.rs`”. Słowo „unlit” usunięte. Zgodne z webem: `makeFlatMaterial` to `MeshStandardMaterial` z czarnym `color` (`gra/src/render/unitStatPlate.ts:379-393`).
2. PRZYJMUJĘ — zarzut trafny, ale niepoprawione w tym temacie. `rust-port/renderer/src/gpu.rs:30` ma nadal „as tilted unlit meshes like the web”, a `src/gpu/plates.rs` rysuje wszystkie części tabliczki przez `Shading::EmissiveMap`. Allowlista dispatchu nie obejmuje `src/gpu.rs`, a Evaluator wskazał poprawkę przy innym temacie. Gotowa łatka:

```diff
--- a/rust-port/renderer/src/gpu.rs
+++ b/rust-port/renderer/src/gpu.rs
@@ -30 +30 @@
-//!   bars) as tilted unlit meshes like the web;
+//!   bars) as tilted meshes like the web;
```

## ZMIANY/COMMIT

Commit `72f3e9e305ed2e59aae3c77728ca2d42bf34a8ae` na bazie `9bf0d472d3c3aa6d6669e08c303bec82f40c2470`, gałąź lokalna `claude-wip/d1-wzgorze-tabliczka`. Jeden plik z allowlisty, `src/units/overlay/mod.rs` (+3/-2), tylko komentarz dokumentacyjny.

## TESTY

| bramka (rust-port/renderer) | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| `cargo clippy --features gpu --all-targets -- -D warnings` | rc 0 |
| `cargo test` bez cech | 847 zdanych, 0 niezdanych, 2 pominięte (tak samo jak przed zmianą) |
| `git diff --check` | czysto |

Nie powtarzałem testów z cechą gpu, clippy bez cech, `run.sh all`, `src-tauri`, client ani `bramki-przed-push.mjs`: zmienił się tylko komentarz. Ich ostatnie wyniki, z commita `9bf0d472d`, są w raporcie `11-evaluator-r1.md`.

BLOKADY: brak. Do innego tematu zostaje łatka `gpu.rs:30`.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
