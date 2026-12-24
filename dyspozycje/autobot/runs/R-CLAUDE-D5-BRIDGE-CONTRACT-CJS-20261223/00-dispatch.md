# 00-dispatch — R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223

TEMAT: R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: acf85d14e875016f36888e36586e8646d0890f4f
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bridge-cjs, gałąź claude-wip/d5-bridge-cjs

## WYZWALACZ
Zgłoszenie D3 przez orkiestratora: tests/bridge_contract.cjs (korzeń repo) jest czerwony. Recon na BAZIE: linia 86 wymaga dosłownie `generate_handler![engine_command]`, a src-tauri/src/lib.rs:428–437 rejestruje dziś 8 komend (engine_command, render_session, settings::get_language_setting, settings::set_language_setting, get_map_view, set_map_view, focus_map3d, gpu3d_input). Linia 273 tego pliku używa tego samego starego napisu w mutacji. Test Rust rust-port/engine/tests/bridge_contract.rs:1633 sprawdza już listę komend inaczej (naprawa D5-4).

## NAJPIERW — stan PRZED
1. Uruchom `node tests/bridge_contract.cjs` na BAZIE: kod wyjścia, miejsce błędu, czas. Jeśli po obejściu linii 86 wychodzą dalsze błędy, wypisz wszystkie.
2. Ustal, co ten plik sprawdza ponad test Rust, kto go uruchamia (workflow, skrypty, dokumenty) i czemu nikt nie zauważył czerwieni.

## GOAL
tests/bridge_contract.cjs jest zielony na aktualnym kodzie i nadal wykrywa naruszenie kontraktu mostu: brak lub usunięcie engine_command oraz niezatwierdzoną nową komendę.

## KRYTERIA KOŃCA (binarne)
- K1: asercja rejestracji komend porównuje pełny zbiór komend z jawną listą w teście (kolejność i formatowanie bez znaczenia, ścieżki modułów uwzględnione), spójną z listą w bridge_contract.rs. Rozbieżność obu list ma dawać błąd albo mieć jedno źródło.
- K2: mutacja z okolic linii 273 dostosowana do obecnego lib.rs i nadal czerwieni; dodatkowo mutacje: usunięty engine_command, dodana nieznana komenda.
- K3: pozostałe asercje bez osłabienia. Jeśli któraś inna też jest nieaktualna: popraw tylko do stanu zgodnego z kodem na wip, z uzasadnieniem i commitem, który zmienił kod. Jeśli różnica wygląda na błąd w kodzie, nie w teście, NIE zmieniaj testu, opisz ją.
- K4: test działa w CI: krok w istniejącym lub nowym lekkim workflow, z wyzwalaczami na src-tauri/src/**, rust-port/engine/src/bridge.rs, tests/bridge_contract.cjs i na pliki, które test czyta. Jeśli czas przekracza ok. 10 min, zaproponuj podział na szybką część kontraktową i resztę; nie pomijaj niczego po cichu.
- K5: test sprząta po sobie i nie zostawia zmian w repo.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz zastąpienia asercji wyrażeniem, które przejdzie dla dowolnej listy komend. Każda zmieniona asercja musi mieć pokazaną mutację, po której czerwienieje.

## ALLOWLISTA
tests/bridge_contract.cjs, .github/workflows/** (jeden nowy plik albo krok w tauri-gpu3d.yml lub rust-lint.yml; nie rust-engine.yml i nie frontend-v2.yml, bo zmieniają je poz. 24 i 28), raporty w runs/<ID>/. Bez zmian w src-tauri/src i rust-port/engine (testy silnika przebudowuje poz. 24).

## BRAMKI
node tests/bridge_contract.cjs exit 0, mutacje czerwone, actionlint (/usr/local/bin), tools/cargo-locked-check.mjs, git status czysty po teście, git diff --check.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
