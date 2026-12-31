# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: 89691554c8 (wip) · gałąź claude-wip/d3-podpowiedz

## GOAL
Most udostępnia zapytanie o treść podpowiedzi heksa (q, r) dla okna 3D: teren, złoże, ulepszenie, rzeka, plony, z regułami mgły jak web (pin 07d2fbd72: main.ts ok. 6788, ui/hexContextTooltip.ts ok. 492). Dane dla D2-12. Tylko dane i komenda; bez rysowania i bez UI (D2).

## Kroki (wszystkie w tej rundzie)
1. `git show 07d2fbd72:gra/src/ui/hexContextTooltip.ts` i `gra/src/main.ts`: spisz w raporcie tabelę: pole podpowiedzi → reguła weba (linia) → źródło w silniku → jest/brak. Czego stan sesji nie niesie, nie zgaduj: pole pomiń i wpisz jako brak.
2. Sprawdź istniejące zapytania mostu (rust-port/engine/src/bridge.rs, np. GetCityPanel: wariant, obsługa, mock, kontrakt tests/bridge_contract.rs i tools/bridge_contract.cjs, typy TS w controller/bridgeTypes.ts) i użyj tego samego wzorca. Logika w nowym module w rust-port/engine/src/domain/, wykorzystuj istniejące funkcje plonów i mgły; teksty dla gracza jako klucze, nie polskie napisy na stałe.
3. Testy: oczekiwane wartości wyprowadzone z kodu weba (linie podane w teście), przypadki: heks widoczny, odkryty niewidoczny, nieodkryty (nic nie zdradza), poza mapą; mutacja mgły i mutacja plonów czerwienią testy i są cofnięte z kopii pliku.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, linie w mod.rs), rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), src-tauri/src/ (rejestracja komendy), src-tauri/frontend-v2/src/controller/ (typy, dekoder) i testy, listy komend w tools/, dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_payload.rs, render_frame.rs.

## Kryteria końca (binarne)
K1 tabela pól w raporcie. K2 zapytanie działa przez most (test kontraktu). K3 cztery przypadki mgły/mapy zielone, obie mutacje czerwone. K4 cargo test testów tematu, lib silnika i src-tauri zielone; cargo +1.100.1 fmt --check i clippy -D warnings zielone; testy frontu dotyczące kontraktu zielone; node tools/bramki-przed-push.mjs --base <baza> kod 0; git diff --check czysto.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR POZA worktree (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-podp), usunięty po bramkach. Zatrzymujesz tylko własne procesy po PID (zakaz pkill/killall). Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj.
