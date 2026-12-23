STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WORK-TAX-ZERO-20261223
GOAL: `tax_for_work_amount` i `convert_work_pool_to_tax` bitowo równe webowi (pin 07d2fbd72), ze znakiem zera, niezależnie od wersji rustc.
MODEL/EFFORT: opus/low

ZMIANY/COMMIT: jeden commit z tym raportem (SHA w meldunku).
- `engine/src/domain/work_tax.rs`: cztery `x.max(0.0)` zamienione na istniejące `js_math::js_max0`; poprawiony opis w nagłówku.
- `engine/tests/p6_repin_d_work_tax_edge.rs`: dodany test `negative_zero_inputs_give_positive_zero`. Istniejące asercje i wektory bez zmian.
- `logs/k5-candidates.txt`: lista K5.

PRZYCZYNA (K1)
- Web (`work-tax.ts:8-12`) liczy `Math.max(0, Math.floor(work))`. Node dla work = -0 daje +0.
- Rust 1.100.1 przed poprawką: -0.0; Rust 1.97.0: +0.0. `f64::max` nie gwarantuje znaku zera.
- Na 1.100.1 padają 22 z 484 wektorów `tax`: wszystkie z w = -0, dla każdego r. Wektory z r = -0 i w różnym od -0 przechodziły.
- Pojedyncze `(-0.0).max(0.0)` w teście na 1.100.1 dało +0.0, a w `tax_for_work_amount` -0.0. Wynik zależy więc od miejsca w kodzie, nie tylko od wersji. Mechanizmu w kompilatorze nie badano.
- `convert_work_pool_to_tax` nie padał na żadnej wersji. Zmiana jest tam zapobiegawcza.

TESTY (własne uruchomienia, Linux)
| | 1.97.0 | 1.100.1 |
|---|---|---|
| PRZED, testy istniejące (13 + 3) | 16 PASS | 15 PASS, 1 FAIL (`edge_tax_for_work_amount_bitexact`) |
| PRZED, nowy test | PASS | FAIL, 9 niezgodności, wszystkie w `tax` |
| PO (13 + 4) | 17 PASS | 17 PASS |

- Pełny zestaw engine PO, 1.100.1 (`--all-targets --no-fail-fast`): exit 0; 4832 passed, 0 failed, 2 ignored.
- Clippy `--all-targets -D warnings` 1.100.1: exit 0. `fmt --check` 1.100.1: exit 0.
- NIE_ZMIERZONO: Windows; pełny zestaw na 1.97.0; pełny zestaw na bazie (po zmianie nic nie pada, więc nie było czego porównywać).

KANDYDACI K5 (nie zmieniano)
Lista pochodzi z wyszukiwania tekstowego. Dla żadnej pozycji nie sprawdzono, czy -0.0 tam dociera ani co robi web.
- A: 112 linii `.max(0.0)` lub `0.0.max(x)` w 35 plikach poza work_tax, w tym także komentarze i `js_math.rs`. Najwięcej w `diplomacy.rs` (34).
- Najbliższy wzorzec, czyli zaokrąglenie i potem `max(0.0)`: `diplomacy.rs:1264,2048,2171,3143`, `diplomacy_basket.rs:55`, `brake_power_rest.rs:162`, `player_order_move_gate.rs:80`, `city_capture_apply.rs:1169`, `siege_capital_plunder.rs:561,625`, `siege_battle_adapter.rs:352`, `siege_battle_adapter_unit.rs:419`.
- B: warianty `js_*_std`, z opisu bez gwarancji znaku zera: `okolica`, `pathfinding`, `civ_matrix`, `order_effects_lane`, `roads`, `territory`, `siege_capital_plunder`. `js_math.rs` zabrania ujednolicania bez osobnej decyzji.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
