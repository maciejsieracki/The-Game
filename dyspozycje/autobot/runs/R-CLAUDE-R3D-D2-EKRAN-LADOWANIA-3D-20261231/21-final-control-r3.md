STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17, runda 3/10)
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co web pokazuje podczas ładowania (plansza „Tworzenie świata” / „Wczytywanie zapisu” z paskiem i licznikiem), a nie puste albo śmieciowe okno. Decyzja właściciela (runda 3, A): plansza w GŁÓWNYM oknie do pierwszej klatki sesji 3D.
ZMIANY/COMMIT: Badany stan bbf0044b5ae73731fd8c606c61c76f69e5216317 (gałąź claude-wip/d2-ladowanie), baza aaf2a4626157f954a0d7cc0e1433c4363a0e5d79. Zakres base..HEAD: src-tauri/frontend-v2/src/{main.ts (+59/-2), main.map3dBoard.test.mjs (+212), main.mapView.test.mjs (+2), controller/mapView.ts (+2)}, src-tauri/src/gpu3d/{mod.rs (+17), runtime.rs (+178)}, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/** (+ runda 1-2 w katalogu runs). Allowlista zachowana. Poza zakresem: gra/, rust-port/, src-tauri/src/lib.rs, public/map3d/index.html (bez zmian względem bazy) — zmierzone (0 plików). Brak commitów przez FC; worktree tymczasowy usunięty.
TESTY:
- Węzłowe testy tematu: node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs — 14/14 pass (rc=0).
- Mutacja 1 (zarzut 3): usunięcie wywołania beginMap3dBoard('load', …) w main.ts:606 → node --test main.map3dBoard.test.mjs: test „loading a save in 3D…” not ok, pass 5 / fail 1. Plik przywrócony (cmp OK).
- Mutacja 2 (kryterium 2, strona main.ts): listener map3d://first-frame (main.ts:258-261) wyciszony → 5 testów not ok (pass 1 / fail 5). Plik przywrócony (cmp OK).
- cargo test --features gpu3d --lib (CARGO_TARGET_DIR tymczasowy, flock, timeout): 402 passed, 0 failed, 14 ignored, rc=0. W tym: gpu3d::runtime::tests::first_frame_hook_fires_only_on_a_presented_session_frame ok, first_frame_hook_is_called_from_the_render_loop ok (kontrakt tekstowy), first_frame_hook_runs_once_when_called ok.
- cargo clippy --features gpu3d --lib -- -D warnings: rc=0, 0 ostrzeżeń.
- cargo clippy --lib bez cechy: NIESPRAWDZONE w tej rundzie (log wyszedł pusty, worktree usunięty, cache usunięty; zob. tabelę K1).
- cargo fmt --check: rc=0. git diff --check base..HEAD: rc=0.
- frontend-v2: npm run typecheck rc=0; npm run check rc=0 (verify-pin-copies, verify-repin-ui3-copies: niezgodnych=0, verify-port-completeness: bez_wpisu=0); npm run test:i18n rc=0; npm run harness:i18n rc=0 (WYNIK: PASS); npm run typecheck:harness rc=0.
- node tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD: 0 trafień, 470 dodanych linii, rc=0.
- node tools/bramki-przed-push.mjs (flock, timeout 1500 s): rc=0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Nieuruchomione wg samego raportu skryptu: src-tauri-clippy, gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs (CI).
BLOKADY:
- Widoczność planszy (kryterium GOAL, blokada READY_FOR_DEPLOY): plansza jest w oknie main, pierwsza klatka w oknie map3d. Okno 3D to osobne okno natywne bez parent i bez always_on_top (mod.rs:309-311: inner_size 1280x800, visible(false)). Po pierwszej sesji apply_view(ThreeD) pokazuje i fokusuje je (mod.rs:696-700), a raise() (mod.rs:557-569) robi to samo dla 3D. Nic w kodzie nie podnosi okna main ani nie zmienia z-order w fazie ładowania. Wniosek statyczny: plansza może być zasłonięta przez okno 3D. Natywnie NIE_ZMIERZONO (zakaz uruchamiania Tauri).
- Zabezpieczenie „wiecznego ładowania”: limit 90 s (main.ts:198, MAP3D_BOARD_TIMEOUT_MS = 90_000) nie ma testu w main.map3dBoard.test.mjs. Przejścia 2D i awarii GPU (switchTo2d) są przetestowane. Minimalizacja okna 3D: NIE_ZMIERZONO.
- Bramka clippy bez cechy: NIESPRAWDZONE (zob. TESTY).
RUNDY: 3/10 (limit 10 na ID; bez eskalacji limitu)
NASTĘPNY KROK: Operator, runda 4, na tym samym ID i gałęzi: zarzut 2 (NAPRAW), zarzut 5 (NAPRAW), test limitu 90 s (ustalenie 3), clippy bez cechy (ustalenie 4). Potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty (brak autorskich odpowiedzi: każdy zarzut liczony jak PRZYJMUJĘ)

1. Meta „4×6 · ” z wiszącym separatorem — NAPRAW (naprawiono w bbf0044). main.ts:226-ff. dropDanglingTypeSeparator (main.ts ~linia 226) usuwa końcowe „ · ”. Plik overlaya (mapLoadingOverlay.ts:175/185) nietknięty (identyczny z bazą). Asercja meta '4×6' w main.map3dBoard.test.mjs (test 1). Zielone.

2. Widoczność planszy względem okna 3D — NAPRAW (otwarte, blokada). Patrz BLOKADY. Wymagane w rundzie 4: albo (a) zmiana kodu, która w fazie pending first frame utrzymuje main na wierzchu (np. po apply_view(ThreeD) i show okna 3D ponowny show/unminimize/set_focus na main, z uzasadnieniem statycznym i z opisem, co to daje na każdym systemie), albo (b) jawne przekazanie właścicielowi wariantów A/B/C z tabela.md i zapis NIE_ZMIERZONO bez twierdzenia „widoczne”. Samo „NIE_ZMIERZONO” nie domyka kryterium widoczności z dispatchu rundy 2.

3. Brak testu trybu load przez main.ts — NAPRAW (naprawiono w bbf0044). Test „loading a save in 3D…” (main.map3dBoard.test.mjs). Mutacja main.ts:606 → 1 test czerwony. Zielone po przywróceniu.

4. Wywołanie w pętli sprawdzane kontraktem tekstowym (runtime.rs:1942) — ODDAL (nit). Pokrycie po stronie main.ts jest mutacyjnie potwierdzone (mutacja 2). Kontrakt tekstowy zostaje, ale tabela (wiersz 10) musi mówić wprost, że to nie wykonanie pętli (już mówi). Nie blokuje.

5. Tabela.md: wiersze 4, 5, 12 i zastrzeżenie o widoczności — NAPRAW (częściowo). Sprawdzono:
   - wiersz 4 (tryb load): ZROBIONE — zgodne z dowodem (mutacja potwierdzona).
   - wiersz 5 (meta): RÓŻNICA — zgodne z kodem.
   - wiersz 12 (blokada zdarzeń kanwy): NIE_ZMIERZONO — zgodne. Commit bbf0044 aktualizuje wiersz 10 zamiast 12; wiersz 12 był już zgodny.
   - zastrzeżenie o widoczności: zgodne z kodem (BLOKADA READY_FOR_DEPLOY), ale wymaga rozstrzygnięcia z zarzutu 2.
   Do poprawy: sekcja „Pomiar PRZED / PO” oraz tabela „Elementy ekranu web” z rundy 2 nadal opisują stan z rundy 2 jako bieżący (Port PO: nakładka w public/map3d/index.html, „21 wystąpień civ-map-load”, „wywołanie civMap3dFirstFrame … 6 miejsc”). Plik index.html w bazie i w gałęzi nie zawiera nakładki (0 wystąpień), a sygnał to map3d://first-frame, nie civMap3dFirstFrame. Oznaczyć sekcję rundy 2 jako historyczną albo zastąpić. Dodatkowo: zabezpieczenie 90 s (wiersz opisu) bez testu — zaznaczyć NIE_ZMIERZONO w tabeli albo dopisać test.

## Ustalenia do naprawy (dla Operatora, runda 4)

1. (zarzut 2, NAPRAW) Widoczność planszy w fazie pending first frame: zmiana kodu albo jawne przekazanie wariantów A/B/C właścicielowi. Dowód: src-tauri/src/gpu3d/mod.rs:309-311 (okno 3D bez parent, visible(false)), :557-569 (raise), :686-700 (apply_view ThreeD: show + set_focus).
2. (zarzut 5, NAPRAW) src-tauri/frontend-v2/../dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md: oznaczyć jako historyczne lub usunąć sekcję „Pomiar PRZED / PO” i tabelę „Elementy ekranu web” z rundy 2 (nieaktualne odwołania do public/map3d/index.html i civMap3dFirstFrame).
3. (zabezpieczenie) Test limitu 90 s w main.ts (src-tauri/frontend-v2/src/main.ts:198, MAP3D_BOARD_TIMEOUT_MS) w main.map3dBoard.test.mjs, czerwieniejący po usunięciu hideMap3dBoard z timera; albo wiersz tabeli NIE_ZMIERZONO.
4. (bramka) Uruchomić clippy bez cechy: cd src-tauri && cargo clippy --lib -- -D warnings (z flock i CARGO_TARGET_DIR tematu), wynik zapisać w raporcie.

## Tabela K1 (kryteria końca z dispatchu i dopisków rund 1-3, pomiar na bbf0044b5a)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 (r1) tabela.md: element web plik:linia → port przed/po → status | grep -c "^| [0-9]" tabela.md = 24 (12 wierszy rundy 2 + 12 wierszy rundy 3), każdy ze statusem | spełnione z zastrzeżeniem (sekcja rundy 2 nieaktualna, ustalenie 2) |
| K1.2 (r1) test przez prawdziwy main.ts, czerwieni po cofnięciu | mutacja listenera main.ts:258-261 → node --test main.map3dBoard.test.mjs: 5 not ok (pass 1 / fail 5); mutacja load main.ts:606 → 1 not ok (pass 5 / fail 1) | spełnione (main.ts) |
| K1.2b (r1) test przez prawdziwą pętlę okna | brak wykonania pętli bez GPU; Rust: first_frame_hook_is_called_from_the_render_loop = kontrakt tekstowy (cargo test ok) | spełnione przez alternatywę „albo prawdziwy main.ts” (K1.2); pętla Rust nie wykonywana (NIE_ZMIERZONO) |
| K1.3 (r1) istniejące testy nie usunięte ani nie osłabione | git diff --numstat aaf2a46 HEAD: 0 usuniętych linii w plikach testów i w mod.rs, runtime.rs; main.ts: 2 usunięte (import i jedno `});`, nie testy) | spełnione |
| K1.4 (r1) bramki: cargo test --features gpu3d --lib | 402 passed, 0 failed, 14 ignored, rc=0 | spełnione |
| K1.5 (r1) bramki: clippy z cechą i bez | z cechą: rc=0, 0 ostrzeżeń; bez cechy: NIESPRAWDZONE | niespełnione (bez cechy, ustalenie 4) |
| K1.6 (r1) bramki: cargo fmt --check, git diff --check | rc=0, rc=0 | spełnione |
| K1.7 (r1) bramki frontend: tsc, node --test, npm run check, harness i18n | typecheck rc=0; test:i18n rc=0; check rc=0; harness:i18n rc=0 (PASS); node --test (14/14) | spełnione |
| K1.8 (r1) node tools/bramki-przed-push.mjs | rc=0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy | spełnione (pełne CI poza zakresem: wg raportu skryptu) |
| K1.9 (r2) sygnał pierwszej klatki z pętli renderu do main | runtime.rs:1729 after_present(…first_frame…) w pętli; mod.rs:368-370 notify_first_frame → emit_to(main, map3d://first-frame); main.ts:258 listener | spełnione kodowo i testem main.ts |
| K1.10 (r2) widoczność: plansza nad oknem 3D | statycznie: okno 3D pokazywane i fokusowane (mod.rs:696-700), brak kodu podnoszącego main; natywnie NIE_ZMIERZONO | niespełnione (ustalenie 1) |
| K1.11 (r3) martwa nakładka usunięta z public/map3d/index.html | grep -c civ-map-load public/map3d/index.html = 0; plik identyczny z bazą (bajty 515) | spełnione |
| K1.12 (r3) zabezpieczenia: 2D, awaria GPU, limit 90 s, minimalizacja | test 2D i test awarii (switchTo2d) zielone; limit 90 s (main.ts:198) bez testu; minimalizacja: NIE_ZMIERZONO | częściowo (ustalenie 3) |
| K1.13 (r3) teksty przez Fluent PL i EN | mlo-create-title, mlo-load-title, mlo-loading, mlo-preparing, mlo-save-label w locales/pl i locales/en ui-panels.ftl (linie 94-101); i18n-cudzyslowy i harness:i18n zielone | spełnione |
| K1.14 (r3) próbne scalenie z D2-33 wypisane | tabela.md, sekcja „Próbne scalenie z D2-33” | spełnione |
| K1.15 Brak zmian w gra/, rust-port/, src-tauri/src/lib.rs (bridge_contract niewymagany) | git diff --name-only aaf2a46 HEAD | grep -E '^(gra/|rust-port/|src-tauri/src/lib.rs)' = 0 wierszy | spełnione |
| K1.16 Brak natywnego uruchomienia Tauri i brak commitów FC | z zakazu; worktree FC usunięty; .target usunięty; symlink node_modules usunięty | spełnione |

Kryteria niemierzalne bez natywnego okna (wymienione osobno, z powodem): widoczność planszy nad oknem 3D, zachowanie przy minimalizacji okna 3D, wygląd na Windows i Linux natywnie (zakaz uruchamiania aplikacji w dispatchu; oznaczone NIE_ZMIERZONO).

## Werdykt

FAIL. Zarzuty 1 i 3 są naprawione i zmierzone. Zarzut 4 jest oddalony. Zarzuty 2 i 5 pozostają otwarte: widoczność planszy nie ma dowodu statycznego ani zmiany, a tabela zawiera nieaktualne sekcje. Do tego dochodzą dwa ustalenia: brak testu limitu 90 s i niesprawdzony clippy bez cechy. Nie ma rozstrzygnięcia DO DECYZJI CZŁOWIEKA: zarzut 2 da się zamknąć kodem albo jawnym przekazaniem wariantów A/B/C w kolejnej rundzie, bez natywnego uruchamiania.

Sprzątanie: worktree /tmp/claude-0/s/463370339795/scratchpad/fc-AN-LADOWANIA-3D-20261231-r3 usunięty; CARGO_TARGET_DIR /tmp/claude-0/s/463370339795/scratchpad/d2-17/.target usunięty; symlink node_modules usunięty. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/.
