# R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231 (D3-70)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: 7b3ae882e3 (wip) · gałąź claude-wip/d3-pasek-gorny

## GOAL
Most podaje stan paska nad mapą (tura, epoka, skarb, żywność, nauka, praca, kultura, wojny) liczony przez silnik jak web (pin 07d2fbd72: gra/src/main.ts ok. 22222, gra/src/ui/hud.ts ok. 91). Tylko dane i komenda; bez UI (D2).

## Kroki (wszystkie w tej rundzie)
1. git show 07d2fbd72:gra/src/ui/hud.ts i main.ts: tabela "pole paska -> reguła weba (linia) -> źródło w silniku -> jest/brak". Czego stan nie niesie (pola D6), nie zgaduj: nazwana luka w DTO, nie zero. Nie zmieniaj reguł rozgrywki. Sprawdź, czy istniejące zapytania/klatka nie niosą już części pól i użyj tych samych funkcji.
2. Wzorzec jak GetCityPanel/GetDiploList w rust-port/engine/src/bridge.rs; logika w nowym module domain/; typy w view-model; dekoder TS w controller/.
3. Testy z oczekiwaniami wyprowadzonymi z kodu weba (linie w teście); gracz-fotel vs obcy; jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 zapytanie działa przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc i testy kontrolera; node tools/bramki-przed-push.mjs --base 7b3ae882e3 bez czerwonych (kod zapisany); git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku (bramka i18n-kod-en). CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-pasek), usunięty po bramkach; cargo z -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (rozstrzygnięte, nie jest zarzutem).
