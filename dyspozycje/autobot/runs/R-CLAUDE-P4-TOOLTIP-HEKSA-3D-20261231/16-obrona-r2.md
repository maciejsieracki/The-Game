# R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231 — Obrona, runda 2

STATUS: PASS-WITH-NOTES (zarzut 1 naprawiony; przed integracją brakuje dopisku allowlisty)
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: informacje o heksie na mapie 3D jak w webie (pin `07d2fbd72`): treść, otwieranie, chowanie, mgła wojny, teksty PL i EN przez Fluent.
ZMIANY/COMMIT: kod `b4ea33832624a4dfd4b0fc96f36af869f22157bf` (baza `a01d5e462`), 4 pliki w `src-tauri/**`:
`src/gpu3d/runtime.rs`, `src/gpu3d/map_click.rs` (test i komentarz), `src/gpu3d/hex_context.rs` (komentarz),
`frontend-v2/src/controller/hexContext.ts` (komentarz). Raporty Evaluatora r2 i Obrony r2 w osobnym commicie po nim.
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi

1. PRZYJMUJĘ — zarzut trafny, naprawiony.
   - Web (`git show 07d2fbd72:gra/src/main.ts`): w `mouseup` gałąź `if (!hit) { ...; return; }` (od `:32384`) kończy się przed `hexDetailHex = null` (`:32421`). `dismissMapOverlayModes` (`:7154`) i `clearPlayerUnitSelection` (`:7090`) nie zerują `hexDetailHex`.
   - Przed poprawką nowy test nie przechodził: `click @1: left: [{"kind":"hide","sessionGeneration":3}] right: []` (4 passed, 1 failed w filtrze `hex_panel`).
   - Poprawka: `src-tauri/src/gpu3d/runtime.rs:767-781` wysyła `hide` przy lewym kliku tylko, gdy `map_target(scene, &camera, &rig.client_rect(), click.x, click.y)` zwraca heks, czyli ten sam pick co w `run_click`. Warunek „bez przeciągnięcia albo stawianie w trybie budowy” bez zmian. PPM (`right_release`) bez zmian.
   - Fałszywy komentarz „every click which is no drag ... closes the panel” zastąpiony; to samo doprecyzowane w `hex_context.rs`, `hexContext.ts` i komentarzu starego testu.
   - Test `a_left_click_off_the_map_leaves_the_hex_panel_open` (`src-tauri/src/gpu3d/map_click.rs:2821`, DPR 1.0 i 1.5): otwarta karta, `aim_off_map()`, `click` daje brak zdarzeń, `right` daje `[hide]`. Po poprawce przechodzi.

## TESTY

| Bramka | Wynik |
|---|---|
| `src-tauri`: `cargo test --no-fail-fast --features gpu3d` | rc 0, 405 passed, 0 failed, 14 ignored (poprzednio 404; +1 nowy test) |
| `src-tauri`: `cargo fmt --check`; `git diff --check` | rc 0; rc 0 |
| frontend-v2 `node --test` (`src`, `tools`) | 907 testów, 901 pass, 0 fail, 6 skipped |
| `node --test tools/*.test.mjs` | 593/593 |
| frontend-v2 `typecheck`, `typecheck:harness`, `npm run check`, `npm run build` | wszystkie rc 0 |
| `tools/i18n/check-new-code-en.mjs --base 5f67b59e5 --head b4ea33832` | rc 0, 0 trafień, 3 ostrzeżenia (w liniach z wcześniejszych rund) |
| `rust-port/engine`: `cargo test` | nie uruchamiany: w tej rundzie silnik bez zmian (ostatni pomiar Evaluator r2: 5992 passed, 0 failed) |

`CARGO_TARGET_DIR` i `frontend-v2/dist` usunięte po bramkach.

## BLOKADY

- Integracja (dla orkiestratora, poza zakresem Obrony): `locales/en/data.ftl`, `locales/en/session.ftl`, `locales/pl/session.ftl` są poza allowlistą dispatchu; potrzebny jawny dopisek `locales/**` w `00-dispatch.md` (punkt A Evaluatora r2).
- Widok na prawdziwym Windows/GPU i w natywnej aplikacji: NIE_ZMIERZONO.

## NASTĘPNY KROK

Orkiestrator: dopisek allowlisty. Potem Final Control.
