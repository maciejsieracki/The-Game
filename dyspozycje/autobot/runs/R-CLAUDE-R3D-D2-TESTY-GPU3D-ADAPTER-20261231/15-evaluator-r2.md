# Raport Evaluatora, runda 2/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231 (D2-42)
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd. Runda 2 wykonuje dopisek właściciela (siege_tests.rs wraca do bazy, strażnik ma nazwany wyjątek dla jednego miejsca).
ZMIANY/COMMIT: oceniany commit 9377e42cf5a99a4a549217d70a15d0dfbf4cda87 (claude-wip/d2-testy-adapter), baza 5173292df87aea28f6a1c71d8fb8baa749488ed2.
- Diff względem bazy: 12 plików w src-tauri/src/gpu3d (nowy test_gpu.rs, mod.rs +2 linie, 10 plików testów), tabela.md, 14-operator-r2.md. Wszystkie w allowlist. Poza allowlistą: nic.
- siege_tests.rs: zero różnic względem bazy (zgodnie z dopiskiem). gra/, rust-port/, .github/, frontend-v2 nietknięte.
- Commit 9377e42 względem 3cd5b7d57d zmienia wyłącznie 14-operator-r2.md (raport).
TESTY:
- Świeży worktree na 9377e42cf5 (utworzony i usunięty po ocenie).
- `cargo test --features gpu3d --lib gpu3d::test_gpu` (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900): 5 passed, 0 failed, EXIT 0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-eval-r2/test_gpu.log
- Mutacja Evaluatora: present.rs:826 cofnięte do `eprintln!("SKIPPED [...]")`: `skips_go_through_the_one_helper` FAILED (wskazuje present.rs:826) i `every_adapter_request_is_a_skip_site_or_fails_loudly` FAILED, EXIT 101. Plik przywrócony z kopii, git status czysty. Log: /tmp/claude-0/s/463370339795/scratchpad/log-eval-r2/mut.log
- `cargo fmt --check` (crate src-tauri, 1.100.1): exit 0.
- `git diff --check` bazy..9377e42cf5: exit 0.
- Logi Operatora sprawdzone wyrywkowo (zgodne z tabelą): after-forced-require-r2 = 275 passed / 44 failed / 14 ignored; after-forced-noreq-r2 = 319 passed / 0 failed / 14 ignored; r2-mutant-exception = 2 FAILED przy zmianie tekstu wyjątku.
- Nie powtórzyłem pełnego `gpu3d` z wymuszonym brakiem adaptera (ok. 3 min) ani clippy; opieram się na logach Operatora w runs/…/log-R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/.
- Liczenie cichych pominięć przed (dispatch pkt "NAJPIERW"): 39 (scene 15, runtime 6, present 4, build_ghost 4, battle_camera 3, plate_pick 1, map_ui 1, siege 5) = zgodne z tabela.md.
- Nowe linie kodu: bez znaków spoza ASCII, komentarze i nazwy testów po angielsku (zgodnie z regułą KOD-EN).
BLOKADY: 5 testów siege (BRAK, czeka na D6) nadal pomija się cicho przy REQUIRE_GPU=1 — zgodnie z dopiskiem właściciela, nie jest to błąd tej rundy.
RUNDY: 2/10 (ostatni werdykt: runda 1 Evaluator i Obrona; ta runda wykonuje dopisek RUNDA 2/10, bez decyzji właściciela).

Kryteria końca (zmierzone):
1. tabela.md: test -> sposób pomijania przed i po — OBECNE, zgodne z diffem.
2. Jeden pomocnik no_adapter (test_gpu.rs); uruchomienie z brakiem adaptera z REQUIRE_GPU=1 (panika GPU adapter required) i bez (SKIPPED) — logi Operatora, zgodne z tabela.md.
3. Strażnik: nowy test nie pomija się po cichu i czerwienieje po cofnięciu — potwierdzone mutacją Evaluatora (present.rs:826) i mutacją wyjątku Operatora.
4. Asercje nie usunięte ani nie osłabione — w diffie usuwane są wyłącznie gałęzie skip/eprintln oraz warunki REQUIRE_GPU zastąpione wywołaniem pomocnika (e2e_tests, recovery, resize_leak_tests, mapa UI). Bramki (fmt, diff-check) zielone.

NASTĘPNY KROK: Obrona r2 (poprawka ustalenia 1 w raporcie Operatora), następnie Final Control. Integracja poza zakresem Evaluatora.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia:
1. Brak wymaganego wpisu „próbne scalenia”. Dispatch (00-dispatch.md, ~linia 28) wymaga: „zmieniaj tylko miejsca pomijania i wypisz próbne scalenia”, a D2-15 pracuje w runtime.rs, a D2-70, D2-78, D2-81, D2-93 czekają na integrację. Ani 14-operator-r2.md, ani tabela.md nie zawierają wyniku próbnego scalenia z tymi gałęziami (grep po runs/ nie daje trafienia). Oczekiwana poprawka: Operator dopisuje do 14-operator-r2.md sekcję „Próbne scalenia” z wynikiem (kod wyjścia, lista konfliktów w runtime.rs lub brak) dla gałęzi D2-15, D2-70, D2-78, D2-81, D2-93, bez zmian kodu i bez commita poza raportem.

Uwagi (bez wpływu na werdykt, do rozważenia):
- Strażnik every_adapter_request_is_a_skip_site_or_fails_loudly porównuje liczby (requests == helper_calls), a nie pary miejsc; wyjątek fails_loudly to dopasowanie tekstu `(&options))`. Dodanie jednego niezabezpieczonego żądania przy jednym zbędnym wywołaniu no_adapter( w innym miejscu przeszłoby niezauważone. Możliwe zawężenie do porównania per plik.
- Strażnik czyta tylko pliki .rs bezpośrednio w src/gpu3d (testdata nie ma .rs) i rozpoznaje tylko literalne `new_headless()` i `request_adapter(`. Inne konstruktory GpuContext (np. warianty z argumentami) nie są objęte.
- Commit wskazany w ZMIANY w 14-operator-r2.md to 3cd5b7d57d; oceniany jest 9377e42cf5, różniący się wyłącznie raportem. Nie wpływa na wynik.
