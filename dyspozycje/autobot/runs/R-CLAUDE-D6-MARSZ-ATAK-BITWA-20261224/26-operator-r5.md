STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 5/10, ten sam ID i gałąź claude-wip/d6-marsz-bitwa
GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web tryLaunchMarchAttack → openPlayerMapUnitAttack (pin 07d2fbd72), a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie co w webie.

ZMIANY/COMMIT:
- Dołączony świeży wip: `git fetch origin rust-port-wip/civ3-claude-20261220` → e8115e5f29 (zawiera fba0026e82, D3-42). Merge 3a8c633418 (konflikt tylko w rust-port/engine/tests/suites/{README.md,g08..g12.rs}, rozwiązany `--theirs` i przegenerowany `python3 tests/suites/generate.py`; `--check` zielony).
- Commit ca0cfd1f97 (zmiana kodu rundy 5), pliki allowlisty:
  - rust-port/engine/src/domain/field_battle.rs: nowa funkcja `sweep_fort_captures` (wołana w `resolve_field_battle_auto` po `apply_movement`, przed zamknięciem skutków zwycięzcy) wywołuje `fort_territory::apply_fort_capture_by_occupation` z kolejnością webu `sweepFortCaptures` (main.ts:34615; logika fort-territory.ts:331). Wrogość przez `brake_war_effects::war_partners` (stan wojny z `state.war`), barbarzyńcy poza stanem, więc filtr zawsze fałszywy. Zapis właściciela z powrotem do `state.forts`.
  - rust-port/engine/tests/p6_marsz_bitwa.rs: nowy test `k3_fort_on_battle_hex_is_captured_only_when_attacker_stands_alone` (12 tur, drugi człowiek na hexie startu żeby atakujący mógł wygrać, wymagane co najmniej jedno zdobycie; niezmiennik: fort przechodzi tylko, gdy atakujący stoi sam na hexie).
  - Commit tylko przez `git add` konkretnych plików; `cargo fmt --check` zielony.
- Ścieżka web: sweepFortCaptures w webie wykonuje się po każdym rozstrzygnięciu applyMapBattleOutcome (nie tylko przy zwycięstwie atakującego). Port robi to samo dla każdego rozstrzygnięcia z wynikiem (Attacker, Defender, Tie); przy braku siły (None) silnik wychodzi wcześniej, tak jak wcześniej. Dispatch mówi „w ścieżce zwycięstwa”; rozstrzygnięto według webu (kod web: main.ts:34615 bez warunku na mapWinner).
- Punkt 3 dispatchu (nazwy i18n): nazwy plików p6_marsz_bitwa* i identyfikatory zostają. Skrypt wektorów K3 `tests/p6_marsz_bitwa_gen.mjs` i `p6_marsz_bitwa_vectors_check.py` pozostają poza CI (uwaga dla integratora).
- Commit z raportem: patrz sekcja NASTĘPNY KROK (raport w tym samym worktree).

TESTY (pełne wyniki z bramek, worktree d6-marsz, baza e8115e5f29, `node tools/bramki-przed-push.mjs --base e8115e5f29 --pelne`, log poza repo):
- git-diff-check: ZIELONA
- i18n-kod-en (tools/i18n/check-new-code-en.mjs --mode error): ZIELONA, new-code-en: 0 hit(s), 33 ostrzeżeń (nieblokujące). Większość to słowo „BITW” z identyfikatora rundy R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 w komentarzach; kilka to nazwy modułów `ruch_jednostka_of`/`jednostk`. Nie zmieniałem, bo bramka je klasyfikuje jako ostrzeżenia, a identyfikator zostaje.
- bridge-contract-engine (`cargo test --locked --test bridge_contract`): ZIELONA (czerwona bramka bridge-contract-cjs z r4 naprawiona w wip fba0026e82; tu zielona).
- bridge-contract-cjs: ZIELONA (1591.9 s).
- bridge-contract-listy-komend: ZIELONA.
- frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate): ZIELONA. tsc --noEmit zielony.
- frontend-v2-testy-node: ZIELONA.
- frontend-v2-newgame-rust-path: ZIELONA.
- frontend-ci-sciezki-testy: ZIELONA.
- engine-inputs-clippy: ZIELONA.
- engine-clippy (`cargo clippy --locked --all-targets -- -D warnings`): ZIELONA.
- engine-testy (`cargo test --locked --all-targets`, pełny test silnika, bez logów w repo): ZIELONA (5477.6 s). Test K3 nowy: zielony. Wcześniejszy suite_g08 `k3_fort...` uruchomiony osobno: zielony.
- client-testy: ZIELONA. client-clippy: ZIELONA.
- src-tauri-clippy (`cargo clippy --locked --all-targets -- -D warnings`, po lokalnym `npx vite build` w src-tauri/frontend-v2, bo bramka wymaga dist): ZIELONA. Dist usunięty po bramce.
- MSRV 1.88.0 (lokalnie, nie pełna macierz msrv.yml): `cargo +1.88.0 check --locked --lib --tests` w rust-port/engine: ZIELONA; `cargo +1.88.0 check --locked --all-targets` w rust-port/client: ZIELONA; `cargo +1.88.0 check --locked` w src-tauri: ZIELONA. view-model i i18n kompilują się jako zależności.
- cargo fmt --check (rust-port/engine): ZIELONA.
- Toolchainy: `cargo +1.100.1` dla bramek engine/suite; `cargo +1.88.0` dla MSRV. rustup default nie zmieniany.
- Krok `tauri-*`, `rust-engine.yml`, `msrv.yml`, `frontend-v2.yml` (tylko CI): nie uruchamiane lokalnie (Windows, GPU, Playwright); CI to zrobi.
- Dodatkowo bramka `node tools/bramki-przed-push.mjs` (tryb szybki) zielona na tym samym bazowym commicie przed uruchomieniem pełnego.

BLOKADY: brak. Brak pytań do właściciela (dispatch: „Pytań do właściciela nie ma”); punkty rozstrzygnięte według webu, z liniami w kodzie.
Zostają nazwane luki (bez zmian, zgodnie z dispatchem): obóz barbarzyńców (poz. 8, `barbarians::destroy_camp_at` nie wołany na ścieżce bitwy; właściciel barbarzyński poza PlayableState), łup (D6-55), weteran (D6-56), kronika (D6-50), militia, oblężenia po bitwie (`validate_active_sieges`), sceny pola bitwy (część B).

RUNDY: 5/10 (ta runda). Poprzednio: r4 zakończona obroną, FC r3 i Evaluator r4. Limit 5 rund nie jest przekroczony (LIMIT-5-EXCEEDED nie dotyczy, bo r5 jest w limicie 10 dispatchu z dopiskami).

NASTĘPNY KROK: Evaluator r5 (ten sam ID) weryfikuje commit ca0cfd1f97 i merge 3a8c633418, zwłaszcza: (a) sweep fortu zgodny z web (kolejność po rozstrzygnięciu, brak warunku na zwycięzcę), (b) test k3_fort... sprawdza niezmiennik, nie ustawia stanu ręcznie poza zaplanowanym scenariuszem 2 jednostek, (c) bramki pełne zielone na bazie e8115e5f29. Potem Final Control r5. Integracja i READY_FOR_DEPLOY należą do orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO (brak push, brak PR, brak merge do wip; gra/ nietknięte; WERSJE.md nietknięte).

## UZUPEŁNIENIE (obrona r5, zarzut 3 z Evaluatora r5)
- Zdanie „Port robi to samo” było prawdziwe dla warunku wywołania sweepu (każde rozstrzygnięcie), ale nie obejmowało skutków zdobycia fortu: cudów świata na terytorium. Web `sweepFortCaptures` (main.ts:16116-16124) owija zdobycie watchem cudów (`beginWonderTransferWatch` przed, `settleWonderTransfer` po zdobyciu). Port dodał to w `sweep_fort_captures` (field_battle.rs, ok. 503-549) przez `wonder_snapshot` i `settle_wonders` z `city_capture_apply.rs`; settle tylko gdy zdobyto co najmniej jeden fort.
- Skutki sweepu nieprzeniesione do portu (fog, markCityStateDirty, hinty, powiadomienia o cudach) opisano w K8, pozycja 17 nagłówka field_battle.rs.
- Test: `k3_wonder_on_captured_fort_hex_passes_to_the_attacker` (tests/p6_marsz_bitwa.rs), 12 tur, cud na hexie fortu, asercja przejścia cudu razem z terytorium.
