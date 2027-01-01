# R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101 (D3-83, PRIORYTET: blokuje D2-85)

DOMAIN: GAME · dział D3 · baza: 844e34b2b8 (wip) · gałąź claude-wip/d3-fog

## GOAL
Komenda mostu przełącza fog_on i reveal_all_land w PlayableFogSession (rust-port/engine/src/domain/playable.rs), 1:1 jak web toggleDevFogFull i toggleDevRevealAllLand (gra/src/main.ts:13577 i :13592, pin 07d2fbd72). Klawisze F i M podepnie D2; tu tylko silnik, most i typy.

## Kroki
1. git show 07d2fbd72:gra/src/main.ts (13560-13620 i funkcje, które wywołują): spisz w raporcie co każdy przełącznik zmienia (stan, warunki, odświeżenia) z liniami.
2. EngineCommand w bridge.rs wzorem istniejących; logika w domain/; odpowiedź niesie nowy stan obu flag i powoduje, że następna ramka i zapytania widzą zmianę; zapis stanu w sejwie tylko jeśli web go zapisuje (linie). Typy i funkcja wywołująca w src-tauri/frontend-v2/src/controller/.
3. Testy z oczekiwaniami z kodu weba: oba przełączniki w obie strony, kombinacje, brak sesji mgły; jedna mutacja czerwieni i jest cofnięta z kopii. Lista komend w tests/bridge_contract.rs i tests/bridge_contract.cjs (jeśli nowy handler).

## Allowlista
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/, rust-port/view-model/src/ i tests/, rust-port/engine/tests/ (suites tylko generatorem), tests/bridge_contract.cjs, src-tauri/src/ (jeśli potrzebna rejestracja), src-tauri/frontend-v2/src/controller/ i testy, runs/R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101/. Zakazane: gra/, WERSJE.md, playbook.json, podpinanie klawiszy (D2).

## Kryteria (binarne)
K1 tabela zachowań weba. K2 komenda działa przez most (test kontraktu). K3 testy zielone, mutacja czerwona. K4 engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy -D warnings; cargo +1.88.0 check --locked; front tsc, npm run check, testy kontrolera; node tools/bramki-przed-push.mjs --base 844e34b2b8 bez czerwonych; git diff --check. Test czerwony już na czystej bazie (perf-report-pl-en, data jednocyfrowa) nie jest wadą tematu.

## Zasady
Komentarze i nazwy testów po angielsku. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR (/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-fog), usunięty po bramkach; cargo -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall, push, natywnej aplikacji. Pierwsza runda dostarcza KOD. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>" BEZ nazwy modelu.
