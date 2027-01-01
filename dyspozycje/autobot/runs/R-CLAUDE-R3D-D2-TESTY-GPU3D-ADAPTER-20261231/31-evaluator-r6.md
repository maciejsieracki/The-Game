STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d, który nie dostał adaptera, kończy się błędem; bez tej zmiennej pomija się jak dziś.
ZMIANY/COMMIT: oceniany `fb5169e09c354ae46feeea0279ef8ef6005d6835` (claude-wip/d2-adapter-r6), baza zakresu `2aed559019d387c7da471b33bf96645451952c7e`. Evaluator nie poprawiał kodu i nie commitował.

## Zakres
- Diff względem bazy: 13 plików w `src-tauri/src/gpu3d/` (w tym nowy `test_gpu.rs`) oraz katalog runs tematu. Mieści się w allowliście.
- `siege_tests.rs` i `testdata/` są identyczne z bazą.
- Przeczytany cały diff kodu: wyłącznie miejsca pomijania i rejestracja `mod test_gpu`. Asercje `panic!` innych błędów GPU zostały. `assert!` z `resize_leak_tests.rs` i warunek `REQUIRE_GPU` z `e2e_tests.rs` i `recovery.rs` przeszły do wspólnego pomocnika, bez osłabienia.

## TESTY (własny świeży worktree, toolchain 1.100.1, cargo pod wspólną blokadą)
| Przebieg `cargo test --features gpu3d --lib` | Wynik |
|---|---|
| `gpu3d::`, brak adaptera, `REQUIRE_GPU=1` | 314 zdanych, 47 niezdanych, 14 ignorowanych; 47 razy `GPU adapter required [`, 0 linii `SKIPPED` |
| `gpu3d::`, brak adaptera, bez `REQUIRE_GPU` | 361 / 0 / 14; 47 linii `SKIPPED` |
| całość bez `siege_tests`, normalnie | 400 / 0 / 10 (308 z gpu3d i 92 spoza) |
| `gpu3d::siege_tests`, normalnie | 53 / 0 / 4 |

- Brak adaptera wymuszony: `WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`.
- Wszystkie 47 nazw niezdanych testów występuje w `tabela.md`.
- clippy `-D warnings` z cechą i bez: rc 0. `cargo fmt --check`: rc 0. `git diff --check`: rc 0. `check-new-code-en`: 0 trafień.
- `tools/bramki-przed-push.mjs --base 2aed559019`: kod 0, szybkie bramki zielone (po chwilowym symlinku `node_modules`). Długie i tylko-CI nie uruchomione.
- Mutacja (kryterium 3): nowy test w `present.rs` z cichym `return` przy braku adaptera daje czerwień `every_adapter_request_is_a_skip_site_or_fails_loudly`. Plik przywrócony z kopii.
- Próbne scalenie z `3c146c6902` (ówczesny origin wip) bez konfliktów, `gpu3d::test_gpu` 7/7 na scalonym drzewie; scalenie przerwane. Origin przesunął się potem na `844e34b2b8`, tego stanu nie sprawdzałem.
- Liczby z `30-operator-r6.md` i z sekcji „Runda 6” w `tabela.md` zgadzają się z moimi.

## Kryteria końca
1. Tabela przed/po: spełnione, z 5 pozycjami BRAK.
2. Jeden pomocnik i pokazane oba tryby: spełnione poza miejscem w `siege_tests.rs`.
3. Strażnik czerwienieje: spełnione.
4. Asercje nieosłabione, bramki uruchomione zielone: spełnione.

## Ustalenie
1. `src-tauri/src/gpu3d/siege_tests.rs:522` (na bieżącym wip linia 526): testy korzystające z `Screen::new` nadal pomijają się po cichu przy `REQUIRE_GPU=1`, więc GOAL nie jest spełniony.
   - Dopisek rundy 6 zostawia wyjątek tylko wtedy, gdy D6 53+54 nie jest jeszcze na wip. Zmiana jest na wip: `253fc75b49` wszedł merge'em `885ee4dac4` (2026-12-31 22:17:25 UTC), przed commitem dopisku `db400775b6` (22:17:37 UTC) i przed raportem Operatora.
   - Operator sprawdził tylko przypiętą bazę `2aed559019`; w uwadze 1 sam podaje, że na origin wip D6 jest już scalone.
   - Poprawka: `git merge --no-ff` aktualnego `origin/rust-port-wip/civ3-claude-20261220` (bez rebase); w `siege_tests.rs` zamienić `eprintln!` na `crate::gpu3d::test_gpu::no_adapter("siege battle picture", &err)`; usunąć z `test_gpu.rs` `UNMIGRATED_SITE`, `is_unmigrated_site` i `unmigrated_site_occurs_once`; poprawić `tabela.md` (5 wierszy BRAK i liczby); zmierzyć oba tryby ponownie i podać nową bazę zakresu.
   - Edycja `siege_tests.rs` wynika z dopisku rundy 2 („do czasu scalenia D2 go nie edytuje”). Warunek już nie obowiązuje.

BLOKADY: brak.
RUNDY: 6/10
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
