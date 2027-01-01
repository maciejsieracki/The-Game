STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.

Runda 2, scaleniowa (punkt 1 z poprzedniej rundy).

## ZMIANY/COMMIT

Dwa scalenia (`git merge`, bez rebase) na gałęzi `claude-wip/d1-bitwa-rozkazy`:

| commit | co | sceny |
|---|---|---|
| `a3a5349146` | `origin/rust-port-wip/civ3-claude-20261220` w stanie `88f2424bc3` | 118 |
| `3cae01812f` | `origin/rust-port-wip/claude-d1-bitwa-wieze-fc` (`afa576ab6`, D1-67 i D1-68) | 124 |

W obu scaleniach konflikt w tych samych 7 plikach (`rust-renderer.yml`, `gpu_web_compare.rs`, `gpu_web_compare/battle.rs`, `web_compare/README.md`, `battle_entry.ts`, `reference.mjs`, `run.sh`). Obie strony zachowane.

- Listy scen w kolejności: wip, rozkazy, wieże, machiny. `SCENES`, `ROI_SCENES` i krok high mają po 124.
- `BOARDS`: 16 po pierwszym scaleniu, 20 po drugim.
- `spoil()` przyjmuje teraz strzałki, wyłomy, pociski i machiny; `WEB_COMPARE_DROP_LABEL` obejmuje wszystkie cztery.
- Jedyny dubel: dwie linie `use civ_renderer::battle::playback`, została jedna. Zdublowanych funkcji nie znalazłem (kompilator i przegląd listy funkcji).

Względem `88f2424bc3` bez zmian: `gra/`, `engine`, `view-model`, `client`, `renderer/src/gpu/list_cache.rs`. Progi bez zmian.

## TESTY (na `3cae01812f`)

renderer:
- `cargo +1.100.1 fmt --check`: rc 0.
- `cargo +1.100.1 clippy --all-targets -D warnings`, bez cech i z `gpu`: rc 0.
- `cargo test --features gpu -- --test-threads=1`: 1033 passed, 0 failed, 3 ignored (adapter llvmpipe).
- `cargo test -- --test-threads=1`: 878 passed, 0 failed, 2 ignored.
- `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `run.sh all` medium i high: 124 scen, rc 0, każda `frame=PASS roi=PASS reference=PASS`.

Klatki baz (pliki `rust.png`, `rust_lit.png`, `rust_dark.png`, `map.json`, `scene.json`; `lit` i `dark` tam, gdzie scena je ma), porównane bajtowo ze scalonym stanem:

| baza | sceny | medium: pliki / różnice | high: pliki / różnice |
|---|---|---|---|
| wip `88f2424bc3` | 115 | 359 / 0 | 391 / 0 |
| wieze-fc `afa576ab6` | 6 (wieże i machiny) | 30 / 0 | 30 / 0 |
| rozkazy `732ba98e49` | 3 (`battle_orders*`) | 9 / 0 | 9 / 0 |

Negatywy po scaleniu (medium): wszystkie rc 1, `frame=PASS roi=FAIL`.
- `battle_orders_preview`: `DROP_LABEL=order@11`, `order-color`, `order-reversed`.
- `battle_orders`: `DROP_LABEL=order@12`.
- `battle_machines_strike` `ram-still`, `battle_shots` `shot-flat`, `battle_towers_stone` `DROP_LABEL=tower`, `battle_breach_wall` `no-rubble`.

Pozostałe:
- `src-tauri --features gpu3d`: `clippy --all-targets -D warnings` (1.100.1) rc 0; `test --lib` 476 passed, 14 ignored.
- `rust-port/client` `cargo test`: 299 passed, 0 failed.
- `check-web-compare-high.mjs`: rc 0 (124/124).
- `bramki-przed-push.mjs` (szybkie, czysty checkout, z actionlint 1.7.12 i shellcheck): wszystkie zielone, w tym `i18n-kod-en`, `git-diff-check`, `actionlint`, `frontend-v2-testy-node`, `engine-inputs-clippy`. Czerwonych i niesprawdzonych brak, więc porównanie z samym wip nie było potrzebne.

Długich i tylko-CI bramek z `bramki-przed-push.mjs` to narzędzie nie uruchamiało; z nich ręcznie puściłem to, co wyżej. Nie puszczałem `client clippy`, `bridge-contract-cjs`, `gpu3d-lokalnie` i natywnej aplikacji.

## Uwagi

1. Wip przesunął się w trakcie rundy: z `88f2424bc3` na `042b459c79` (ma już m.in. scalone wieże i machiny). Tego stanu nie scalałem. Próbne `git merge-tree` z `HEAD`: rc 0, bez konfliktów, a `rust-port/renderer` i `rust-renderer.yml` w wyniku są identyczne z `HEAD`. Bramki `src-tauri`, `client` i silnika trzeba na nowym stanie powtórzyć przy integracji.
2. Okno gry nadal nie rysuje strzałek (bez zmian od rundy 1: port nie prowadzi bitwy ręcznej).
3. `git diff --check` pierwszego scalenia wskazuje spacje na końcu wiersza w raporcie `R-CLAUDE-D5-TEKSTY-K04CD` przyniesionym z wip; plik nie należy do tego tematu, nie ruszałem go.

Własne katalogi `target`, worktree baz i katalogi robocze strony weba usunięte. Zostały logi w `tmp-rozk/r2`.

BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator, potem Final Control i integracja.
DEPLOY/PUSH: NIE WYKONANO
