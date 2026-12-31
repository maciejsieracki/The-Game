# R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231 (D3-64)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: 8a8d6d0ba0 (wip) · gałąź claude-wip/d3-licznik-poddania

## GOAL
Most podaje liczbę tur do poddania obleganego miasta (przy znaczniku oblężenia i dla panelu), liczoną przez silnik jak web (pin 07d2fbd72: main.ts ok. 17539, 17577, 17602, gra/src/game/siege-surrender-forecast.ts ok. 96). Tylko dane i komenda; bez UI (D2).

## Kroki (wszystkie w tej rundzie)
1. git show 07d2fbd72:gra/src/game/siege-surrender-forecast.ts i main.ts: tabela "element prognozy -> reguła weba (linia) -> co silnik już liczy (rust-port/engine/src/domain/siege_starvation.rs i sąsiednie) -> jest/brak". Czego stan silnika nie niesie, nie zgaduj: nazwana luka w DTO. Nie zmieniaj reguł rozgrywki (to D6).
2. Wzorzec zapytania jak GetCityPanel/GetDiploList w rust-port/engine/src/bridge.rs; logika w nowym module domain/ korzystającym z funkcji siege_starvation; mgła i widoczność jak web (podaj linie).
3. Testy z oczekiwaniami z kodu weba (wywołaj funkcję weba z pinu dla wektorów, jeśli się da): miasto oblegane, nieoblegane, głód zaczęty/niezaczęty, brak miasta. Jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, zmiana zachowania siege_starvation.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 zapytanie działa przez most (test kontraktu). K3 testy z kroku 3 zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc i testy kontrolera; node tools/bramki-przed-push.mjs --base 8a8d6d0ba0 kod 0; git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-podd), usunięty po bramkach; maszyna ma mało pamięci przy trzech tematach: kompiluj z -j2, przerwanie SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu.
