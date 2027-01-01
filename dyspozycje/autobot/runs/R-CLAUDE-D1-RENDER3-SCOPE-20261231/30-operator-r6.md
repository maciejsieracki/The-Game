# 30 OPERATOR r6 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.

ZMIANY/COMMIT: gałąź claude-wip/d1-render3-scope, poprzedni HEAD 9272ee079eb666911401a35c70839312ea0414b3, baza c519f10448675be0ef6efc1eb8738c4c7de50f7f. Commit tej rundy zmienia wyłącznie pliki w katalogu runu:
- 22-operator-r4.md: wiersz 5 tabeli kryteriów (pełna baza wzorca) i ustalenie 1 (`//` poprawione na `///`);
- 23-evaluator-r4.md: ustalenie 2 (dowód z kodu i numery linii codeOnly). Plik był nieśledzony, teraz wchodzi do commita, żeby korekta była trwała;
- 24-obrona-r4.md: odpowiedź 2;
- 26-operator-r5.md: dopisek wycofujący uzasadnienie odmowy;
- 28-obrona-r5.md: dopisek uzupełniający (korekta r5 pomijała part_lod.rs);
- 30-operator-r6.md: ten raport.
Kod bez zmian (verify-repin-render3-scope.mjs, repin-render3-scope.json, rust-port/, gra/).

## Ustalenia Final Control r5

1. NAPRAWIONE. Baza wzorca absentPatterns (`smallPartLod`): rust-port/renderer/src/gpu/token_signs.rs:174 ORAZ rust-port/renderer/src/gpu/part_lod.rs:1, :8, :25, :31 (same komentarze `//!` / `///`). token_signs.rs:182 NIE jest trafieniem wzorca: to komentarz `///` z wiringCall `small_part_cutoff`. codeOnly (verify-repin-render3-scope.mjs:64-69) odfiltrowuje wszystkie te linie, więc licznik C3 = 0. W linii 174 trafia cytat `smallPartLod.ts:103-131`; sam napis `SmallPartLod` nie trafia (wzorzec rozróżnia wielkość liter).
2. PRZYJĘTE. Zakaz czytania katalogu raportów nie był podstawą do odmowy Operatora r5. Dopisek w 26-operator-r5.md.
3. Zarzut 2 (nit, polskie literały w komunikatach mjs: linie 151, 176, 180, 181, 304, 306, 322, nazwy przypadków 265-266): DO DECYZJI CZŁOWIEKA (orkiestrator). Nie blokuje: linie pochodzą ze starego commita d531e5e5 (306 z d371e518, bez diakrytyk), a bramka i18n-kod-en liczy tylko nowe linie (wg FC r5: 0 trafień, 154 linie; słowa bez diakrytyk to poziom warn). Blame nie był powtarzany w r6.
4. Notatka N-3, do potwierdzenia przez orkiestratora: manifest używa zakresu webu 86d510c66 -> 9b019a7d8 (wg FC r5 `9b019a7d8` i `07d2fbd72f` są w .github/scripts/web-pins.tsv jako piny innych repinów), a zlecenie wskazuje pin 07d2fbd72f jako źródło prawdy. Nie jest to wada kodu.
5. ZAMKNIĘTE w tym worktree: tools/bramki-przed-push.mjs zwraca rc 0, obie bramki frontend-v2 są zielone (node_modules obecne w src-tauri/frontend-v2 tego worktree, npm ci w r6 nie było potrzebne).

Poza zakresem korekty: 25-final-control-r4.md także pisze, że trafienie wzorca jest "tylko w :174". To historyczny raport Final Control, nie zmieniałem go; obowiązuje punkt 1.

## Pomiar (worktree tematu)

`grep -nE 'small_part_lod|smallPartLod|apply_small_part_lod' rust-port/renderer/src/gpu/part_lod.rs rust-port/renderer/src/gpu/token_signs.rs`

```text
part_lod.rs:1://! LOD of the small model parts by camera distance: `render/smallPartLod.ts`
part_lod.rs:8://! plate is skipped by name (`smallPartLod.ts:103`), sprites and line loops
part_lod.rs:25:/// `BUCKET_BASE` (`smallPartLod.ts:19`).
part_lod.rs:31:/// `smallPartLod.ts:82-83`, `:99`) at camera distance `cam_dist`, vertical
token_signs.rs:174:/// Whether `SmallPartLod` leaves `b` drawn (`smallPartLod.ts:103-131`): a mesh
```
(ścieżki skrócone z rust-port/renderer/src/gpu/)

Te same trafienia po odrzuceniu linii zaczynających się od `//` (`| grep -vcE '^[^:]+:[0-9]+:\s*//'`): 0.

`grep -nE 'small_part_cutoff|unit_batches_lod|city_batches_lod' rust-port/renderer/src/gpu/token_signs.rs`

```text
182:/// `matrixWorld`. `lod_cutoff` = [`super::small_part_cutoff`] of the frame
```

Czerwień w bazie (tymczasowy worktree na c519f10448, usunięty po pomiarze): `node tools/verify-repin-render3-scope.mjs` -> rc=1, "FAIL (2)": part_lod.rs zawiera "smallPartLod", token_signs.rs zawiera "smallPartLod". Błąd był w strażniku (liczył komentarze), komentarze w rendererze pozostają bez zmian.

## Kryteria końca

| kryterium | wynik |
|---|---|
| 1. raport z dowodem plik:linia, poprawiona właściwa strona | spełnione: punkt 1 i pomiar powyżej; strona: strażnik |
| 2. verify rc=0 | spełnione: "OK (9 plików webu, 3 kotwic Rust)", rc=0 |
| 3. negatyw czerwony | spełnione: self-test 30/30 zabitych, negatywy 6/6; czerwień na realnych plikach pokazana w r5 (27-evaluator-r5.md, 29-final-control-r5.md), kod od tamtej pory bez zmian |
| 4. komentarze w rendererze: fmt i clippy | nie dotyczy (rust-port bez zmian) |

TESTY:
- Przed (baza c519f10448): verify rc=1, FAIL (2).
- Po: verify rc=0; self-test 30/30, negatywy 6/6.
- `node tools/bramki-przed-push.mjs --base c519f10448675be0ef6efc1eb8738c4c7de50f7f`: rc=0. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (109,5 s), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Czerwone: brak. Nie sprawdzono: brak. Długie i tylko-CI bramki (gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract, frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml) NIE URUCHOMIONE, więc to nie jest pełny zielony zestaw. Przebieg na drzewie roboczym przed commitem tej rundy (HEAD 9272ee079e + zmiany tylko w raportach).
- `git diff --check`: rc=0.
- Cargo nie uruchamiane (brak zmian w Rust).

BLOKADY: brak. Do orkiestratora: punkty 3 i 4; wpięcie strażnika w CI należy do D5 (krok `node tools/verify-repin-render3-scope.mjs` z katalogu src-tauri/frontend-v2, opcjonalnie też `--self-test`; wymaga dostępnych refów webu 86d510c66 i 9b019a7d8, inaczej C2 daje SKIP).

Nieśledzone raporty 19, 21, 25, 27, 29 (inne role) zostały w worktree bez zmian i poza commitem.

RUNDY: 6/10. Ostatni werdykt: Final Control r5 FAIL (baza błędu w raportach); poprawione w tej rundzie.
NASTĘPNY KROK: Evaluator r6, potem Final Control r6.
DEPLOY/PUSH: NIE WYKONANO
