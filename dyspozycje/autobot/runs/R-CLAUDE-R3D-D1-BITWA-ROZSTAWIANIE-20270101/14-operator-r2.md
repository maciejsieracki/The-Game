# Operator r2: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70), runda scaleniowa

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.

## ZMIANY/COMMIT

Dwa scalenia (`git merge --no-ff`, bez rebase) na `claude-wip/d1-bitwa-rozstaw` (HEAD przed rundą `577cf55733`):

1. `22eecf9487ca34a6fc19ed3361e9e43e5bde1d59`: wip `500b84059c`.
2. `3373a3e23dc932740c31276606667d8018c92425`: `claude-d1-bitwa-rozkazy-fc` `1b23de88aa` (D1-69; w chwili scalenia nie było go na wip).

Ten raport jest osobnym commitem na wierzchu.

### Konflikty i rozwiązania (obie strony zachowane)

| plik | rozwiązanie |
|---|---|
| `rust-renderer.yml` | lista high: 129 scen, `battle_deploy*` na końcu; nazwa kroku „129 scenes” |
| `tests/gpu_web_compare.rs` | `SCENES`: 129, `battle_deploy*` na końcu |
| `tests/gpu_web_compare/battle.rs` | oba opisy modułu i importy; `BOARDS` 25 (rozkazy, wieże, potem rozstawianie); oba negatywy i łańcuchy `ring_nodes` + `arrow_nodes`; w `scene.json` pola `acts` i `orders` |
| `src/gpu/battle.rs` | `battle_batches`: najpierw `order_by_creation` (partie `orderLines`), potem `battle_line_batches` |
| `battle_entry.ts` | `deployActs` oraz `giveOrders`, `arrowDraw`, `compareArrows` |
| `run.sh`, `reference.mjs`, `web_compare/README.md` | obie listy i oba opisy |

Kolejność partii a web: obrysy leżą w `deployGhosts` (`renderOrder` 500 jako `groupOrder`), strzałki w `orderLines`. Żadna scena nie ma obu naraz, a klatki i kolejność rysowania się nie zmieniły (niżej).

### Zdublowane helpery i jedna poprawka kompilacji

- Jedno `order_unit` (rozstawianie budowało `OrderUnit` drugą kopią).
- Jedne `Lookups` z `BattleQueries` dla rozkazów i rozstawiania; `DeployQueries` usunięte.
- `rois` po scaleniu miało 8 argumentów (clippy `too_many_arguments`); bierze teraz `&Board` zamiast `board`, `css`, `breached`.

Pliki wniesione przez scalenia nie są ograniczone allowlistą; ręczne zmiany w scaleniach leżą tylko w `rust-renderer.yml` i `rust-port/renderer/**`.

## TESTY

### Klatki scen baz (bajtowo, `cmp`)

Bazy to oba rodzice: `1b23de88aa` dla 124 scen (kod renderera wip jest w nim zawarty; `75919bf0a0..500b84059c` zmienia tylko `ZADANIA-DZIALOW.md`) i `412c0f4860` dla 5 scen `battle_deploy*`.

| jakość | `rust.png` | `map.json` | `scene.json` |
|---|---|---|---|
| medium | 129/129 identyczne | 129/129 | 128/129 |
| high | 129/129 identyczne | 129/129 | 128/129 |

Identyczne są też `rust_before.png` (3) i `rust_lit` / `rust_dark` scen z warstwą cienia. Jedyna różnica `scene.json` to `battle_siege`: pole `battle.opts.deployPlayerSide: "atk"` z D1-70 (znane z Final Control r1).

### Web compare

- `run.sh` `WEB_COMPARE_SCENES=all` medium: rc 0, wszystkie 129 scen w progach. High: rc 0, 129 scen. Progi bez zmian.
- Negatywy po scaleniu (medium), wszystkie rc 1:
  - `battle_deploy_drag` bez `outline` (czerwone krawędzie, SSIM 0.65-0.72) i z `ghost-colour`;
  - `battle_deploy_hover` bez `ring@` oraz `edge-swap` na danych (`compareLines`, 2 różnice);
  - `battle_orders` bez `order@` i z `order-color`;
  - `battle_orders_preview` z `order-reversed`.

### Bramki

- renderer `cargo test --features gpu -- --test-threads=1`: 1036 passed, 0 failed, 3 ignored; bez cech: 878 passed, 0 failed, 2 ignored.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i z `gpu`), `fmt --check`, `cargo +1.88 check --all-targets` (oba): czyste.
- `src-tauri --features gpu3d`: clippy rc 0; `test --lib`: 486 passed, 0 failed, 14 ignored.
- `rust-port/client cargo test`: 305 passed, 0 failed.
- `check-web-compare-high.mjs`: rc 0 (129/129). `git diff --check 500b84059c HEAD`: czysty.
- `bramki-przed-push.mjs` (szybkie, z `actionlint` i `shellcheck` w PATH): czerwonych brak, więc nie było czego porównywać z samym wip. Zielone m.in. `actionlint`, `shellcheck-sledzone`, `rust-testy-po-lint`, `ignorowane-testy`, `frontend-v2-testy-node`.
- `i18n-kod-en` w tym skrypcie: „nie sprawdzono” (żadna strona ostatniego scalenia nie leży na linii wip, bo D1-69 jeszcze tam nie ma). Sprawdzone bezpośrednio: `check-new-code-en.mjs --mode error --base 500b84059c` daje 0 trafień i 3 ostrzeżenia nieblokujące (ID tematu w komentarzach).

## BLOKADY / UWAGI

1. Po scaleniu wip poszedł dalej (`5018a5b10b`: D2 w `src-tauri` i frontendzie, dokumenty; bez `rust-port/renderer`). `git merge-tree` z HEAD: bez konfliktów. Nie scalałem; bramki `src-tauri` dotyczą stanu z `500b84059c`.
2. Uwagi z r1 bez zmian: okno gry nie uruchamia fazy rozstawiania; ramki i numery grup to poz. 71.

Własne katalogi `target`, `node_modules`, `gen` i worktree baz usunięte. Worktree tematu zostaje.

## RUNDY
2/10.

## NASTĘPNY KROK
Evaluator.

## DEPLOY/PUSH: NIE WYKONANO
