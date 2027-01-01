# R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71)

DOMAIN: GAME · dział D3 (engine DTO/most + src-tauri) · baza: 9c358dd4b4 (wip) · gałąź claude-wip/d3-ranking-mocy

## GOAL
Most podaje składniki Mocy i ranking państw dla nakładki Mocy nad mapą, liczone przez silnik jak web (pin 07d2fbd72: gra/src/main.ts ok. 19154 i 19245, gra/src/ui/powerOverlayHud.ts ok. 18-79). Tylko dane i komenda; bez UI (D2).

## Kroki (wszystkie w tej rundzie)
1. git show 07d2fbd72 powyższe pliki (i funkcje Mocy, które wywołują): tabela "składnik -> reguła weba (linia) -> źródło w silniku -> jest/brak". Silnik ma już część rankingu (poszukaj power/ranking w rust-port/engine/src/domain): użyj jej. Czego stan nie niesie: nazwana luka w DTO, nie zero. Mgła/kontakt: które państwa widać, jak w webie (linie).
2. Wzorzec jak GetDiploList w rust-port/engine/src/bridge.rs; logika w nowym module domain/; typy w view-model; dekoder TS w controller/.
3. Testy z oczekiwaniami z kodu weba (wektory z funkcji weba, jeśli się da): kolejność rankingu, remisy, państwo wyeliminowane, nieznane państwo; jedna mutacja czerwieni i jest cofnięta z kopii.

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/ (nowy moduł, mod.rs, widoczność funkcji), rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko przez tests/suites/generate.py), tests/bridge_contract.cjs, src-tauri/frontend-v2/src/controller/ i testy, tools/i18n/kod-en-dopuszczenia.tsv, runs/R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231/.
Zakazane: gra/ (web tylko git show), WERSJE.md, playbook.json, render_frame.rs, render_payload.rs.

## Kryteria końca (binarne)
K1 tabela w raporcie. K2 zapytanie działa przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy --all-targets -D warnings; cargo +1.88.0 check --locked; front tsc i testy kontrolera; node tools/bramki-przed-push.mjs --base 9c358dd4b4 bez czerwonych (kod zapisany); git diff --check.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, CARGO_TARGET_DIR prywatny (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-moc), usunięty po bramkach; cargo z -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall. Zakres nie jest powodem do BLOCK. Nie integruj, nie deployuj, nie pushuj. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>", BEZ nazwy modelu (rozstrzygnięte).
