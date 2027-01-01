STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), Final Control rundy 3/10
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72). Ta kontrola: stan b12731c3297286f5b2624d3a2a492d2f97847605 (gałąź claude-wip/d2-kursor), zarzuty 1-4 z obrony rundy 3 (20-obrona-r3.md).

## Werdykt

FAIL, wyłącznie z powodu fałszywej tezy w odpowiedzi na zarzut 1 (20-obrona-r3.md) oraz nieprecyzyjnych odniesień w dokumentach. Kod, scalenie i bramki są zgodne z dispatchem: każde kryterium K1 zmierzone ponownie na b12731c3297286f5b2624d3a2a492d2f97847605 jest spełnione. Poprawka jest dokumentacyjna (bez zmian kodu, bez nowych funkcji). Wymagana kolejna runda 4/10 na tym samym ID: tylko korekta 20-obrona-r3.md i tabela.md według ustaleń 1-3.

## Weryfikacja zarzutów (numer = numer zarzutu)

1. NAPRAW (scalenie wykonane), z KOREKTĄ ZDANIA. Zmierzone:
   - `git merge-base 56e51a30cd 042b459c79` = 6567348a7580d8ed0277c125095021363d276741.
   - `git rev-list --parents -n1 619baf2d19` = 619baf2d19 → parent1 56e51a30cd, parent2 042b459c79 (merge --no-ff).
   - `git merge-base --is-ancestor 042b459c79 b12731c329`: tak. Lokalny origin/rust-port-wip/civ3-claude-20261220 = 042b459c79 (bez fetch; stan lokalnego remote-tracking ref).
   - `git ls-files -u | wc -l` = 0.
   - `git diff --stat 56e51a30cd 619baf2d19 -- src-tauri` = pusty (scalenie nie zmieniło src-tauri). Pliki scalenia poza dyspozycje/: 21, w tym 0 w gpu3d, 17 poza rust-port/.
   - FALSZ w 20-obrona-r3.md, odpowiedź 1: „git diff 042b459c79 HEAD -- src-tauri/src = 0 linii”. Zmierzone: 5 plików, 553 dodanych / 4 usunięte w src-tauri/src; 7 plików, 676+/5- w src-tauri (to praca tematu ponad tipem wip, nie skutek scalenia). Poprawne zdanie: „scalenie 619baf2d19 nie zmienia src-tauri (`git diff --stat 56e51a30cd 619baf2d19 -- src-tauri` = 0); praca tematu ponad wip: `git diff --stat 042b459c79 b12731c329 -- src-tauri` = 676+/5-”.
   - Uwaga (nit): merge-commit 619baf2d19 ma w treści „Co-Authored-By: Claude <noreply@anthropic.com>”, a atrybucja sesji z reguł wymaga linii Haiku 5.5. Dotyczy tylko opisu commita; nie blokuje.

2. NAPRAW (wykonane). `node tools/bramki-przed-push.mjs` uruchomiony przez FC w świeżym worktree (b12731c): BRAMKI_RC=0, log: /tmp/claude-0/s/463370339795/scratchpad/log-FC-R3-D2-KURSOR/bramki-fc.log. Szybkie bramki zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-v2-repin-render3, frontend-v2-testy-node (293-301 s), frontend-ci-sciezki-testy, testdata-gen-testy. Nieuruchomione (długie / tylko CI, wpisane w raporcie bramki): gpu3d-lokalnie, bridge-contract-cjs, src-tauri-clippy oraz pliki CI.

3. NAPRAW (wykonane, potwierdzone przez FC):
   - `cargo test --test bridge_contract` (rust-port/engine, RUSTUP_TOOLCHAIN=1.100.1): 71 passed, 0 failed, RC=0 (log: .../log-FC-R3-D2-KURSOR/bridge-contract-fc.log).
   - `cargo fmt --check` (src-tauri): RC=0.
   - `cargo test --features gpu3d --lib`: 490 passed, 0 failed, 14 ignored, RC=0 (466,95 s; log: .../full-lib-fc.log). Zgodne z obroną.
   - `cargo test --features gpu3d --lib a_` (3 testy kursora): 3 passed.
   - Zmiana lib.rs pochodzi z wip: `git diff 6b5824998797 6567348a75 -- src-tauri/src/lib.rs` = dodany test `overlay_only` (+8/-1). W b12731c lib.rs jest identyczny z 042b459c79 (`git diff --stat 042b459c79 b12731c329 -- src-tauri/src/lib.rs` = pusty).
   - NIE ZMIERZONO przez FC: clippy z cechą i bez (`-D warnings`). Obrona podaje exit 0 w logach r3-clippy-feat2.log i r3-clippy-nofeat3.log; FC ich nie powtórzył (czas, wspólny cargo.lock).
   - Nit (opis): w 20-obrona-r3.md zdanie „zmiana lib.rs (8+/1-, e144ab8604) pochodzi z wip” jest poprawne, ale zmiana leży poza zakresem 6567..HEAD; patrz zarzut 4.

4. NAPRAW (wykonane), z KOREKTĄ nieprecyzyjnej linii. Zmierzone: `git diff --stat 6567348a75 56e51a30cd` = 7 plików kodu (src-tauri: 5 gpu3d + frontend-v2 input.js + map3dCursor.test.mjs), 676+/5-. To jest zakres poprawny. Zdanie „zmiany wip w tym zakresie: lib.rs 8+/1-” jest niedokładne: zmiana lib.rs nie mieści się w zakresie 6567..HEAD (`git diff 6567348a75 b12731c329 -- src-tauri/src/lib.rs` = pusty); pochodzi z wip między bazą e714cfb8 a 6567348a75. Poprawka: usunąć „lib.rs 8+/1-” z listy zmian wip w zakresie i dopisać osobno.

## Ustalenia do naprawy (runda 4/10, tylko dokumenty, bez zmian kodu)

1. 20-obrona-r3.md, odpowiedź 1: usunąć fałszywe „git diff 042b459c79 HEAD -- src-tauri/src = 0 linii”; zastąpić poprawnymi liczbami z werdyktu pkt 1 (0 dla 56e51a30cd..619baf2d19; 676+/5- dla 042b459c79..b12731c329).
2. 20-obrona-r3.md, zarzut 4: usunąć „lib.rs 8+/1-” z zakresu 6567..HEAD; zaznaczyć, że zmiana lib.rs pochodzi z wip przed merge-base.
3. tabela.md: cytowania linii są nieaktualne względem b12731c. Zmierzone w HEAD: reset kursora w map_input = runtime.rs:1049 (cytowane 969); test a_press_drops_the_cursor_kept_for_a_hex = runtime.rs:3081 (cytowane 2787); a_placing_build_mode_gives_the_default_cursor = runtime.rs:3123 (cytowane 2829); gałąź build w hover_at i send_cursor również przesunięte. Zaktualizować wszystkie odniesienia plik:linia w tabela.md i w 20-obrona-r3.md.
4. Kolejność rund (informacja dla orkiestratora, nie zarzut kodu): stan 56e51a30 i b12731c zawiera już artefakty rundy 4 (22-operator-r4.md, 23-evaluator-r4.md, 24-obrona-r4.md, 25-final-control-r4.md) oraz sekcję „Runda 4 (obrona)” w tabela.md, mimo że ten etap to runda 3/10. Orkiestrator powinien wyjaśnić kolejność przed integracją.
5. Zgodność polskich znaków w treści commita merge (patrz pkt 1 nit): poprawić stopkę na wymaganą przez reguły (Co-Authored-By Haiku 5.5 + Claude-Session) w następnym commicie dokumentacyjnym.

## K1: tabela kryteriów końca (dispatch + dopiski rund 2 i 3), pomiar na b12731c329

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. tabela.md: stan → web plik:linia → port przed/po → ZROBIONE / RÓŻNICA / BRAK W PORCIE | `git show b12731c329:dyspozycje/.../tabela.md`: 8 wierszy, kolumny zgodne; 7 × ZROBIONE, 1 × POZA ZAKRESEM (kursory bitwy polowej, dispatch). Web-cytaty main.ts:32272-32278 i mapUnitCursor.ts:52 zweryfikowane w `git show 07d2fbd72:gra/src/...`. Cytowania linii runtime.rs nieaktualne (ustalenie 3). | SPEŁNIONE (z ustaleniem 3) |
| 2. Test przez prawdziwą pętlę okna / input.js, czerwieniejący po cofnięciu | Mutacja przez FC: usunięcie runtime.rs:1049 (`world.cursor_at = None;` w map_input) → `cargo test --features gpu3d --lib a_press_drops_the_cursor_kept_for_a_hex`: FAILED, panicked runtime.rs:3104, RC=101. Przywrócono z kopii, cmp identyczny. `node --test src/map3d/map3dCursor.test.mjs`: 6/6 pass. | SPEŁNIONE (1 mutacja powtórzona; pozostałe mutacje tylko z logów obrony, niepowtórzone) |
| 3. Istniejące testy nie usunięte ani nie osłabione | `git diff 042b459c79 b12731c329 -- src-tauri \| grep -cE '^-\s*#\[(test\|ignore)'` = 0. Zmiany w istniejących testach są wzmocnieniem (lista oczekiwanych fragmentów w teście z dopisanym `cursor_to_window`). | SPEŁNIONE |
| 4. Bramki zielone, node --test wszystkich *.test.mjs | `node tools/bramki-przed-push.mjs`: BRAMKI_RC=0; frontend-v2-testy-node ZIELONA. | SPEŁNIONE (długie i CI-only poza zakresem lokalnym, patrz „nie zmierzono”) |
| 5. Wynikiem rundy jest wdrożenie, nie sam pomiar | Kod w HEAD: MapCursor, send_cursor, cursor_to_window, MAP_CURSORS i setCursor w input.js; testy funkcjonalne zielone w pełnym `--lib` (490 passed). | SPEŁNIONE |
| 6. Dopisek r2: miecz, domek, spinacz, ruch z danych sesji; BRAK z powodem | Wiersze 4-7 tabeli: ZROBIONE z testami (map_cursor_*); map3dCursor.test.mjs: stałe zgodne z mapUnitCursor.ts, 6/6 pass. | SPEŁNIONE |
| 7. Dopisek r3: scalenie z wip z zachowaniem obu funkcji i wszystkich testów | Merge 619baf2d19 bez konfliktów (ls-files -u = 0); 042b459c79 przodek HEAD; bridge_contract 71/0; full --lib 490/0/14. | SPEŁNIONE |
| 8. Dopisek r3: diff-check względem wip | `git diff --check 042b459c79 b12731c329`: exit 0. | SPEŁNIONE |
| 9. Zakaz zmian gra/ | `git diff --name-only 6567348a75 b12731c329 \| grep -c '^gra/'` = 0. | SPEŁNIONE |
| 10. Allowlista | 7 plików kodu tematu: gpu3d/{map_click,mod,runtime,siege_lead,siege_window_tests}.rs, frontend-v2/public/map3d/input.js, frontend-v2/src/map3d/map3dCursor.test.mjs. Żaden nie jest scene.rs ani siege_tests.rs; wszystkie w allowliście. | SPEŁNIONE |
| 11. Kod po angielsku (check-new-code-en) | `node tools/i18n/check-new-code-en.mjs --base 042b459c79 --head HEAD`: exit 0, 0 trafień, 676 linii w 7 plikach. Także --base e714cfb8: 0 trafień. | SPEŁNIONE |
| 12. Brak polskich znaków w nowych liniach kodu tematu | `git diff 042b459c79 b12731c329 -- src-tauri \| grep '^+' \| grep -P '[ąćęłńóśźż…]'`: 0 trafień. | SPEŁNIONE |
| 13. cargo fmt --check | RUSTUP_TOOLCHAIN=1.100.1, src-tauri: RC=0. | SPEŁNIONE |

### Nie zmierzone (osobno, z powodem)

- clippy z cechą gpu3d i bez cechy (`-D warnings`): FC nie powtórzył (czas wspólnego cargo.lock); podstawa: logi obrony, exit 0.
- Okno natywne Tauri i wygląd kursora w systemie (Windows): NIE_ZMIERZONO. Dispatch zakazuje natywnego uruchamiania aplikacji.
- Długie i CI-only bramki: gpu3d-lokalnie (tylko z --pelne), bridge-contract-cjs, src-tauri-clippy, frontend-v2.yml (Chromium/Playwright), tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Zapisane jako NIE URUCHOMIONO w logu bramki.

## Uwagi środowiskowe

- Worktree FC (fc-D2-KURSOR-TRYBY-20261231-r3) usunięty; katalog .target usunięty; symlink node_modules usunięty.
- Logi: /tmp/claude-0/s/463370339795/scratchpad/log-FC-R3-D2-KURSOR/ (bramki-fc.log, bridge-contract-fc.log, full-lib-fc.log, cursor-fc.log, mut-fc.log, fmt-fc.log, i18n-fc.log).
- Worktree tematu d2-11 ma nieczysty stan sprzed tej kontroli (M 19-evaluator-r3.md); nie dotykano go poza zapisem tego raportu.
- Nie fetchowano origin (zgodnie z dispatchem). Nie pushowano, nie mergowano, nie tworzono PR. Nie zmieniano gra/.

## RUNDY

3/10 (Final Control tego etapu). Kolejna runda 4/10 na tym samym ID, tylko korekta dokumentów z ustaleń 1-3.

## NASTĘPNY KROK

Obrona rundy 4/10 (korekta 20-obrona-r3.md i tabela.md wg ustaleń 1-3, bez zmian kodu), potem Evaluator i Final Control na tym samym ID. Integracja przez orkiestrator dopiero po PASS/PASS-WITH-NOTES.

## DEPLOY/PUSH: NIE WYKONANO
