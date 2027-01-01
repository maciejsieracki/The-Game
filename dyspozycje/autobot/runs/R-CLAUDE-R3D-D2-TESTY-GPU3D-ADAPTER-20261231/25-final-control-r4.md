STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd (jeden pomocnik, strażnik przeciw cichym pominięciom).
ZMIANY/COMMIT: Final Control, runda 4/10, przegląd stanu ab44fbcf3c7edb3186ce72f06c168ecbd4454568 (gałąź claude-wip/d2-adapter-r3). Zakres mierzony od bazy zakresu 3b3a0c000a186de54088765c8a5cb4cdcffbc874 (merge-base z 5173292df87aea28f6a1c71d8fb8baa749488ed2 potwierdzony). Diff tylko w allowliście: src-tauri/src/gpu3d/** (kod testów) oraz dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/**. Brak zmian w gra/, rust-port/, .github/, src-tauri/frontend-v2, siege_tests.rs, testdata/*.json, lib.rs. Nie zmieniano kodu, nie commitowano. Świeży worktree usunięty; katalog target tematu usunięty.
TESTY: (szczegóły w tabeli K1 poniżej)
- cargo fmt --check: rc 0.
- cargo clippy --lib --features gpu3d --all-targets -- -D warnings: rc 0. cargo clippy --lib --all-targets -- -D warnings: rc 0.
- cargo test --features gpu3d --lib gpu3d::test_gpu (normalnie, REQUIRE_GPU nieustawiona, wymuszony brak adaptera z i bez REQUIRE_GPU=1): 7/7 zielone we wszystkich trzech trybach.
- cargo test --features gpu3d --lib gpu3d:: z WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json i REQUIRE_GPU=1: 293 ok, 45 FAILED, 14 ignored (352 uruchomionych). Każdy z 45 błędów to panika `GPU adapter required [<what>]: GPU init failed` z test_gpu.rs:19; zero linii SKIPPED na stderr. Zestaw niezdanych: 34 grupy A + 10 grupy B + LOD (runtime.rs, window_loop_drops_solids_and_shore_from_level_2_like_the_web).
- To samo bez REQUIRE_GPU (wymuszony brak adaptera): 338 ok, 0 FAILED, 14 ignored; 45 linii `SKIPPED [...]: no GPU adapter (...)` na stderr. Ten sam test window_loop_drops... jest FAILED przy REQUIRE_GPU=1 i ok bez niego.
- cargo test --features gpu3d --lib gpu3d:: (normalnie): 338 ok, 0 FAILED, 14 ignored.
- git diff --check (src-tauri, zakres 3b3a0c..HEAD): rc 0.
- node tools/i18n/check-new-code-en.mjs --base 3b3a0c000a186de54088765c8a5cb4cdcffbc874 --head HEAD: 0 trafień, 285 dodanych linii sprawdzonych, rc 0. Grep polskich znaków diakrytycznych w dodanych liniach src-tauri: 0.
- node tools/bramki-przed-push.mjs --base 3b3a0c000a186de54088765c8a5cb4cdcffbc874: exit 0 (po podlinkowaniu src-tauri/frontend-v2/node_modules do scratchpad/fe/node_modules; link usunięty). Bez linku: exit 2, bo brak node_modules (środowisko). Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Nie uruchomiono długich bramek: frontend-v2-testy-node, bridge-contract-cjs, bridge-contract-engine (tylko CI). bridge_contract nie dotyczy, bo lib.rs nie zmieniono.
BLOKADY: brak blokad po stronie kodu. Bramki CI-only (frontend-v2-testy-node, bridge-contract-cjs, bridge-contract.yml) nie zostały zmierzone lokalnie; zrobi je CI.
RUNDY: 4/10 (bez zmian; limit nie osiągnięty)
NASTĘPNY KROK: Operator (runda 5) uzupełnia liczby w tabela.md (sekcja "Wynik rundy 3" oraz lista strażników) o pomiar na HEAD (patrz ustalenie 1). Po tym: Evaluator/Final Control ponownie tylko na sekcji wyników tabeli.
DEPLOY/PUSH: NIE WYKONANO

ZARZUTY: brak (nie zgłoszono żadnego zarzutu ani odpowiedzi; nic do orzekania per numer).

TABELA K1 (kryteria końca z dispatchu oraz dopisków rund 2 i 3, zmierzone na ab44fbcf3c7edb3186ce72f06c168ecbd4454568):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 (dispatch 1): tabela.md test → sposób pomijania przed i po | Plik istnieje: runs/.../tabela.md, 57 wierszy tabel, grupy A (39 testów cicho przed), B i BRAK. Przed: `git grep -c 'SKIPPED \['` na 5173292 = 36 miejsc w src-tauri/src/gpu3d. Po: `git grep -n 'SKIPPED \['` na ab44 = 1 miejsce (siege_tests.rs:521, nazwany wyjątek) plus helper. Liczby 39 nie odtwarzałem (pomiar rundy 3 na bazie); liczby w sekcji wyników wymagają korekty, patrz ustalenie 1. | Spełnione (struktura i metoda); liczby do korekty |
| K1.2 (dispatch 2): jeden wspólny pomocnik | `test_gpu::no_adapter` w test_gpu.rs; `git grep -c 'test_gpu::no_adapter('` na ab44 = 36 wywołań, zero własnych linii SKIPPED poza helperem i siege. | Spełnione |
| K1.3 (dispatch 2): pokazane uruchomienie z brakiem adaptera z REQUIRE_GPU=1 (błąd) i bez (pominięcie) | Wymuszony brak adaptera (WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json). Z REQUIRE_GPU=1: 45 FAILED z paniką `GPU adapter required [...]`, 0 linii SKIPPED. Bez: 0 FAILED, 45 linii SKIPPED. Pojedynczy test window_loop_drops_solids_and_shore_from_level_2_like_the_web: FAILED vs ok. | Spełnione |
| K1.4 (dispatch 3): strażnik, nowy test nie pominie się po cichu; czerwienieje po cofnięciu | Mutacja w worktree: w runtime.rs (LOD) przywrócono eprintln SKIPPED zamiast helpera. Wynik: skips_go_through_the_one_helper FAILED, cargo exit 101. Przywrócono z kopii (git diff --quiet: OK). Dodatkowo unmigrated_site_occurs_once, every_adapter_request_is_a_skip_site_or_fails_loudly, stray_request_next_to_a_call_is_caught_by_the_count zielone na HEAD. | Spełnione |
| K1.5 (dispatch 4): istniejące asercje nie usunięte ani nie osłabione | `git diff 3b3a0c..HEAD -- src-tauri \| grep '^-' \| grep assert`: jedna usunięta linia `assert!(` w resize_leak_tests.rs (warunek REQUIRE_GPU != 1). Jej semantykę przejmuje helper, który przy REQUIRE_GPU=1 panikuje (test_gpu.rs:19). Brak innych usuniętych asercji. | Spełnione |
| K1.6 (dispatch 4): bramki zielone | fmt rc 0; clippy z cechą i bez: rc 0; cargo test gpu3d normalnie: 338 ok, 0 FAILED; git diff --check rc 0; KOD-EN 0 trafień; bramki-przed-push exit 0 (z node_modules). | Spełnione (długie bramki CI-only poza zakresem lokalnym) |
| K1.7 (dopisek 2): siege_tests.rs wraca do bazy | `git diff 5173292..HEAD -- siege_tests.rs` i `git diff 3b3a0c..HEAD -- siege_tests.rs`: puste. Nazwany wyjątek UNMIGRATED_SITE + test unmigrated_site_occurs_once: zielony. | Spełnione |
| K1.8 (dopisek 2): tabela 5 testów siege jako BRAK | Wiersze grupy BRAK w tabela.md (5 testów siege). Liczba nie była mierzona osobno poza strażnikiem. | Spełnione (wg tabeli) |
| K1.9 (dopisek 3): scalenie wip 3b3a0c bez rebase | `git merge-base --is-ancestor 3b3a0c000a... HEAD`: tak; commit scalenia 404cceddf3. | Spełnione |
| K1.10 (dopisek 3): miejsce LOD (D2-93) poprawione | runtime.rs:2633 wywołuje `test_gpu::no_adapter("gpu3d lod window", &err)`; test window_loop_drops... przy REQUIRE_GPU=1 FAILED. | Spełnione |
| K1.11 (dopisek 3): przegląd innych nowych miejsc pomijania z wip | `git grep 'SKIPPED \['` na ab44: tylko helper, siege_tests.rs:521 (wyjątek). Grep REQUIRE_GPU: tylko komentarze i treść panik w resize_leak_tests.rs, recovery.rs, e2e_tests.rs (poza helperem). | Spełnione |
| K1.12 (dopisek 3): tabela.md zaktualizowana o wyniki rundy 3 | Sekcja "Wynik rundy 3" podaje 292/45/14 (351) i 337 zdanych bez REQUIRE_GPU; lista strażników podaje 5 testów. Pomiar na HEAD: 293/45/14 (352), 338 zdanych, 7 strażników test_gpu. | Niespełnione co do liczb (patrz ustalenie 1); metoda spełniona |
| K1.13 (dopisek 3): KOD-EN względem 3b3a0c | 0 trafień, rc 0. | Spełnione |
| K1.14 (allowlista, zakres) | Zmienione pliki od 3b3a0c: wyłącznie src-tauri/src/gpu3d/** oraz runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/**. gra/: 0 zmian względem bazy. | Spełnione |
| K1.15 (testdata-gen registry) | Brak nowych plików *.json ani gen-* w testdata. | Nie dotyczy |
| K1.16 (bridge_contract po zmianie lib.rs) | lib.rs nie zmieniony względem 3b3a0c. | Nie dotyczy |

Nie dało się zmierzyć lokalnie (wymienione osobno, z powodem):
- Długie bramki CI: frontend-v2-testy-node, bridge-contract-cjs, bridge-contract.yml. Powód: tylko CI (bramki-przed-push.mjs je oznacza jako długie lub CI-only).
- Liczba 39 cichych pominięć z rundy 3 (pomiar historyczny na bazie; nie odtworzono).

USTALENIA (findings):
1. tabela.md, sekcja "Wynik rundy 3" (ok. linii 101-103) oraz lista strażników test_gpu nie odpowiadają stanowi ab44fbcf3c. Pomiar na HEAD: wymuszony brak adaptera z REQUIRE_GPU=1 daje 293 zdane / 45 niezdane / 14 ignorowane (352), a tabela podaje 292/45/14 (351). Bez REQUIRE_GPU: 338 zdanych, tabela podaje 337. Strażników test_gpu jest 7 (dochodzą loud_sites_occur_once i stray_request_next_to_a_call_is_caught_by_the_count), tabela wymienia 5. Poprawka: zaktualizować liczby i listę w tabela.md do pomiaru na HEAD (lub jawnie opisać, który commit zmienił stan). Nie zmienia to werdyktu co do metody i zachowania testów.
2. Uwaga do bramek: bramki-przed-push.mjs bez linku do node_modules kończy się exit 2 (środowisko). Dispatch to przewiduje, ale Operator powinien odnotować, że exit 0 wymaga linku do scratchpad/fe/node_modules.

WERDYKT PER ZARZUT: nie dotyczy (brak zarzutów).
WERDYKT KOŃCOWY: PASS-WITH-NOTES. Kod i testy spełniają cel i kryteria końca. Wymagana jest korekta liczb w tabela.md (ustalenie 1) przed integracją, bo tabela jest dowodem na kryterium 1 i jej liczby są nieaktualne.
