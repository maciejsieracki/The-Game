# R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231 (D3-69)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: a8df7c34d4 (wip) · gałąź claude-wip/d3-lista-armii

## GOAL
Most udostępnia zapytanie o listę armii gracza (stos, ruch, HP, garnizon, czuwanie, auto-eksploracja) liczoną przez silnik, zgodnie z webem (pin 07d2fbd72: main.ts ok. 8218, ui/armyListHud.ts ok. 24). Tylko dane i komenda; bez UI i rysowania (D2).

## Kroki (wszystkie w tej rundzie)
1. git show 07d2fbd72:gra/src/main.ts i gra/src/ui/armyListHud.ts: tabela pole -> reguła weba (linia) -> źródło w silniku -> jest/brak. Sprawdź też, co src-tauri/frontend-v2 składa dziś samo ze stanu. Czego stan silnika nie niesie (flagi czekają na D6-74 i D6-28), nie zgaduj: wpisz jako nazwaną lukę w DTO (gaps), nie jako false/0.
2. Wzorzec jak GetCityPanel/GetDiploList: wariant w rust-port/engine/src/bridge.rs, logika w nowym module rust-port/engine/src/domain/, typy w view-model jeśli tak robi wzorzec, kontrakt tests/bridge_contract.rs (i tests/bridge_contract.cjs, jeśli nowa komenda powłoki), typy i dekoder TS w src-tauri/frontend-v2/src/controller/. Teksty dla gracza jako klucze.
3. Testy z oczekiwaniami wyprowadzonymi z kodu weba (linie w teście): kilka armii, jednostka w garnizonie, czuwająca, obca armia i jednostki innych graczy nie trafiają na listę, pusta lista; kolejność jak w webie. Jedna mutacja (usunięcie filtra właściciela) czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, linie w mod.rs, widoczność istniejących funkcji), rust-port/view-model/src/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/src/ (rejestracja, jeśli potrzebna), src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs.

## Kryteria końca (binarne)
K1 tabela pól w raporcie. K2 zapytanie działa przez most (test kontraktu). K3 testy z kroku 3 zielone, mutacja czerwona. K4 engine: testy tematu i --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked (engine); front tsc i testy kontrolera; node tools/bramki-przed-push.mjs --base a8df7c34d4 kod 0; git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-armie), usunięty po bramkach. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka commitów "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu.
