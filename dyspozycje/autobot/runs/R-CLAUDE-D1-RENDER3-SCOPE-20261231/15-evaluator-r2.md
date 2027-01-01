STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: ocenionych SHA d9e431922af228d70b6eb0ed040edcd39ec79746 (gałąź claude-wip/d1-render3-scope). Diff względem bazy c519f10448 (dispatch 8bb18211bb): 3 pliki, wszystkie w allowliście: `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` (M), `dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/00-dispatch.md` (A), `.../10-operator-r1.md` (A). Brak zmian w `gra/`, `rust-port/`, manifeście `repin-render3-scope.json` i w CI. Ewaluator nie zmieniał kodu i nie commitował. Worktree ewaluatora (`--detach d9e431922a`) usunięty po ocenie.

TESTY (własny pomiar ewaluatora, świeży worktree):
- Kryterium 1 (plik:linia): potwierdzone. `rust-port/renderer/src/gpu/part_lod.rs:1` to `//! LOD ... render/smallPartLod.ts` (dokumentacja, nie port), `rust-port/renderer/src/gpu/token_signs.rs:174` to `/// Whether SmallPartLod ...`. Błąd był w strażniku (gałąź ODLOZONA liczyła komentarze), poprawiony strażnik: `verify-repin-render3-scope.mjs:40-52` (`codeOnly`), `:106-107` (użycie). Komentarze w rendererze nietknięte.
- Kryterium 2: `cd src-tauri/frontend-v2 && node tools/verify-repin-render3-scope.mjs` -> `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0, bez SKIP (`git cat-file -t` dla 86d510c66, 9b019a7d8, 460705906 = commit).
- Kryterium 3, samotest: `--self-test` -> `self-test: 20/20 zabitych, negatywy 1/1`, rc=0. Negatyw „komentarz cytujący smallPartLod" = OK (brak FAIL).
- Kryterium 3, negatyw na dysku (własny): dopisano `pub fn apply_small_part_lod() {}` do `rust-port/renderer/src/core/merge_decor.rs` -> `FAIL C3: L3 ODLOZONA, ale .../merge_decor.rs zawiera "small_part_lod"` oraz `"apply_small_part_lod"`, `verify-repin-render3-scope: FAIL (2)`, rc=1. Plik przywrócony `git checkout`, `git status` czysty.
- Kryterium 4: nie dotyczy (brak zmian w rendererze); cargo nie uruchamiany, katalog `.target` nie powstał.
- `git diff --check c519f10448 d9e431922a -- <verifier>`: rc=0.
- Bramka i18n-kod-en (`LANG_LINT_BASE=c519f10448 node tools/i18n/check-new-code-en.mjs`): `0 hit(s); 0 warning(s); 36 in-scope added line(s)`, rc=0. Polskich znaków w dodanych liniach brak (grep na `+` w diffie).
- Pełnego `bramki-przed-push.mjs` nie powtarzałem (ciężkie kroki frontend-v2, ok. 164 s + npm ci); wynik operatora r2 (zielone kroki lokalne, niepełny zestaw) traktuję jako niezweryfikowany przez ewaluatora poza i18n.
- Poprzednie ustalenia Final Control r1 (i18n-kod-en czerwona na ad163cd7d2, polskie komentarze w :17-18, nagłówek :15) są w d9e43 usunięte: komentarze po angielsku, i18n zielona.

BLOKADY: brak blokad tematu w zakresie commita. Otwarte (do decyzji właściciela planu, patrz ustalenie 1): luka wykrywania L3.
Wpięcie `verify:repin-render3` w CI pozostaje poza tematem (D5).

USTALENIA (zakres tematu):
1. (ważne, do decyzji właściciela, nie blokuje mergu tego commita) Strażnik nie wykrywa istniejącego portu smallPartLod, mimo że kotwica L3 ma status ODLOZONA ("pojawienie się portu = FAIL"). Dowód: `rust-port/renderer/src/gpu/part_lod.rs:34` `pub fn small_part_cutoff`, `:140` `pub fn unit_batches_lod`, `:151` `pub fn city_batches_lod`; `rust-port/renderer/src/gpu/token_signs.rs:177` `fn survives_lod`; `rust-port/renderer/src/gpu.rs:128` eksport `pub use part_lod::{...}`. Żadne z nich nie zawiera wzorców `small_part_lod|smallPartLod|apply_small_part_lod` w kodzie, więc C3 przechodzi zielono. Stan „brak portu w Rust" z `src-tauri/frontend-v2/tools/repin-render3-scope.json:21` (`znaczenie`) i z `P5-REPIN-WEB-RENDER-3.md` §5-§6 jest nieprawdziwy. Oczekiwana poprawka: decyzja właściciela planu o nowym statusie L3 (np. port istnieje, bez wpięcia do klatki), a następnie zmiana strażnika tak, by mierzył wpięcie (np. wywołanie `unit_batches_lod`/`city_batches_lod` poza testami i `survives_lod`), a nie same nazwy. Samo dopisanie `small_part_cutoff` do `absentPatterns` teraz dałoby czerwony wynik, więc nie jest to poprawka jednoznaczna bez decyzji. Kwalifikacja: wada wykrywania w zakresie GOAL, ale poza zakresem edycji tego commita.
2. (nit, pre-existing) Polskie komentarze i literały pozostały w nietkniętych liniach `verify-repin-render3-scope.mjs`: `:2`, `:4`, `:7`, `:10`, `:20-21`, `:63`, `:89`, `:168`, `:174`, `:232`, `:240` (np. `Użycie`, `Gdy ref webu`, `Env z podmienionym`). Bramka i18n sprawdza tylko dodane linie, więc przechodzi. Nie blokuje; opcjonalnie do osobnego porządku.
3. (nit, proces) `10-operator-r1.md` pisze, że dispatch nakazuje trailer `Sonnet 5.6`. W `00-dispatch.md` (linie 1-34) takiej listy trailerów nie ma. Raport operatora wymaga korekty tego zdania.
4. (nit) Samotest ma jeden negatyw (komentarz `//`). Nie pokrywa komentarzy blokowych `/* */` (świadomie over-strict, zgodnie z komentarzem w kodzie) ani wielowierszowych literałów surowych. Brak ominięcia dla realnego kodu stwierdzony: filtr usuwa wyłącznie linie zaczynające się od `//`, które nie są kodem Rust.

RUNDY: 2/10. Ostatni werdykt: FAIL (Final Control r1, poprawka i18n). Ewaluator r2: PASS-WITH-NOTES. Decyzja wymagana: tak, tylko dla ustalenia 1 (status L3 i sposób wykrywania wpięcia), poza tym tematem nie wymagana.
NASTĘPNY KROK: Final Control r2 na SHA d9e431922a (kryteria 2-4 zweryfikowane powyżej). Ustalenie 1 przekazać właścicielowi planu jako pytanie DECISION_REQUIRED, nie wdrażać w tym temacie bez decyzji. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO
