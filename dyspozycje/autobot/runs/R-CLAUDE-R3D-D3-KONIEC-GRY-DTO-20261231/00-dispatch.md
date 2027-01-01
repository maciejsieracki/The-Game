# R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231 (D3-75)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: ef290a2946 (wip) · gałąź claude-wip/d3-koniec-gry

## GOAL
Zwycięstwo lub porażka z danymi ekranu końca (rodzaj, tura, udział Mocy, epoka, cywilizacja) dociera z silnika w odpowiedzi po turze (i zapytaniem), jak web (pin 07d2fbd72: gra/src/main.ts ok. 34027 i 43488-43494, gra/src/ui/victoryScreen*.ts). Tylko dane; bez UI (D2). Reguł zwycięstwa nie zmieniaj ani nie dopisuj (gameplay to D6).

## Kroki (wszystkie w tej rundzie)
1. git show 07d2fbd72 powyższe: tabela "pole ekranu -> reguła weba (linia) -> źródło w silniku -> jest/brak". Sprawdź, czy silnik w ogóle rozstrzyga koniec gry (szukaj victory/defeat/game_over w rust-port/engine/src). Czego nie rozstrzyga lub stan nie niesie: nazwana luka w DTO i wpis "braki dla D6" w raporcie, nie zgadywanie.
2. Wzorzec jak istniejące zapytania i dane po turze w rust-port/engine/src/bridge.rs; logika w domain/; typy w view-model; dekoder TS w controller/.
3. Testy z oczekiwaniami z kodu weba: brak końca, porażka, zwycięstwo (dla tego, co silnik rozstrzyga); jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 dane przechodzą przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc i testy kontrolera; node tools/bramki-przed-push.mjs --base ef290a2946 bez czerwonych (kod zapisany); git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-kon), usunięty po bramkach; cargo z -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (rozstrzygnięte).
