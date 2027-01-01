# R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: 0654e2fa14 (wip) · gałąź claude-wip/d3-zdobycie

## GOAL
Raport zdobycia miasta (miasto przejęte, łup, strata, upadek państwa) z heksem do ustawienia kamery dociera z silnika, jak web (pin 07d2fbd72: gra/src/main.ts ok. 12760, gra/src/ui/cityCaptureNotice.ts ok. 59). Tylko dane; bez UI (D2). Reguł zdobycia nie zmieniaj (gameplay to D6).

## Kroki (wszystkie w tej rundzie)
1. Tabela w raporcie: pole powiadomienia -> reguła weba (linia) -> co zapisuje rust-port/engine/src/domain/city_capture_apply.rs i sąsiednie -> jest/brak. Brak w stanie -> nazwana luka w DTO i "braki dla D6".
2. Dane w odpowiedzi mostu po akcji/turze oraz ewentualne zapytanie, wzorem istniejących w rust-port/engine/src/bridge.rs (np. siege/pre-battle); logika w domain/; typy w view-model; dekoder TS w controller/. Teksty jako klucze.
3. Testy z oczekiwaniami z kodu weba: zdobycie zwykłe, ostatnie miasto (upadek państwa), zdobycie przez AI miasta gracza, brak zdobycia; jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji, zapisanie danych raportu bez zmiany reguł), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 dane przechodzą przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc, npm run check i testy kontrolera; node tools/bramki-przed-push.mjs --base 0654e2fa14 bez czerwonych (kod zapisany); git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-zdob), usunięty po bramkach; cargo z -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (rozstrzygnięte, nie jest zarzutem). Pierwsza runda ma dostarczyć KOD, nie tylko dokumenty.
