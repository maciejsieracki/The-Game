STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 5/10, ten sam ID i gałąź claude-wip/d6-marsz-bitwa
GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web tryLaunchMarchAttack → openPlayerMapUnitAttack (pin 07d2fbd72), a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie co w webie.

ODPOWIEDZI NA ZARZUTY EVALUATORA r5 (27-evaluator-r5.md):

1. PRZYJMUJĘ — sweep fortu nie przenosił cudów świata. Poprawka:
   - rust-port/engine/src/domain/field_battle.rs, `sweep_fort_captures` (ok. linii 503-549): przed zdobyciem `let wonder_before = wonder_snapshot(state);` (odpowiednik web `beginWonderTransferWatch()`, main.ts:16116); po `apply_fort_capture_by_occupation` wynik trafia do `let events = ...`; po zapisie właściciela fortów `if !events.is_empty() { settle_wonders(state, wonder_before.as_ref()); }` (odpowiednik `settleWonderTransfer` po `if (evs.length === 0) return 0`, main.ts:16118-16124).
   - rust-port/engine/src/domain/city_capture_apply.rs: `wonder_snapshot` i `settle_wonders` z `fn` na `pub(crate) fn` (ta sama logika, bez zmiany działania zdobycia miasta; `city_capture_apply` nadal używa ich w liniach 1546/1628 i 1888/1920).
   - Test K3: rust-port/engine/tests/p6_marsz_bitwa.rs, `k3_wonder_on_captured_fort_hex_passes_to_the_attacker` (nowy, przed `k3_same_game_same_outcome`): ta sama pętla 12 tur co test fortu, cud „wonder-on-fort-hex” na hexie (2,0) fortu, właściciel ENEMY. Asercja: gdy fort przechodzi na HUMAN, cud też na HUMAN; gdy fort zostaje, cud zostaje u ENEMY; `captures > 0`. Bez poprawki (baza bez wywołania settle) każde zdobycie fortu zostawiałoby cud u ENEMY, więc test byłby czerwony.
   - Dowód: `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa` → 30 passed, 0 failed (w tym nowy test). Wynik testu surowy: `test result: ok. 30 passed; 0 failed; 0 ignored; 0 measured; 384 filtered out; finished in 28.20s`.

2. PRZYJMUJĘ — nagłówek field_battle.rs był nieprawdziwy.
   - Usunięto z listy odstępstw pozycję „fort capture by occupation” (poprzednio linie 47-50; teraz nie ma jej w pozycji 6). Dowód: `git diff` pokazuje usunięcie czterech linii „fort capture by occupation … but the battle path does not call it”.
   - Dodano pozycję 17 K8 (field_battle.rs, nagłówek, ok. linii 100-111): co jest przeniesione (zdobycie fortu/posterunku przez `apply_fort_capture_by_occupation`, `fort_territory.rs:134`; watch cudów; settle tylko przy zdobyciu) oraz co nie jest przeniesione, z linią webu:
     (a) `refreshFog()` po zdobyciu fortu gracza — main.ts:16134 (`if (evs.some(e => isMe(e.newOwnerId) || isMe(e.prevOwnerId))) refreshFog();`), R-WEB-FORT-VISION-FOG-Q1; port liczy widoczność na żądanie (komentarz playable_movement.rs:748; playable.rs:2260 o warstwach eksploracji);
     (b) `markCityStateDirty()` — main.ts:16132; `refreshTerritoryBorderOverlay()` — main.ts:16125 (cache UI);
     (c) hinty `showHintMessage` i linia `console.log` — main.ts:16126-16131 (UI);
     (d) powiadomienia o cudach (`showWonderCompletedNoticeDeferred`) — `settle_wonders` zwraca tylko identyfikatory przeniesionych cudów.
   - Uwaga do zarzutu: Evaluator podał refreshFog jako main.ts:16137-16139. Sprawdzone grep-em na pinie 07d2fbd72: `refreshFog();` jest w linii 16134, a funkcja `sweepFortCaptures` zaczyna się w linii 16114. Zapisano linię 16134.

3. PRZYJMUJĘ — zdanie „Port robi to samo” w raporcie operatora było niepełne. Dopisano sekcję „UZUPEŁNIENIE (obrona r5, zarzut 3)” w dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/26-operator-r5.md: warunek wywołania sweepu zgodny z webem, skutki zdobycia (cudy) dopisane w poprawce, fog/markCityStateDirty/hinty w K8 poz. 17.

ZMIANY/COMMIT: commit w worktree tematu (gałąź claude-wip/d6-marsz-bitwa), pliki dodane konkretnie (bez git add -A):
- rust-port/engine/src/domain/field_battle.rs (sweep z watchem cudów, nagłówek: usunięta pozycja fortu, nowa K8 poz. 17, import `city_capture_apply::{settle_wonders, wonder_snapshot}`)
- rust-port/engine/src/domain/city_capture_apply.rs (`pub(crate)` dla `wonder_snapshot`, `settle_wonders`)
- rust-port/engine/tests/p6_marsz_bitwa.rs (test `k3_wonder_on_captured_fort_hex_passes_to_the_attacker`, import `PlayablePlacedWonder`, formatowanie rustfmt)
- dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/26-operator-r5.md (uzupełnienie)
- dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/28-obrona-r5.md (ten raport)
Nieruszone: gra/, WERSJE.md, render, mapgen, gpu3d, dane; plik 27-evaluator-r5.md (untracked, nie należy do tej zmiany) nie został dodany.
Allowlista: rust-port/engine/src/domain/** i tests/** oraz runs/ — mieści się.

TESTY:
- `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa` (CARGO_TARGET_DIR prywatny w .target worktree): 30 passed, 0 failed (w tym nowy test k3 cudów i wszystkie K1-K6 testy D6).
- `cargo +1.100.1 fmt --check` (rust-port/engine): exit 0 (po `cargo fmt` poprawiono jedną asercję w nowym teście; diff zmienia tylko ten test).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): exit 0, bez ostrzeżeń.
- `node tools/i18n/check-new-code-en.mjs --base e8115e5f29 --mode error`: 0 trafień (new-code-en), 33 ostrzeżeń nieblokujących (ten sam ID rundy i nazwy plików p6_marsz_bitwa*, zgodnie z dopiskiem 3 rundy 5); exit 0. W nowych liniach brak polskich znaków (sprawdzone grep-em na dodanym diffie).
- NIE uruchomiono w tej obronie: pełny `cargo test --locked --no-fail-fast` (ok. 5477 s w raporcie operatora; zmiana dotyczy domeny field_battle i dwóch funkcji `pub(crate)`, więc wpływ na inne testy jest ograniczony, ale nie zweryfikowany), suite_g01 (p4_1h_move_q6), bridge_contract, tsc, `node tools/bramki-przed-push.mjs --base <wip>`. Wyniki Evaluatora dla bridge_contract (70 passed) i suite_g08 (412 passed przed tą poprawką) pochodzą z jego oceny na b1cdef259e, nie z tego commita. Final Control albo integracja powinni uruchomić pełną bramkę przed READY_FOR_DEPLOY.

BLOKADY: brak wspólnych blokad po stronie obrony. Pełna bramka nie została powtórzona w tej rundzie (patrz TESTY). Pozycja 8 (obóz barbarzyńców) pozostaje nazwaną luką zgodnie z dopiskiem rundy 5 — nie jest tu zmieniana.

RUNDY: 5/10 (obrona w rundzie 5; po poprawce wymagany Evaluator r6 i Final Control). Brak decyzji do właściciela: wszystkie trzy zarzuty rozstrzygnięte wg webu (main.ts:16114-16134).

NASTĘPNY KROK: Evaluator r6 (ten sam ID): weryfikacja commita, test k3 cudów, pełna bramka silnika (cargo test --locked --no-fail-fast, clippy, fmt) i `node tools/bramki-przed-push.mjs --base <dołączony wip>`; potem Final Control.

DEPLOY/PUSH: NIE WYKONANO (brak push, brak PR, brak merge do wip; gra/ nietknięte; WERSJE.md nietknięte).
