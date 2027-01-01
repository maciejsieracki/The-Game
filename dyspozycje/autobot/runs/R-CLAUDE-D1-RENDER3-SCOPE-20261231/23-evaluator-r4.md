# 23 EVALUATOR r4 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: FAIL
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: Oceniany commit 12d63036d21f58d200153612f5b1b66d8e4a46b1 (claude-wip/d1-render3-scope; kod w a575bca314, baza c519f10448). Diff względem bazy: 14 plików, +625/-47. Wszystkie w allowliście (src-tauri/frontend-v2/tools/repin-render3-scope.json, src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs, dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/). Poza allowlistą: 0. gra/: 0 plików. rust-port/: 0 plików (żadnej zmiany komentarzy w rendererze, cargo fmt/clippy nie dotyczą). `git diff --check c519f10448..12d63036d2`: rc=0. Mój worktree: /tmp/claude-0/s/218333677448/scratchpad/eval-1-RENDER3-SCOPE-20261231-r4 (usunięty po pomiarach).
TESTY:
- Kryterium 2: `node tools/verify-repin-render3-scope.mjs` z src-tauri/frontend-v2 w świeżym worktree: "verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)", rc=0, bez SKIP.
- Kryterium 3, self-test: `--self-test`: "self-test: 29/29 zabitych, negatywy 6/6", rc=0, 0 linii PRZEŻYŁ.
- Kryterium 3, negatyw rzeczywisty (nie tylko self-test): w worktree dopisano przed `pub fn build_merged_mesh` w rust-port/renderer/src/core/merge_decor.rs wywołanie `unit_batches_lod(&u, 1.0)`; verify: "FAIL C3: L3 ODLOZONA, but rust-port/renderer/src/core/merge_decor.rs references "unit_batches_lod" ...", rc=1. Plik przywrócony (git checkout), drzewo czyste.
- Negatyw KONTRA (nowe ustalenie, patrz pkt 1): w rust-port/renderer/src/gpu/oneline_probe.rs jedna linia `use crate::gpu::part_lod::unit_batches_lod; fn w(u: &MapUnitRenderer) { let _ = unit_batches_lod(u, 1.0); }` → verify: OK, rc=0. Czyli wywołanie produkcyjne przechodzi strażnika. Plik usunięty.
- Bramki `node tools/bramki-przed-push.mjs` (szybkie): zielone git-diff-check, i18n-kod-en, ignorowane-testy, frontend-ci-sciezki-testy; NIE SPRAWDZONO frontend-v2-szybkie i frontend-v2-newgame-rust-path (w moim worktree brak node_modules; operator r4 podaje zielone po npm ci, nieodtworzone przeze mnie). Wynik ogólny skryptu: NIEPELNY (zgodnie z jego zasadą).
- Sprawdzenie zakresu wiringu: crate'y zależne od civ-renderer (Cargo.toml) to rust-port/client (path dep), src-tauri (feature gpu3d) i ewentualnie rust-port/spike-gpu-embed; wszystkie src są w wiringDirs. rust-port/view-model i rust-port/engine nie zależą od renderera. Pokrycie wiringu wobec obecnego grafu zależności: kompletne.
- Potwierdzenie treści kotwic: rust-port/renderer/src/gpu/part_lod.rs:34 (small_part_cutoff), :140 (unit_batches_lod), :151 (city_batches_lod); rust-port/renderer/src/gpu.rs:128 (pub use bez as, poprawnie nieliczony). Web: gra/src/main.ts (pin 07d2fbd72f) wywołania applySmallPartLod w głównej pętli kamery (ok. linii 44291 i 44294), zgodnie z manifestem.
- Kryterium 1 (plik:linia, strażnik czy komentarze): patrz pkt 2.

BLOKADY: Ustalenie 1 (wiring omija jednoliniowe `use ...; wywołanie(...)`) — wymaga poprawki strażnika przed integracją. Brak innych blokad.

RUNDY: 4/10. Ostatni werdykt przed tą rundą: PASS-WITH-NOTES (FC r3, ustalenie 1 wymagane).

NASTĘPNY KROK: Obrona r4 (ten sam ID): naprawić ustalenie 1 w src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs (funkcja isWired, mjs:79-86) i dodać negatyw self-testu; potem Evaluator r5 i Final Control r4.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [ważne, wada strażnika w zakresie tematu] src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:81 i :84-85 (funkcja isWired). Gdy linia zaczyna się od `use`/`pub use` (regex plainUse), strażnik sprawdza WYŁĄCZNIE obecność `nazwa as` (renamed) i nigdy nie sprawdza wystąpienia nazwy jako wywołania. Ta sama linia może więc zawierać import i wywołanie produkcyjne, a strażnik to przepuszcza. Dowód: sonda z ustalenia wyżej -> verify rc=0 (oczekiwane FAIL, rc=1). Dokładnie ta sama treść w osobnej linii daje FAIL (sprawdzone w tej samej rundzie dla linii `pub fn`). Oczekiwana poprawka (wąska): dla linii plainUse przed testem wystąpienia usunąć prefiks importu, np. `const rest = t.replace(/^(pub(\([^)]*\))?\s+)?use\s[^;]*;/, '');` i zwrócić `renamed.test(t) || occ.test(rest)`; nie zmieniać reguły dla samego `pub use part_lod::{...};` (po usunięciu importu zostaje pusto, więc re-eksport nadal nie jest liczony, a negatyw "plain pub use re-export" dalej musi dać OK). Dodać do selfTest negatyw/mutację: jednoliniowe `use crate::gpu::part_lod::unit_batches_lod; fn w(u: &MapUnitRenderer) { let _ = unit_batches_lod(u, 1.0); }` w rust-port/renderer/src (oczekiwane FAIL). Łagodzenie, które NIE usuwa wady: cargo fmt rozbija takie linie, ale strażnik ma być lekslykalnie szczelny w swoim opisie (nagłówek mjs:19-28 mówi, że pojedynczy `use` bez `as` „nie jest wywołaniem”, co jest prawdziwe tylko dla czystej linii importu).

2. [nit, kryterium 1] Raport r4 (22-operator-r4.md, tabela kryteriów) stwierdza "strona: strażnik + manifest" bez wskazania linii, które w bazie c519f10448 powodowały czerwień. Dowód z kodu (korekta r6, Operator): baza wzorca absentPatterns (`smallPartLod`): rust-port/renderer/src/gpu/token_signs.rs:174 ORAZ rust-port/renderer/src/gpu/part_lod.rs:1, :8, :25, :31 (same komentarze `//!` / `///`). token_signs.rs:182 NIE jest trafieniem wzorca: to komentarz `///` z wiringCall `small_part_cutoff`. codeOnly (mjs:64-69) odfiltrowuje wszystkie te linie, więc licznik C3 = 0. Oczekiwane: w raporcie (np. 23/24) dopisać te plik:linia i wskazać, że rozstrzygnięcie „strażnik, nie komentarze” opiera się na filtrze codeOnly (mjs:64-69), który ignoruje wyłącznie linie zaczynające się od `//` i nie zmienia wzorców dla kodu. Bez tego kryterium 1 jest spełnione tylko pośrednio (przez obronę r3, pkt 5).

3. [nit, udokumentowane ograniczenie, bez poprawki w tej rundzie] codeOnly (mjs:61-68) pomija linie zaczynające się od `//` także wewnątrz literałów wieloliniowych (raw string), co jest jedyną ścieżką, na której kod produkcyjny mógłby ukryć wzorzec przed absentPatterns. Ryzyko pomijalne; warto dopisać do listy ograniczeń w nagłówku.

## Ocena kryteriów końca (dispatch)

| kryterium | wynik |
|---|---|
| 1. raport z plik:linia: błąd w strażniku, poprawiona właściwa strona | częściowo: strona właściwa (strażnik), dowód w obronie r3 pkt 5; brak linii bazowych w r4 (ustalenie 2) |
| 2. `node tools/verify-repin-render3-scope.mjs` rc=0 | spełnione (rc=0, OK) |
| 3. kontrola nie osłabiona; negatyw czerwony pokazany | negatyw plikowy w merge_decor.rs: spełnione; ALE wiring przez jednoliniowe use+wywołanie przechodzi (ustalenie 1) -> osłabienie w zakresie wiringu |
| 4. zmiany komentarzy w rendererze: fmt i clippy | N/A (brak zmian w rust-port) |

## Co sprawdzone i w porządku
- Allowlista: diff ograniczony do dozwolonych plików; gra/ i rust-port/ bez zmian; git diff --check czysty.
- Manifest repin-render3-scope.json: wszystkie 9 plików webu z SHA zgodne z C2; L1/L2 nadal ZAMKNIETA z warunkami stanu; L3 ODLOZONA z wiringCalls i wiringDirs.
- Self-test: 29/29 mutacji zabitych, 6/6 negatywów nieczerwonych (lista w mjs:212-222 wygląda poprawnie dla przypadków wymienionych w raportach).
- Wykrywanie aliasów (`let f = ...`) i renamed use (`... as x`) działa (pokrywa je zwykły occ-regex).
- Pokrycie katalogów (wiringDirs) względem grafu crate'ów: kompletne dla obecnego repo.
- i18n-kod-en: zielone; nowe linie bez polskich znaków (zgodnie z obroną r3 pkt 4).

## Uwagi do procesu
- Commit raportu operatora (22-operator-r4.md) wymienia atrybucję `Claude Haiku 5.5`, a dispatch prosił o Sonnet 5.6; rozbieżność oznaczona przez operatora do decyzji Final Control. Poza zakresem oceny kodu.
- Worktree tematu wt-r3s ma nieśledzony plik 19-evaluator-r3.md (poprzednia runda); nie został tu dodany ani zmieniony.
