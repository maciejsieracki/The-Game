# 20 OBRONA r3 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: Baza 0bf9eb9f4be778ee0a63fa0baf4c3e5c1b239b59 (claude-wip/d1-render3-scope). Kod: commit 5048531652 (obrona r3), jeden plik: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs (+36/-16). Commit raportu: SHA końcowego commita w polu `commit`. Allowlista zachowana; brak zmian w gra/, rust-port/, .github/, WERSJE.md, repin-render3-scope.json (manifest bez zmian). Nie tworzono cargo target; .target nie istnieje. Plik 19-evaluator-r3.md jest nieśledzony w worktree i nie został dodany do commitów.
TESTY:
- verify (src-tauri/frontend-v2, rc): `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0.
- `--self-test`: `self-test: 29/29 zabitych, negatywy 6/6`, rc=0 (przed: 24/24 i 7/7).
- Negatywy plikowe (plik tworzony na dysku, po pomiarze usuwany, drzewo czyste):
  - A: rust-port/renderer/src/tests/probe.rs z `crate::gpu::part_lod::unit_batches_lod(&u, 1.0)` → FAIL `ODLOZONA, but rust-port/renderer/src/tests/probe.rs references "unit_batches_lod"`, rc=1 (była sonda OK, rc=0).
  - B: rust-port/renderer/src/gpu/alias_probe.rs z `let f = crate::gpu::part_lod::unit_batches_lod; let _ = f(&u, 1.0);` → FAIL, rc=1 (była OK, rc=0).
  - D: src-tauri/src/probe_tests.rs z `city_batches_lod(&c, 1.0)` → FAIL, rc=1.
  - E: rust-port/renderer/tests/probe_outside.rs z wywołaniem → OK, rc=0 (katalog tests/ poza skanowanymi dirami; oczekiwane).
  - C: dopisanie `pub fn eval_probe() { let _ = unit_batches_lod(&u, 1.0); }` do rust-port/renderer/src/core/merge_decor.rs → FAIL, rc=1.
- Bramki (`node tools/bramki-przed-push.mjs` na 5048531652): git-diff-check ZIELONA, i18n-kod-en ZIELONA (0 trafień), ignorowane-testy ZIELONA, frontend-v2-szybkie ZIELONA, frontend-v2-newgame-rust-path ZIELONA, frontend-ci-sciezki-testy ZIELONA. WYNIK: szybkie zielone. Nie uruchomiono (długie / tylko CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, bridge-contract.yml.
- Przed poprawką bramka i18n-kod-en była CZERWONA (HEAD 0bf9eb9, mjs:135, literał `wywołuje` z callRe). Po commicie 5048531652 zielona.
- `git diff --check`: rc=0.
- Cargo fmt/clippy: nie dotyczą (brak zmian w Rust).
BLOKADY: brak. Ograniczenia strażnika opisane w nagłówku (patrz odpowiedź 2).
RUNDY: 3/10 (obrona r3)
NASTĘPNY KROK: Final Control r3 (ten sam ID) na commicie raportu; następnie integracja przez orkiestratora. Wpięcia w CI nie zmieniano (należy do D5).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r3 (19-evaluator-r3.md)

1. PRZYJMUJĘ — wyjątek testowy zawężony. Dowód: mjs:64-67 (`isTestPath`): `return /^(rust-port\/renderer|src-tauri)\/tests\//.test(p);`. Usunięte dopasowania `tests.rs`, `*_tests.rs`, `*_test.rs` i `(^|\/)tests\/` dla src. Pętla wiringu mjs:147 `if (isTestPath(f)) continue;` nie zwalnia już plików w src. Sondy A i D (plik:linia w src) dają FAIL rc=1 (powyżej). Self-test: negatyw "tests/ w src" zamieniony na mutację `L3 wiring: production call under src tests/ directory (not exempt)`; analogicznie `tests.rs`-named (`scene/probe_tests.rs`) i src-tauri `*_tests.rs` — wszystkie w `muts` (mjs ok. 273-275), oczekują FAIL i są ZABITE. Negatyw wywołania w rust-port/renderer/tests/ zostawiony jako zielony (mjs:242), z uwagą, że ten katalog nie jest skanowany (jest poza wiringDirs), więc ten negatyw sprawdza zakres, a nie samą logikę zwolnienia.

2. PRZYJMUJĘ — obejście aliasem zamknięte. Dowód: mjs:74-82 (`isWired`): każde wystąpienie identyfikatora poza `fn name` (regex `(?<!\bfn\s+)\b${name}\b`, mjs:75) jest wiringiem; zwykły `use`/`pub use` bez `as` nie jest liczony (mjs:76-80: `plainUse` i tylko `renamed` dla linii importu). Sonda B (`let f = ...unit_batches_lod; f(&u,1.0)`) → FAIL rc=1. Mutacje self-testu dodane: `alias by value reference` (mjs ok. 276) i `alias by use-rename (use ... as ulod)` (mjs ok. 277) — obie ZABITE. Ograniczenia zapisane jawnie w nagłówku (mjs:19-28): wykrywanie leksykalne, nie kompilatorowe; bez wykrycia pozostają podpięcia przez makro albo nazwę zbudowaną w czasie kompilacji; komentarze końcowe i bloki `/* */` są liczone (over-strict). Na HEAD nie ma żadnego trafienia w kodzie produkcyjnym (sprawdzone dry-runem: 0 HIT w rust-port/renderer/src i src-tauri/src), a re-eksport `pub use part_lod::{...}` w gpu.rs:128 jest poprawnie poza liczeniem.

3. PRZYJMUJĘ — opisy zaktualizowane: nagłówek mjs:19-28 (wyjątek testowy tylko dla rust-port/renderer/tests/ i src-tauri/tests/, pliki test-owe w src nie są zwolnione; lista ograniczeń); self-test: negatywy nazwowe w src usunięte z listy negatywów (mjs ok. 236-243), nazwy negatywów zmienione na "not a reference".

4. ODRZUCAM — zarzut nie wymaga zmiany. Dowód: bramka i18n-kod-en (tools/i18n/check-new-code-en.mjs) nie liczy linii starych, tylko dodane przez gałąź (`0 trafień`, wynik zielony po 5048531652). Nowe linie tego tematu nie mają polskich znaków: `git diff -U0 -- src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs | grep '^+' | grep -P '[ąćęłńóśźż...]'` → pusto. Stare literały z polskimi znakami (mjs:100, 105, 139, 164, 291, 309) nie są dodane w tym temacie. Uwaga do premisy zarzutu: checker wprost obejmuje literały ("code, comments, test names and string literals alike"), więc nie jest prawdą, że literały są poza KOD-EN; są poza zakresem tylko dlatego, że nie są nowe. Zostawiam stare literały bez zmian.

5. PRZYJMUJĘ — plik:linia podane tutaj (w raporcie r3 ich nie było). Rozstrzygnięcie "strażnik vs komentarze": strona to strażnik. Komentarze `//` w rust-port/renderer/src/gpu/part_lod.rs i gpu/token_signs.rs (np. token_signs.rs:182, `///`) są ignorowane przez `codeOnly` w src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:57-62 (HEAD 5048531652; w d371e518a2 ta sama funkcja była pod mjs:40-46). Wada strażnika była w tym, że wzorce i wywołania nie były liczone poprawnie dla nazw portu; naprawiona kontrolą wiringu: `isWired` mjs:74-82, wywołanie mjs:147-151, lista `wiringCalls` w repin-render3-scope.json (kotwica L3). Dowód, że komentarze nie są przyczyną: w HEAD 0bf9eb9 `verify` przechodzi po zmianie nazw, a dry-run 0 HIT.

6. PRZYJMUJĘ — pomiary powtórzone na finalnym kodzie 5048531652 (wyniki wyżej): verify rc=0; self-test wszystkie mutacje ZABITE (29/29) i negatywy 6/6, rc=0; negatyw plikowy merge_decor.rs rc=1; sondy A, B, D rc=1; sonda E (tests/ poza skanem) rc=0.

## Ograniczenia (jawnie)
- Kontrola jest leksykalna. Nie wykrywa podpięcia przez makro ani nazwy składanej w czasie kompilacji. Zapisane w nagłówku mjs.
- Negatyw E sprawdza katalog spoza skanu, więc jest zielony z konstrukcji; to nie dowodzi logiki wyjątku, tylko że katalog nie jest skanowany.
- Pełne bramki (`--pelne`) nie były uruchamiane; zrobi je CI.
- Trailer Co-Authored-By: w poleceniu podano "Claude Sonnet 5.6", a w commitach użyto "Claude Haiku 5.5" (model tej roli i wytycznych atrybucji sesji). Rozbieżność zgłaszam do decyzji orkiestratora; nie wpływa na treść kodu.
