# 18 OPERATOR r3 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: Worktree tematu /tmp/claude-0/s/218333677448/scratchpad/wt-r3s, gałąź claude-wip/d1-render3-scope, baza c519f10448675be0ef6efc1eb8738c4c7de50f7f (przodek HEAD, sprawdzone). Commit: patrz pole `commit` w StructuredOutput (SHA po commicie). Pliki (allowlista, `git add` konkretnych plików, bez `git add -A`):
- src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs (kontrola podpięcia L3, self-test: 7 nowych mutacji/negatywów)
- src-tauri/frontend-v2/tools/repin-render3-scope.json (pola wiringDirs/wiringCalls dla L3; poprawione pola rust dla units.ts i smallPartLod.ts oraz znaczenie L3; absentPatterns BEZ zmian)
- dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/17-final-control-r2.md (raport FC r2, dotąd nieścieżkowany w worktree)
- dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/18-operator-r3.md (ten raport)
Nie zmieniano rust-port/, gra/, .github/ ani WERSJE.md. Status L3 pozostaje ODLOZONA.

TESTY:

1. Odtworzenie ślepoty (Final Control r2, zarzut 1), przed poprawką, na HEAD 7f95957248:
   - Wstrzyknięcie wywołania produkcyjnego `let _ = unit_batches_lod(&u, 1.0);` do rust-port/renderer/src/core/merge_decor.rs, uruchomienie weryfikatora: `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0. Strażnik jest ślepy na realne wywołanie portu. Plik przywrócono (`cp` z kopii, `git status` czysty dla tego pliku).
   - Powód: absentPatterns (small_part_lod, smallPartLod, apply_small_part_lod) nie pasują do realnych nazw portu small_part_cutoff, unit_batches_lod, city_batches_lod (rust-port/renderer/src/gpu/part_lod.rs:34,140,151).

2. Poprawka (zarzut 2, pkt a): dla ODLOZONA dodano kontrolę podpięcia. Dla każdego wpisu z `wiringCalls` w każdym katalogu z `wiringDirs` (rust-port/renderer/src, src-tauri/src) FAIL, gdy nazwa występuje jako `name(` poza definicją (`fn name(`), nie po znaku identyfikatora i poza kodem testowym. Kod testowy: pliki tests.rs, *_tests.rs, *_test.rs oraz ścieżki z katalogiem tests/. Linie `//` są pomijane (codeOnly, jak dotąd). Znane ograniczenie (zawyżone, nigdy obejście): inline `#[cfg(test)]` w pliku produkcyjnym NIE jest wykluczany.

3. Po poprawce, ten sam eksperyment (wywołanie produkcyjne w merge_decor.rs):
   - rc=1, `FAIL C3: L3 ODLOZONA, ale rust-port/renderer/src/core/merge_decor.rs wywołuje "unit_batches_lod(" poza definicją`. Plik przywrócono.

4. Bazowy przebieg po poprawce: `node src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` rc=0, `OK (9 plików webu, 3 kotwic Rust)`, bez SKIP.

5. Self-test: `node ... --self-test` rc=0, `self-test: 24/24 zabitych, negatywy 7/7`.
   - Nowe mutacje (każda czerwona, FAIL): wywołanie unit_batches_lod w src rust-port/renderer; wywołanie ścieżkowe crate::gpu::part_lod::small_part_cutoff w src rust-port/renderer; wywołanie city_batches_lod w src-tauri/src; usunięte wiringCalls w manifeście.
   - Nowe negatywy (każdy zielony, brak FAIL): wywołanie tylko w scene/tests.rs (test); w *_tests.rs w src-tauri/src (test); w katalogu tests/ w src (test); nazwa w komentarzu `//`; sama definicja `pub fn small_part_cutoff(...)`.
   - Pozostałe 17 dawnych mutacji nadal czerwonych, dawne negatywy (komentarze smallPartLod, /// apply_small_part_lod) nadal zielone.
   - Test-only wywołanie z tests/gpu_web_compare.rs:5095-5099 nie jest skanowane wcale (katalog tests/ nie należy do wiringDirs), więc nie może dać FAIL ani zaliczenia.

6. Pozostałe bramki (po poprawce):
   - `git diff --check`: rc=0.
   - `node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side`: `new-code-en: 0 hit(s); 0 warning(s); 73 in-scope added line(s) in 1 file(s) checked`, rc=0.
   - `node --test tools/i18n/check-new-code-en.test.mjs`: pass 122, fail 0.
   - `node --test tools/ignorowane-testy.test.mjs`: pass 52, fail 0; `node tools/ignorowane-testy.mjs --straznik`: `OK: 17 #[ignore] in the source, 17 list entries, all with a reason`.
   - `node --test tools/check-frontend-ci-paths.test.mjs` (w src-tauri/frontend-v2): pass 11, fail 0.
   - Nie uruchomiono frontend-v2-szybkie ani newgame-rust-path (wymagają npm ci; zmiana dotyczy tools/*.mjs, a test ścieżek CI przechodzi). Do uruchomienia przez Evaluatora lub FC.
   - Cargo: nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał (`.target` nieobecny).

BLOKADY: brak. Odpowiedzi na zarzuty: zarzut 1 PRZYJMUJĘ, naprawiony pkt 2 i 5 wyżej. Zarzut 2-6 wykonane. Pkt 7 (NIT, polskie znaki w literałach komunikatów mjs) pozostawiono bez zmian: bramka i18n-kod-en ich nie obejmuje, a FC oznaczył to jako nieblokujące.

Odpowiedź na pozostałe zarzuty FC r2:
- pkt 1 (ślepota): naprawione, dowód w TESTY 1 i 3.
- pkt 2 (kontrola podpięcia): zrobione, TESTY 2.
- pkt 3 (bez nazw portu w absentPatterns): absentPatterns NIE zmienione; status ODLOZONA zostaje.
- pkt 4 (mutacja produkcyjna FAIL, negatyw test-only zielony): TESTY 5.
- pkt 5 (fałszywa teza UnitRenderer): w tools/repin-render3-scope.json pole rust dla units.ts to teraz `MapUnitRenderer: rust-port/renderer/src/map_units/mod.rs (unit_batches_lod: gpu/part_lod.rs:140), podpiecie LOD w klatce odlozone (L3)`; pole rust smallPartLod.ts wskazuje gpu/part_lod.rs; znaczenie L3 wskazuje MapUnitRenderer; nagłówek weryfikatora opisuje wiring.
- pkt 6 (raport operatora): ten dokument, TESTY 1 i 3.
- pkt 7 (NIT): nie zmieniano, nie blokuje.
- pkt 8 (pozostałe bramki): odtworzone w TESTY 6.

Uwaga do wpięcia (D5, poza zakresem): verify-repin-render3-scope nie jest wpięty w CI (`grep -rn verify-repin-render3-scope .github` bez trafień). Wpięcie należy do D5. Zakres podpięcia L3 wykrywany przez weryfikator: wywołania portu w rust-port/renderer/src i src-tauri/src.

Ocena stanu L3 (nie zmieniano): LOD małych części jest portowany w rust-port/renderer/src/gpu/part_lod.rs, ale nie jest podpięty w klatce. Web wywołuje go w main.ts:44291 i :44294 (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75). Zmiana statusu z ODLOZONA wymaga osobnej decyzji planu.

RUNDY: 3/10
NASTĘPNY KROK: Evaluator r3 (weryfikacja powyższych dowodów, w tym negatywu produkcyjnego rc=1 i self-testu 24/24 + 7/7), następnie Final Control r3 z tym samym ID. Frontend-v2-szybkie i newgame-rust-path do uruchomienia przez Evaluatora lub FC po npm ci w worktree.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o trailerze commita: zadanie orkiestratora wskazywało `Co-Authored-By: Claude Sonnet 5.6`. Użyto `Co-Authored-By: Claude Haiku 5.5`, zgodnie z regułą atrybucji sesji (model tej sesji to Haiku 5.5). Drugi trailer (Claude-Session) bez zmian.
