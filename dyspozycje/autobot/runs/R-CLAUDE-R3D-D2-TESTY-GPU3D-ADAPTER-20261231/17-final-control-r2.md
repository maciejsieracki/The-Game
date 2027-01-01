# Final Control, runda 2/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231 (D2-42)
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd. Runda 2 wykonuje dopisek właściciela: siege_tests.rs wraca do bazy, strażnik dostaje nazwany wyjątek dla jednego miejsca.
ZMIANY/COMMIT: badany stan 06c5691cf982a8f67fcc2667b4b2ef528d4fa5dd (gałąź claude-wip/d2-testy-adapter). Baza 5173292df87aea28f6a1c71d8fb8baa749488ed2 (= merge-base). Zakres zmian względem bazy mieści się w allowliście: 17 plików w `src-tauri/src/gpu3d/**` oraz `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/**`. Brak plików poza allowlistą (rust-port/, .github/, gra/, src-tauri/frontend-v2 nietknięte). `siege_tests.rs`: zero różnic względem bazy. Commity od bazy: 97b6ad3e7f, 9e3625d4ae, 512f6402fa (dispatch), 3cd5b7d57d (kod rundy 2), 9377e42cf5 i 06c5691cf9 (tylko dokumentacja). Od 3cd5b7d do HEAD zmieniły się wyłącznie `14-operator-r2.md` i `16-obrona-r2.md`.
TESTY (pomiar FC, wszystko na 06c5691cf9; worktree tymczasowy, usunięty; `.target` usunięty):
- `git diff --check` bazy..HEAD: kod 0.
- `cargo fmt --check` (1.100.1): kod 0.
- `cargo clippy --features gpu3d --all-targets -- -D warnings`: kod 0. `cargo clippy --all-targets -- -D warnings`: kod 0.
- `cargo test --features gpu3d --lib gpu3d::test_gpu`: 5 zdanych, 0 niezdanych.
- Wymuszony brak adaptera (`WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`), `REQUIRE_GPU=1`, `cargo test --features gpu3d --lib gpu3d`: 275 zdanych, 44 niezdanych, 14 ignorowanych (333). 44 niezdane = 44 z komunikatem `GPU adapter required`; lista: log `log-R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/fc-r2-full-require.log`. Zgodne z Operatorem.
- Ten sam tryb bez `REQUIRE_GPU`: 319 zdanych, 0 niezdanych, 14 ignorowanych. Log: `.../fc-r2-full-noreq.log`.
- Wymuszony brak adaptera, pojedynczy test `scene::tests::session_renders_offscreen_when_a_gpu_exists`: z REQUIRE_GPU=1 panika `GPU adapter required [gpu3d scene render]` (FAILED); bez zmiennej `SKIPPED [gpu3d scene render]` i ok.
- Test siege `bars_face_the_camera_through_a_whole_storm`: z REQUIRE_GPU=1 ok (cicha pominięcie, zgodnie z dopiskiem); bez zmiennej ok.
- Mutacja strażnika (FC): w `src-tauri/src/gpu3d/present.rs` jedno wywołanie `no_adapter(` zamienione na `eprintln!("SKIPPED [x]: …")`. Wynik: `skips_go_through_the_one_helper` FAILED, `every_adapter_request_is_a_skip_site_or_fails_loudly` FAILED. Plik przywrócony z kopii; `git status` czysty.
- `node tools/i18n/check-new-code-en.mjs --base 5173292df… --head HEAD`: kod 0, 0 trafień, 191 linii dodanych w zakresie.
- Polskie znaki w dodanych liniach `src-tauri/src/gpu3d`: 0.
- Próbne scalenia (FC, `git merge-tree --write-tree`, tylko odczyt): claude-wip/d2-utrata-okna (D2-15), origin/rust-port-wip/claude-d2-podpowiedzi-fc (D2-70), …-blokada-okien-fc (D2-78), …-bitwa-dzwieki-fc (D2-81), …-lod-bryly-fc (D2-93): kod 0 we wszystkich pięciu.
- Nie powtórzono w FC: pełny `node tools/bramki-przed-push.mjs` (dłuższy niż budżet rundy; wynik Operatora kod 0 z częściowym zakresem, log w katalogu logów), bridge_contract i generate.py (lib.rs i rust-port/engine/tests nietknięte), testdata-gen (brak nowych plików testdata), frontend-v2 (brak zmian we froncie). Aplikacja natywna Tauri: nie uruchamiana (zakaz).

ODPOWIEDZI NA ZARZUTY (rozstrzygnięcie FC):
1. Zarzut: brak wymaganego wpisu „próbne scalenia” w 14-operator-r2.md (dispatch, ok. linia 28).
   Rozstrzygnięcie: NAPRAW. Sekcja „## Próbne scalenia” istnieje w `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/14-operator-r2.md` (linia 37), z tabelą: gałąź, kod wyjścia, konflikty, konflikty w src-tauri/src/gpu3d. Wynik FC odtworzony: kod 0 dla D2-15, D2-70, D2-78, D2-81, D2-93. Nie zmieniono kodu.
   Uwaga (nie blokuje): przypisanie ID → gałąź dla D2-15, D2-70, D2-81 i D2-93 nie jest zapisane w repo, tylko wnioskowane z nazw gałęzi i listy zadań. Operator to ujawnił. Orkiestrator powinien to potwierdzić przed integracją.

KRYTERIA KOŃCA (K1), pomiar na 06c5691cf9:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Dispatch K1.1: tabela test → sposób pomijania przed i po | `tabela.md` istnieje w katalogu runs; zawiera grupy A, A2, B, C z plik:linia PRZED/PO. Wiersze zgodne z wynikami pomiaru forced (34 testy błąd, 5 siege BRAK). | spełnione |
| Dispatch K1.2: jeden wspólny pomocnik; pokaz z brakiem adaptera z REQUIRE_GPU=1 (błąd) i bez (pominięcie) | `test_gpu::no_adapter` jest jedynym miejscem `SKIPPED [` i odczytu `REQUIRE_GPU` poza `test_gpu.rs` (wyjątek: linia siege zgodnie z dopiskiem). Pokaz pojedynczego testu i pełnego zestawu: patrz TESTY. | spełnione |
| Dispatch K1.3: test pilnuje, że nowy test nie pominie się po cichu; czerwienieje po cofnięciu | Mutacja FC (`eprintln!` zamiast helpera w present.rs): `skips_go_through_the_one_helper` FAILED. Rejestr i liczenie żądań: `every_adapter_request_is_a_skip_site_or_fails_loudly` FAILED. | spełnione |
| Dispatch K1.4: istniejące asercje nie usunięte ani nie osłabione; bramki zielone | `git diff` bazy..HEAD: jedyne usunięte `assert!` to warunek REQUIRE_GPU w ciele helperów (zastąpiony `no_adapter`), nie asercja testu. Bramki: fmt, clippy z cechą i bez, test gpu3d w obu trybach, i18n, diff --check: wszystkie kod 0 / zielone. | spełnione |
| Dispatch NAJPIERW: policzyć i wypisać miejsca pomijania | `tabela.md`: 39 cichych przed, grupa A2 (ignore), grupa B (już błąd), grupa C (poza zakresem). Zgodne z logami przed/po. | spełnione |
| Dispatch BODY: wypisać próbne scalenia (D2-15, D2-70, D2-78, D2-81, D2-93) | Sekcja w 14-operator-r2.md; wynik FC odtworzony (5 × kod 0). | spełnione |
| Dopisek rundy 2: siege_tests.rs cofnięte do bazy | `git diff --stat 5173292df… HEAD -- src-tauri/src/gpu3d/siege_tests.rs`: pusty wynik. | spełnione |
| Dopisek rundy 2: nazwany wyjątek w strażniku, ma czerwieć przy zniknięciu lub podwojeniu miejsca | `UNMIGRATED_SITE` w `test_gpu.rs`; test `unmigrated_site_occurs_once` PASS. Zgodnie z dopiskiem, mutacja zmiany tekstu w siege daje czerwień (Operator, log r2-mutant-exception.log). | spełnione |
| Dopisek rundy 2: tabela 5 testów siege jako BRAK (czeka na D6) | `tabela.md` grupa A, pięć wierszy siege z „BRAK”. Pomiar: 5 testów siege przechodzi cicho z REQUIRE_GPU=1 (zgodnie z dopiskiem). | spełnione |
| Kryterium niemierzalne w tej rundzie | Pełny `node tools/bramki-przed-push.mjs` (wynik Operatora kod 0, zakres częściowy; log `bramki-przed-push.log`, dane Operatora). Nie powtarzano ze względu na czas. | nie zmierzone w FC (dowód: log Operatora) |

BLOKADY:
- Pięć testów siege pomija się cicho przy REQUIRE_GPU=1 do scalenia D2 z D6 (plik zajęty). Zgodne z dopiskiem właściciela, nie jest błędem tej rundy.
- Pełne bramki CI (lavapipe, MSRV, Windows) nie były uruchamiane lokalnie.

UWAGI (nie wymagają poprawki przed integracją; nie są zarzutami):
- Strażnik `every_adapter_request_is_a_skip_site_or_fails_loudly` porównuje liczbę żądań z liczbą wywołań `no_adapter(`, a nie miejsca. Wystarczające dla celu, ale słabsze niż porównanie par. Operator to zostawił.
- `fails_loudly` pomija każdą linię kończącą się na `(&options))`. Wąska furtka dla przyszłych testów; warto zawęzić w kolejnej pracy nad strażnikiem.
- Pole ZMIANY/COMMIT w 14-operator-r2.md wskazuje 3cd5b7d57d, a ocenione jest 06c5691cf9. Różnica to tylko dokumentacja.
- Przypisanie ID → gałąź dla D2-15, D2-70, D2-81, D2-93 jest wnioskowane (patrz zarzut 1).

RUNDY: 2/10 (runda 2 wykonuje dopisek właściciela; bez decyzji właściciela)

NASTĘPNY KROK: integracja orkiestratora (poza zakresem FC). Przed integracją: potwierdzić przypisanie ID → gałąź dla próbnych scaleń. Pełny `node tools/bramki-przed-push.mjs` zalecany przed push, jeśli orkiestrator wymaga.

DEPLOY/PUSH: NIE WYKONANO
