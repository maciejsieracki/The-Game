# DISPATCH R-CLAUDE-R3D-D3-CLIPPY-1101-OVERLAYS-20261224 (dział D3 SILNIK-DTO, pozycja 56)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: zlecenie orkiestratora 2026-12-24: clippy Rust 1.101 na runnerach CI odrzuca jedną linię silnika.
BAZA: bd3742fcca27f045a27239868b2ea69f4db6ce5f (wip).

## GOAL
rust-port/engine przechodzi clippy na Rust 1.101 i 1.100.1 oraz kompiluje się na 1.88, a zachowanie kodu się nie zmienia.

## ZADANIE
rust-port/engine/src/domain/ai_turn_core/overlays.rs ok. :231: `city.is_some_and(&ends_threat)` → bez zbędnego `&`. Nic więcej.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. `cargo +1.101.0 clippy --all-targets -- -D warnings` w rust-port/engine: PRZED czerwone tylko na tej linii, PO zielone. Jeśli 1.101 zgłasza w engine coś jeszcze, wymień to w raporcie i popraw tylko, gdy to równie mechaniczna zmiana jednej linii bez zmiany zachowania.
2. `cargo +1.100.1 clippy --all-targets -- -D warnings` zielone; `cargo +1.88.0 check --locked` zielone.
3. Testy tury AI, które wchodzą w ten kod, zielone przed i po (wskaż grupę suite_gNN), --lib i suite_guard zielone.
4. Zmierz tym samym clippy 1.101 także view-model, client i renderer; znaleziska tylko zgłoś (pakiet, plik:linia), nie poprawiaj.
5. Diff kodu: tylko overlays.rs (albo linie z kryterium 1).

## ALLOWLISTA
rust-port/engine/src/domain/ai_turn_core/overlays.rs; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-CLIPPY-1101-OVERLAYS-20261224/.
NIE: zakaz allow(clippy::...), zmian wersji w CI i rust-toolchain (D5-58), gra/, WERSJE.md, playbook.json.

## BRAMKI
Jak w kryteriach oraz cargo fmt --check i git diff --check. Toolchainy 1.88.0, 1.100.1 i 1.101.0 są zainstalowane. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w scratchDir (clippy1101-*), usunięty po bramkach. Długie przebiegi puszczaj w tle i czekaj na wynik.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „zielone” bez kodu wyjścia i wersji (cargo +X clippy --version) w raporcie.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.

# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
