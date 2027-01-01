STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: jeden plik, `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` (allowlista). Baza 8bb18211bb (dispatch) na c519f10448; gałąź claude-wip/d1-render3-scope; SHA commita: patrz pole commit w wyniku. Renderer (`part_lod.rs`, `token_signs.rs`) i `gra/` NIETKNIĘTE. Manifest `repin-render3-scope.json` NIE zmieniony.

PRZYCZYNA (kryterium 1, dowód plik:linia):
- Czerwień była w strażniku, nie w komentarzach. Kontrola C3 dla kotwicy L3 (status ODLOZONA, `absentPatterns`: `small_part_lod`, `smallPartLod`, `apply_small_part_lod`) skanowała surowy tekst plików `.rs` w `rust-port/renderer/src`, także komentarze.
- Trafienia przed zmianą (dowód): `rust-port/renderer/src/gpu/part_lod.rs:1` (`//! LOD ... render/smallPartLod.ts`) i `rust-port/renderer/src/gpu/token_signs.rs:174` (`/// Whether SmallPartLod ...`, `smallPartLod.ts:103-131`). Są to cytaty źródła webowego w dokumentacji, nie port.
- Komentarze są poprawne (opisują pochodzenie algorytmu), więc poprawiono stronę strażnika, nie komentarze.

POPRAWKA (tylko strażnik):
- `verify-repin-render3-scope.mjs`: dodana funkcja `codeOnly()` (usuwa linie zaczynające się od `//`, także `///` i `//!`); gałąź ODLOZONA liczy wzorce tylko w kodzie. Wzorce kodowe pozostają bez zmian; podjęcie L3 jako kod (np. `pub fn apply_small_part_lod`) nadal daje FAIL.
- `--self-test`: dodany negatyw „komentarz cytujący smallPartLod (not a port) → oczekiwany brak FAIL”. Zakres kontroli nie zawężony dla kodu (mutacja L3 w self-teście nadal zabijana).

TESTY (przed → po):
- PRZED: `node tools/verify-repin-render3-scope.mjs` (w src-tauri/frontend-v2) → rc=1, `FAIL (2)`: C3 part_lod.rs:1 „smallPartLod”, token_signs.rs:174 „smallPartLod”. `--self-test` → rc=2 (przebieg bazowy nie czysty, więc samotest nie mógł się wykonać).
- PO (kryterium 2): `node tools/verify-repin-render3-scope.mjs` → `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0. C2 NIE w SKIP (ref webu 86d510c66 i 9b019a7d8 dostępne lokalnie).
- PO (kryterium 3, negatyw): `--self-test` → 20/20 zabitych, negatywy 1/1, rc=0.
- PO negatyw na dysku (kryterium 3): do `rust-port/renderer/src/gpu/part_lod.rs` dopisano `pub fn apply_small_part_lod() {}` (po kopii `.bak`) → `FAIL C3: L3 ODLOZONA, ale rust-port/renderer/src/gpu/part_lod.rs zawiera "small_part_lod"` oraz `... "apply_small_part_lod"`, `FAIL (2)`, rc=1. Plik przywrócony z kopii; `git status` pokazuje tylko verifier.
- Kryterium 4: brak zmian w rendererze, więc `cargo fmt` i `clippy` nie były wymagane i NIE uruchamiano; katalog `.target` nie powstał.
- `node tools/bramki-przed-push.mjs` (po `npm ci` w worktree tematu, 60 pakietów): rc=0. ZIELONE: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (164 s), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. CZERWONE: brak. NIE URUCHOMIONO (tylko CI, wg bramki): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml. Pełny zestaw nie jest zielony lokalnie.
- `git diff --check`: rc=0.

UWAGI (PASS-WITH-NOTES):
1. Dług w planie, nie w strażniku: `rust-port/renderer/src/gpu/part_lod.rs` to port algorytmu smallPartLod (`small_part_cutoff`, `unit_batches_lod`, `city_batches_lod`, `survives_lod` w token_signs.rs). Plik `dyspozycje/rust-port/p5/P5-REPIN-WEB-RENDER-3.md` (§5 linia 51, §6 linia 98-99) i kotwica L3 mówią „brak portu w Rust”, co jest nieprawdziwe pod tymi nazwami. Wywołania są wyłącznie w `rust-port/renderer/tests/gpu_web_compare.rs` (5095-5196, 5556-5563) i w eksporcie `gpu.rs:128`. W runtime (poza testami) nie znaleziono wywołania — czyli kod istnieje, ale nie jest podpięty do klatki. Strażnik wzorcami nazw tego nie wykryje (nie łapie zmiany nazwy). To jest decyzja właściciela planu: czy L3 zostaje ODLOZONA (z dopiskiem o portu bez wpięcia), czy zmienia status. Nie zmieniałem statusu.
2. Wpięcie w CI nie wykonane (należy do D5). Do wpięcia: `verify:repin-render3` i `verify:repin-render3:mutate` (zdefiniowane w `src-tauri/frontend-v2/package.json` linie 49-50) w jobie frontend-v2, po ustaleniu, że refy webu są pobierane (`git fetch origin` dla 86d510c66 i 9b019a7d8). Bez refów C2 daje SKIP, a SKIP nie jest PASS.
3. Dyscyplina nazw i języka: nowe linie kodu i komentarzy po angielsku, bez polskich znaków; bramka i18n-kod-en zielona.
4. Commit: stopka trailerów wg reguły systemowej (Co-Authored-By: Claude Haiku 5.5). Korekta (zarzut Evaluatora 3): plik `00-dispatch.md` (34 linie) NIE zawiera listy trailerów; trailer „Sonnet 5.6” pochodził z treści zadania orkiestratora rundy, a nie z dispatchu. Wybór trailera rozstrzygała reguła atrybucji systemowej, nie dispatch.

BLOKADY: brak blokad tematu. Ograniczenie: pełny zestaw bramek wymaga CI (lista wyżej).

RUNDY: 1/10. Ostatni werdykt: — (Operator r1). Decyzja wymagana: nie (wpis L3 do rozstrzygnięcia przez właściciela planu, nie blokuje strażnika).

NASTĘPNY KROK: Evaluator r1 (weryfikacja powyższych dowodów, w tym negatywu na dysku), potem Final Control. Decyzja właściciela planu o statusie L3 i wpięcie w CI (D5) poza tym tematem.

DEPLOY/PUSH: NIE WYKONANO
