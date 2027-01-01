STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez tej zmiennej pomija się jak dotąd.
ZMIANY/COMMIT: stan 07e4ed92c39d6ddbbd01a497efecd197552f4924 (gałąź claude-wip/d2-adapter-r6); merge-base z wip = 3406c5b98de983cde91e56c3348deadf94f8b7ef. Final Control nie zmienił kodu i nie commitował (zapisał tylko ten raport).
BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: integracja na aktualny rust-port-wip (obecnie 1ffb780d1a, 141 commitów po 3406c5b98d), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO.

## Orzeczenie o zarzutach

1. NAPRAW (zarzut zasadny; naprawa już wykonana i potwierdzona, dalszej pracy nie wymaga).
   - D6 53+54 (253fc75b49) i merge 885ee4dac4 są przodkami 3406c5b98d, więc wyjątek nie obowiązywał.
   - f058a2de74 to scalenie z 3406c5b98d (dwóch rodziców, bez rebase).
   - siege_tests.rs:526 woła `crate::gpu3d::test_gpu::no_adapter("siege battle picture", &err)`. Diff pliku wobec bazy to ta jedna linia.
   - UNMIGRATED_SITE, is_unmigrated_site i unmigrated_site_occurs_once nie istnieją w test_gpu.rs.
   - tabela.md ma 5 wierszy siege jako błąd i bazę 3406c5b98d. Liczby 319/52 i 371/0/52 potwierdzone własnym pomiarem.
   - "Aktualny wip": 3406c5b98d było bazą scalenia. Od tego czasu wip poszedł dalej. Próbne scalenie z 1ffb780d1a (`git merge-tree`) jest bez konfliktów, a dodane linie w src-tauri/src/gpu3d nie wnoszą nowych miejsc pomijania ani żądań adaptera. Scalenia z 1ffb780d1a nie kompilowałem.

## Kryteria końca (pomiar na 07e4ed92, świeży worktree, toolchain 1.100.1, usunięty po pracy)

Brak adaptera wymuszony przez `WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`. Testy: `cargo test --locked --features gpu3d --lib ...` pod flockiem z limitem 900 s.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela.md (test, pomijanie przed i po) | Plik jest w katalogu runu; 52 nazwy niezdanych testów z mojego logu REQUIRE_GPU=1 występują w tabeli (0 braków); 42 z grupy A + 10 z grupy B | spełnione |
| K2: jeden wspólny pomocnik | `git grep "SKIPPED\|REQUIRE_GPU"` w src-tauri/src/gpu3d poza test_gpu.rs: tylko komentarze i jeden komunikat paniki w e2e_tests.rs:420; skip pisze wyłącznie `test_gpu::no_adapter` | spełnione |
| K2: brak adaptera z REQUIRE_GPU=1 = błąd | `gpu3d::`: 319 zdanych, 52 niezdane, 14 ignorowanych; 52 paniki `GPU adapter required [...]` (w tym 5 `siege battle picture`), 0 linii `SKIPPED [` | spełnione |
| K2: brak adaptera bez REQUIRE_GPU = pominięcie | `gpu3d::`: 371 zdanych, 0 niezdanych, 14 ignorowanych; 52 linie `SKIPPED [...]` (w tym 5 siege) | spełnione |
| K3: strażnik nowych cichych pominięć czerwienieje po cofnięciu | Mutant A (eprintln z SKIPPED w siege_tests.rs): `gpu3d::test_gpu` 4 zdane, 2 niezdane (`skips_go_through_the_one_helper`, `every_adapter_request...`, wskazują siege_tests.rs). Mutant B (nowy test w present.rs z cichym `let ... else { return }`): 5 zdanych, 1 niezdany, wskazuje present.rs:940. Pliki przywrócone z kopii | spełnione |
| K4: asercje nie usunięte ani osłabione | Jedyna usunięta asercja to `assert!(REQUIRE_GPU != "1")` w resize_leak_tests.rs, zastąpiona paniką w `no_adapter`; warunki w e2e_tests.rs i recovery.rs przeniesione tam samo; `#[test]` i `#[ignore]` nie usunięte | spełnione |
| K4: cargo test (normalnie) | bez siege_tests: 408 zdanych, 0 niezdanych, 10 ignorowanych; `gpu3d::siege_tests`: 55 zdanych, 0 niezdanych, 4 ignorowane | spełnione |
| K4: clippy z cechą i bez, fmt, diff --check | `clippy --locked [--features gpu3d] --all-targets -- -D warnings` rc 0 oba; `cargo fmt --check` rc 0; `git diff --check 3406c5b98d HEAD` rc 0 | spełnione |
| K4: frontend (tsc, check, i18n) | `npm run typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`: rc 0 | spełnione |
| K4: node --test i bramki-przed-push | node: 1015 testów, 1007 zdanych, 1 niezdany, 7 pominiętych; `bramki-przed-push --base 3406c5b98d`: czerwona tylko frontend-v2-testy-node. Przyczyna w uwadze 1 | spełnione z punktu widzenia tematu (czerwień bazy zależna od daty) |
| KOD-EN | `check-new-code-en.mjs --base 3406c5b98d --head HEAD`: 0 trafień, rc 0 | spełnione |
| GOAL | pomiary K2: 52/52 błąd z REQUIRE_GPU=1, 52/52 pominięcie bez zmiennej | spełnione |
| Dopisek r2: nazwany wyjątek dla siege | Zastąpiony przez dopisek r6 i zarzut 1 (D6 scalone); wyjątek usunięty | spełnione (nie dotyczy) |
| Dopisek r3: scalenie 3b3a0c000a bez rebase, LodLoop przez pomocnik, tabela, oba tryby, bramki | 3b3a0c000a jest przodkiem; runtime.rs:2714 woła `no_adapter("gpu3d lod window")`, test czerwienieje przy braku adaptera; tabela ma wiersz; oba tryby jak wyżej | spełnione |
| Dopisek r6: scalenie 2aed559019, siege_label_tests i inne przez pomocnik, strażnik zielony | 2aed559019 jest przodkiem; dwa miejsca w siege_label_tests.rs przełączone; strażnicy zieloni w przebiegach normalnym i wymuszonych | spełnione |
| Dopisek r6: siege_tests (D6), tabela, oba tryby, baza | zarzut 1 wyżej; tabela.md podaje pomiar i bazę | spełnione |
| Allowlista | `git diff --name-only 3406c5b98d HEAD`: tylko src-tauri/src/gpu3d/** i katalog runu; brak zmian w gra/, rust-port/, .github/, frontend-v2, testdata | spełnione |

bridge_contract: nie dotyczy (lib.rs bez zmian). Natywnej aplikacji Tauri nie uruchamiałem.

## Uwagi (nie wymagają poprawki w tym temacie)

1. `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` na bazie 3406c5b98d wymaga `\d{2}` dla dnia, a `pl-PL` daje `1.01.2027`, więc test pada w dniach 1-9 miesiąca. Temat pliku nie dotyka. Na aktualnym wip jest już poprawione (0c0a988037, `\d{1,2}`); wersja z wip uruchomiona w moim worktree: 4 zdane, 0 niezdanych. Po integracji ten test nie będzie czerwony.
2. Sekcje historyczne tabela.md (rundy 2-6) nadal opisują wyjątek `UNMIGRATED_SITE`; plik sam oznacza je jako historyczne.
3. Po integracji na nowszy wip warto uruchomić strażników `gpu3d::test_gpu` na scalonym drzewie.

TESTY: wyniki w tabeli wyżej. CARGO_TARGET_DIR usunięty po bramkach.
