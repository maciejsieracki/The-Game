STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: Okno map3d pokazuje znaczki żetonu 1:1 jak web.

ZMIANY/COMMIT:
Oceniany `8f769af7009ab0a965fe764102d0daf154436682`. Evaluator nie poprawiał kodu i nie commitował.

Zakres. Baza z dispatchu to `c2de6edf82`; po scaleniu z wip diff od niej zawiera też cudze zmiany, więc zakres tematu czytałem jako `6ed99fdee8..8f769af700` (`6ed99fdee8` to merge-base z wip i jest na `origin/rust-port-wip/civ3-claude-20261220`). 13 plików:
- `src-tauri/src/gpu3d/{mod.rs,runtime.rs,scene.rs,sign_list.rs}` i katalog runu: w allowliście;
- `src-tauri/frontend-v2/tools/{repin-render3-scope.json,verify-repin-render3-scope.mjs}`: **poza allowlistą z dispatchu `a67cba18cb`** (dispatch bez dopisku, uwaga 1);
- `rust-port/`, `gra/`, `.github/`, `lib.rs`, `siege_tests.rs`: bez zmian od tematu.
Cały diff kodu przeczytany. Scalenie `f53a565c3c`: `git show --remerge-diff` pokazuje tylko rozwiązanie dwóch sąsiednich `use` w `scene.rs` (zostały oba). W `object_batches_with_units` dopięty jest tylko ogon listy.

Ustalenie 1 z FC rundy 1: NAPRAWIONE. Strażnik i jego self-test są zielone na scalonym drzewie.

Kryteria końca (zmierzone we własnym świeżym worktree):
1. `tabela.md`: PRAWDA. Wyrywkowo sprawdzone odnośniki na pinie `07d2fbd72` (`unitVeteranBadges.ts:139-141,275`, `unitUpgradeBadges.ts:156-196,369`, `unitStatPlate.ts:154,286,803-806`, `generalHexRing.ts:22-28,152`, `units.ts:6204-6285,6498-6509,6915-6940`, `smallPartLod.ts`, `main.ts:44289-44293`): zgodne. Braki spoza `token_signs` są wypisane osobno.
2. Zrzuty web i port, z bliska i z daleka, różnice wypisane: PRAWDA. Obejrzałem `token_signs` i `general_ring_far`: w kolumnie „po” są te same znaki w tych samych miejscach co w web, w „przed” ich nie ma. Jaśniejsza głęboka woda jest taka sama przed i po. Zrzutów nie odtwarzałem (kod okna bez zmian od rundy 1).
3. Test przez listę okna czerwieniejący po cofnięciu: PRAWDA. Trzy testy `window_*sign*` zielone. Trzy własne mutacje na `8f769af700` (`runtime::tests::window_`, przywrócone z kopii):
   - bez znaków w `object_batches_with_units`: 6 czerwonych (w tym test listy i test LOD);
   - bez `sync_signs` w `tick_move`: czerwony test marszu;
   - bez `set_sign_lod` w `set_zoom_lod`: czerwony test LOD.
   Znikanie z jednostką i ukrycie (poza ramką, poza `visibleIds`) obejmuje test listy.
4. Kamera nie przebudowuje list: PRAWDA (`window_signs_follow_the_camera_lod_without_rebuilding`: liczniki eksportów i budów list, te same `Arc`). W diffie nie ma usuniętych ani osłabionych testów. Bramki: tabela niżej; jedyna czerwień wynika z daty i nie pochodzi z tematu.

Strażnik RENDER3-SCOPE (nowe w rundzie 2). Wyjątek `wired` jest wąski i odpowiada faktowi (web `main.ts:44291`). Nie ma obejścia kopią wzoru ani zmianą nazwy. Własne mutacje na prawdziwych plikach:

| Mutacja | Wynik strażnika |
| --- | --- |
| wywołanie `city_batches_lod` w `runtime.rs` | FAIL |
| `runtime.rs` nie woła `set_sign_lod` | FAIL |
| import `small_part_cutoff as cut` w `sign_list.rs` | FAIL |
| odcięcie usunięte z `set_sign_lod` | FAIL |
| odcięcie zastąpione `None`, wzorzec zostawiony w `/* */` | OK (uwaga 2) |
| self-test bez reguły `then`, liczby referencji albo wywołującego (3 próby) | czerwony (41/42) |

TESTY (`8f769af700`, Rust 1.100.1, pod blokadą cargo, adapter programowy; `.target` usunięty):

| Bramka | Wynik |
| --- | --- |
| `cargo test --locked --features gpu3d --lib` | 460 passed, 0 failed, 14 ignored, bez SKIPPED |
| `cargo clippy --locked --all-targets -- -D warnings`, z `gpu3d` i bez | oba kod 0 |
| `cargo fmt --check`, `git diff --check 6ed99fdee8 HEAD` | kod 0 |
| `check-new-code-en.mjs` z bazą `c2de6edf82` i `6ed99fdee8` | 0 trafień |
| `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate` | kod 0 |
| `verify-repin-render3-scope.mjs` i `--self-test` | OK; 42/42 zabitych, negatywy 7/7 |
| `tools/testdata-gen.test.mjs` | 11 pass, 0 fail |
| `node --test` frontend-v2 (105 plików, jawna lista) | 1022: 1014 pass, 1 fail, 7 skipped |
| `node tools/bramki-przed-push.mjs --base 6ed99fdee8` (bez `--pelne`) | **kod 1**: czerwony tylko `frontend-v2-testy-node` (1 fail z 1011) |
| ten sam zestaw plików z `TZ=Etc/GMT+11` (tam jeszcze 31.12) | 1011: 1004 pass, 0 fail, 7 skipped |

- Jedyny fail: `src/i18n/perf-report-pl-en.test.mjs:68` („PL: header, pl-PL date and build stamp”) wymaga dwucyfrowego dnia. Plik taki sam jak w `6ed99fdee8`.
- NIE URUCHOMIONO: `web_compare` (renderer bez zmian), bramki długie `--pelne` i tylko CI, `bridge-contract-cjs`. `bridge_contract` silnika nie dotyczy (`lib.rs` bez zmian od tematu).
- Próbne scalenie z aktualnym zdalnym wip `72eb26c7e8` (`git merge-tree`): bez konfliktów. Od `6ed99fdee8` wip zmienia w `src-tauri` tylko `i18n-parity.test.mjs`. Scalonego drzewa nie kompilowałem.

Porównanie z raportem Operatora (`14-operator-r2.md`): liczby testów Rust, frontu i self-testu oraz kod 1 bramek zgadzają się z moimi przebiegami.

UWAGI (nie dla Obrony; dla orkiestratora i rejestru):
1. Dopisać do allowlisty w dispatchu dwa pliki `src-tauri/frontend-v2/tools/` (żądał tego FC rundy 1, ustalenie 1). To czynność orkiestratora przed integracją.
2. Reguły obecności w `wired` (`then`, `caller.contains`) uznają też tekst w komentarzu blokowym lub końcowym, więc nagłówkowe „over-strict: never a bypass” ich nie dotyczy. Wymaga celowego wklejenia wzorca w komentarz. Usunięcie odcięcia wykrywa i tak test okna (LOD). Drobne utwardzenie na przyszłość, bez wpływu na GOAL.
3. `dyspozycje/rust-port/p5/P5-REPIN-WEB-RENDER-3.md` nadal opisuje L3 jako w całości odroczone (plik poza allowlistą).
4. Test daty z punktu TESTY będzie czerwony, także w CI, w dniach 1-9 każdego miesiąca. Potrzebne osobne zadanie, zanim push przejdzie na zielono.
5. Uwagi z rundy 1 bez zmian: w marszu eksport znaków obejmuje wszystkie widoczne żetony (funkcja per żeton w rendererze, D1); cache jest w `gpu3d/sign_list.rs`, nie w `gpu/list_cache.rs`; jaśniejsza głęboka woda w oknie (D1).

BLOKADY: brak. Natywne okno i Windows: NIE_ZMIERZONO.
RUNDY: 2/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna).
DEPLOY/PUSH: NIE WYKONANO
