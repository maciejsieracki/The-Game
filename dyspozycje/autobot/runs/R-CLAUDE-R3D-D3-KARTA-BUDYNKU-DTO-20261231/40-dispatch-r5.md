# DISPATCH RUNDA 5/10 — R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (civBonusy + domknięcie)
WYZWALACZ: runda 4 zakończona DECISION_REQUIRED (pkt 3-7). D3 rozstrzyga je według zasady WEB ROZSTRZYGA i jako sprawy inżynierskie. NIE zadawaj ich ponownie.
BAZA RUNDY: HEAD tej gałęzi.

## ROZSTRZYGNIĘCIA (wiążące, nie są zarzutem)
- pkt 3 (ledger wyłączeń buildingAdapter 83 -> 147) i pkt 4 (pliki tools/ i Cargo.toml [[test]] poza literą allowlisty): PRZYJĘTE; wymagane przez bramki. Allowlista niniejszym je obejmuje.
- pkt 5 (prefetch 107 zapytań): PRZYJĘTY mechanizm; zmierz czas jednego pełnego prefetchu w trybie release (test/pomiar po stronie silnika wystarczy) i zapisz liczbę. Nie optymalizuj.
- pkt 6 (parytet c4 z edb8fb56 i repin-ui2d): różnice wynikające z zachowania weba na pinie 07d2fbd72 są PRZYJĘTE. W raporcie wykaż, że nowe różnice pochodzą tylko z tego.
- pkt 7 (civBonusy): IMPLEMENTUJ, bo web to robi.

## ZADANIE
0. Zacommituj niezacommitowane raporty 19 i 21 w runs/ tego ID.
1. civBonusy jak w webie: civBonusyForOwnerId (gra/src/main.ts przy 07d2fbd72; civMatrixBonusyForCivKey + civProductionCostBonusyForCivKey). Klucz cywilizacji właściciela ze stanu sesji do BuildingCardQuery i do kosztu/efektów karty; silnik ma civ_bonusy_for_civ_key (domain/economy_city_fns.rs ok. 249) i owner_cost_markers. Usuń GAP_CIV_BONUSY tylko jeśli wszystkie pola weba są pokryte; inaczej nazwij brakujące pole plik:linia.
2. Wektory z weba na pinie dla co najmniej dwóch cywilizacji z premią i jednej bez; test czerwienieje po mutacji (usunięcie premii).
3. Karta poza panelem miasta: sprawdź, co web pokazuje w tym miejscu; jeśli liczby, pobierz je tak samo (bez mocka), jeśli nie ma takiego wejścia, zapisz plik:linia.
4. Komentarze i nazwy testów po angielsku.

## KRYTERIA (PRAWDA/FAŁSZ)
1. Wartości karty dla cywilizacji z premią równe webowi (wektory zielone, mutacja czerwona).
2. Bramki zielone: cargo test (engine całość, view-model, client, renderer, src-tauri lib), fmt i clippy -D warnings (cargo +1.100.1), cargo +1.88.0 check --locked, node tests/bridge_contract.cjs, front tsc, npm run check, node --test, harness:i18n, node tools/bramki-przed-push.mjs (kod 0; kod wyjścia zapisany).
3. Pomiar prefetchu w raporcie.

## ALLOWLISTA
rust-port/engine/**, rust-port/view-model/**, src-tauri/src/**, src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/**, tools/bramki-przed-push.map.json, tests/bridge_contract.cjs, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## REGUŁY
CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach; testy >2 h setsid nohup; node frontu bez równoległej kompilacji cargo (NODE_OPTIONS=--max-old-space-size=4096). Zakaz pkill/killall po wzorcu, git add -A, push, uruchamiania natywnej aplikacji. Raporty po polsku. Stopka commitów dokładnie "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (reguła projektu ma pierwszeństwo przed domyślną atrybucją).
