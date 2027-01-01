STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: Okno map3d pokazuje znaczki żetonu 1:1 jak web.

ZMIANY/COMMIT:
Oceniany `db7452aa1a7bb6df95dfa2439aa1620bd090e006` (kod: `0cd31331a6`), baza `c2de6edf82`. Evaluator nie poprawiał kodu i nie commitował.
Zakres diffu: `src-tauri/src/gpu3d/{mod.rs, runtime.rs, scene.rs, sign_list.rs}` i katalog runu. Mieści się w allowliście; `rust-port/`, `gra/`, `.github/`, `lib.rs` i `siege_tests.rs` bez zmian. W `object_batches_with_units` dopięty jest tylko ogon listy (znaki po miastach). Cały diff kodu przeczytany.

Kryteria końca (sprawdzone we własnym świeżym worktree):
1. `tabela.md`: PRAWDA. Sprawdziłem wyrywkowo odnośniki web na pinie `07d2fbd72` (`unitVeteranBadges.ts`, `unitUpgradeBadges.ts`, `unitStatPlate.ts`, `generalHexRing.ts`, `units.ts`); zgadzają się. Braki spoza `token_signs` (stos ×N, czaszka, moneta, LOD modeli) są wypisane osobno.
2. Zrzuty web i port, z bliska i z daleka, z różnicami: PRAWDA. Obejrzałem zrzuty Operatora `token_signs` i `general_ring_far`: znaki w oknie po zmianie odpowiadają web, przed zmianą ich nie było, a jaśniejsza głęboka woda jest taka sama przed i po. Dodatkowo wyrenderowałem offscreen przez `World::render` własne kadry (tymczasowy test, usunięty): gwiazdki, gwiazda dowódcy, odznaki i medaliony są widoczne. Strony web (Chromium) nie odtwarzałem.
3. Test przez listę okna, czerwieniejący po cofnięciu: PRAWDA. Pięć własnych mutacji (kopia pliku, potem przywrócenie), każda daje czerwony wynik:
   - bez ogona w `object_batches_with_units`: 2 z 3 czerwone (test marszu zostaje zielony, bo `sync_signs` dokłada ogon);
   - bez `sync_signs` w `tick_move`: test marszu czerwony;
   - bez `set_sign_lod` w `set_zoom_lod`: test LOD czerwony;
   - `return Ok(())` zamiast `return self.sync_signs()` przy tym samym poziomie zoomu: test LOD czerwony;
   - klucz cache bez odcięcia LOD: test LOD czerwony.
   Znikanie z jednostką oraz ukrycie (poza ramką i poza `visibleIds`) obejmuje pierwszy test.
4. Kamera nie przebudowuje list: PRAWDA. Test stojącej kamery i kroków zoomu przechodzi. Sam zmierzyłem przesuwanie kamery (5 skoków, ten sam zoom): eksporty znaków +0, budowy listy 3 -> 3, te same `Arc`. Istniejące testy nie są usunięte ani osłabione (trzy rozszerzone o etykietę `owner:`, jeden wzmocniony). Bramki poniżej zielone.

TESTY (własne przebiegi na `db7452aa1a`, Rust 1.100.1, adapter programowy):
- `cargo test --features gpu3d --lib`: 443 passed, 0 failed, 14 ignored.
- `cargo clippy --all-targets -- -D warnings`, z cechą gpu3d i bez: kod 0.
- `cargo fmt --check`: 0; `git diff --check c2de6edf82 HEAD`: 0.
- `check-new-code-en.mjs --base c2de6edf82 --head HEAD`: 0 trafień.
- `node tools/bramki-przed-push.mjs --base c2de6edf82` (bez `--pelne`): kod 0, szybkie bramki zielone, w tym kroki frontu, harnessy i18n i typecheck.
- `node --test` frontend-v2, jawna lista z `git ls-files` (102 pliki): 991 testów, 984 pass, 0 fail, 7 skipped. Operator podał 101 plików i 980 testów; front nie jest ruszany przez temat, więc różnica bierze się z doboru listy.
- NIE URUCHOMIONO: `web_compare` (renderer bez zmian), bramki tylko-CI, `bridge-contract-cjs`. `bridge_contract` silnika nie dotyczy (`lib.rs` bez zmian).

Porównanie z raportem Operatora: liczby testów Rust i wyniki mutacji się zgadzają. Pomiaru kosztu marszu (release) nie powtarzałem.

Uwagi (nie do naprawy w tej rundzie):
- Koszt marszu: ruch jednego żetonu eksportuje w każdej klatce znaki wszystkich widocznych żetonów (według Operatora 1,8 ms przy 60 jednostkach, 23 ms przy 640). Wynika to z kodu `sign_list.rs`; poprawka bez rozjazdu z eksportem wymaga funkcji per żeton w `rust-port/renderer` (D1). Warto dopisać do rejestru przy integracji.
- D1 prosił o cache nowych grup w `gpu/list_cache.rs`; jest w `src-tauri/src/gpu3d/sign_list.rs`, bo `rust-port/` leży poza allowlistą. Test `exported_batches` obejmuje te partie.
- Natywne okno i Windows: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna).
DEPLOY/PUSH: NIE WYKONANO
