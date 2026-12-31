> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230
GOAL: Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.
ZMIANY/COMMIT: Stan oceniany: a2d915f418424aa8c7f5a49c94fc669fcedcbdb9 (gałąź claude-wip/d5-gpu3d-lokalnie). Baza: 16de03b37dcaca03f83ebff04b1b4b1968194cd5, merge-base potwierdzony. Zakres (git diff --stat baza..a2d915f, 6 plików, +835/-2): tools/gpu3d-filtr.mjs (nowy, 400 linii), tools/gpu3d-filtr.test.mjs (nowy, 231 linii), tools/bramki-przed-push.map.json (wpisy gpu3d-lokalnie, gpu3d-filtr-testy, reguły wzorców, zmiana opisu tauri-gpu3d.yml, src-tauri -> bramka gpu3d-lokalnie). Zakres mieści się w allowlist (tools/ i map). Bez zmian w gra/, src-tauri, workflow.
TESTY: patrz tabela K1 poniżej; zbiorczo: node --test tools/*.test.mjs tools/i18n/*.test.mjs 507/507 pass; gpu3d-filtr.test.mjs 23/23; actionlint rc 0; git diff --check rc 0; KOD-EN (check-new-code-en.mjs --mode error --base 16de03b) 0 trafień, rc 0; cargo gpu3d: całość 381 passed / 0 failed / 11 ignored; filtry resize_leak_tests 3 passed, siege_tests 45 passed, e2e 1 passed (ZIELONA); mutacja e2e czerwona (CZERWONA, kod 1).
BLOKADY: brak blokad technicznych. Ograniczenie środowiska: w trakcie pierwszej budowy wolne miejsce na / spadło do 4.0 GB (poniżej progu 8 GB z dispatchu). Pomiary czasu przy obciążeniu hosta (load ok. 6-7 na 4 rdzeniach), więc nie są porównywalne z izolowanym przebiegiem.
RUNDY: 1/5
NASTĘPNY KROK: Integracja wg decyzji orkiestratora. Zarzut 2 (zakres reguły zależności) do decyzji właściciela, z rekomendacją przyjęcia z obecną notą w mapie. Bez poprawek wymaganych przed integracją.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów (stan a2d915f)

Brak odpowiedzi na zarzuty w zadaniu, więc każdy zarzut liczony jako PRZYJMUJĘ. Każdą tezę sprawdzono na kodzie.

1. NAPRAW (mechanizm nieprawdziwy; sugerowana poprawka już wdrożona). Nie istnieje funkcja srodowiskoCargo. runGate (tools/bramki-przed-push.mjs:468-474) ustawia CARGO_TARGET_DIR = ctx.cargoTarget(); gpu3d-filtr.mjs czyta process.env.CARGO_TARGET_DIR w chooseCargoTarget, więc wartość z bramki jest honorowana. Priorytet opcja > env > mkdtemp przetestowany (tools/gpu3d-filtr.test.mjs:134-135) i sprawdzony ręcznie. Prawdziwa część: bez --cel-cargo domyślny katalog to tymczasowy katalog w os.tmpdir() (cold build za każdym razem, usuwany po przebiegu), nie .target w worktree; mapa nie przekazuje --cel-cargo. Zachowanie udokumentowane. Zmierzono cold build 14 min 28 s. Werdykt: bez zmiany kodu; uwaga do opisu zachowania domyślnego.

2. DO DECYZJI CZŁOWIEKA (teza prawdziwa). 26 z 29 modułów daje cały zestaw; filtr tylko dla e2e_tests, resize_leak_tests, siege_tests; closure('scene') = 29. Pełny zestaw: real 11 min 55 s, user 11 min 31 s. Reguła konserwatywna i jawnie opisana (nagłówek skryptu pkt 5, nota mapy). Wybór kosztu lub zawężenia należy do właściciela/Obrony. Rekomendacja: przyjąć z obecną notą.

3. NAPRAW (już wykonane). Zwrot 'as on the CI runner' nie występuje; komentarz (gpu3d-filtr.mjs:230-232) mówi, że tauri-gpu3d.yml nie ustawia WGPU_BACKEND; potwierdzono brak WGPU_BACKEND w .github/workflows/tauri-gpu3d.yml.

4. NAPRAW (już wykonane). spawnSync z timeout: CARGO_TIMEOUT_MS = 30 min; CI: timeout-minutes 30 (tauri-gpu3d.yml:122). Przekroczenie daje NIE SPRAWDZONO (ETIMEDOUT), nie czerwoną.

5. ODDAL. Wymienione identyfikatory (wybierzTesty, wczytajTeksty, klasyfikujWynik, powodPliku) nie występują w tools/. KOD-EN error: 0 trafień, rc 0. Pozostałe 2 ostrzeżenia nieblokujące to literały kontraktu: etykieta 'NIE SPRAWDZONO' (gpu3d-filtr.mjs:69) i klucz kodNieSprawdzono z mapy (gpu3d-filtr.test.mjs:226).

6. ODDAL. Wpis .target/ w .git/info/exclude wspólnego katalogu git (linia 7) nie jest częścią commitu ani allowlisty; wpływa tylko na ignorowanie .target/ we wszystkich worktrees.

7. ODDAL. Ryzyko resztkowe (zależność bez nazwy modułu w tekście) jest opisane w nagłówku skryptu jako znane ryzyko; CI uruchamia pełny zestaw. Bez zmiany kodu.

## K1: tabela kryteriów końca (dispatch, runda 1; brak dopisków rund)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| N1 czas kompilacji i całości | Bramka zimna: node tools/gpu3d-filtr.mjs --baza 16de03b... --cel-cargo <wt>/.target, filtr gpu3d::e2e_tests::: real 15 min 10 s, user 22 min 2 s; kompilacja 14 min 28 s. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/green-run.log | spełnione |
| N1 czas przebiegu całości | cargo test --locked --features gpu3d -- --test-threads=1 z env bramki: 381 passed, 0 failed, 11 ignored, real 11 min 55 s, user 11 min 31 s. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/whole-set-run2.log | spełnione |
| N1 czas kilku filtrów | resize_leak_tests:: 3 passed, 1 ignored, real 49,8 s; siege_tests:: 45 passed, 3 ignored, real 1 min 48,5 s; e2e_tests:: (przyrostowo) test 22,89 s, real 2 min 51 s z kompilacją 2 min 27 s, user 3 min 35 s | spełnione |
| N2 bramka w mapie tylko z --pelne | Wpis gpu3d-lokalnie: "szybka": false; polecenie node tools/gpu3d-filtr.mjs --baza {BAZA} | spełnione |
| N2 reguła wyboru jawna i przetestowana | node --test tools/gpu3d-filtr.test.mjs: 23/23. Pomiar własny: 26/29 -> cały zestaw; e2e/resize_leak/siege -> filtr własny; scene (wspólny) -> cały zestaw; closure('scene') = 29 | spełnione |
| N2 zmiana pliku wspólnego = cały zestaw | scene nie jest w zbiorze filtrowanych; SHARED_MODULES w kodzie i testach | spełnione |
| N3 REQUIRE_GPU=1 | cargoEnv: REQUIRE_GPU: '1' | spełnione |
| N3 brak adaptera / SKIPPED / 0 testów = kod 3 | classifyRun obsługuje SKIPPED, brak adaptera, 0 testów, brak linii 'test result', brak 'e2e: name=' przy e2e; testy classifyRun w 23/23. Scenariusz bez adaptera nie odtwarzany na żywo (lavapipe dostępny) | spełnione |
| N3 wzór z web-compare-lokalnie.mjs | Te same etykiety (ZIELONA/CZERWONA/NIE SPRAWDZONO), kod 3, wzorzec SKIPPED zgodny z web-compare-lokalnie.mjs:62 i 107 | spełnione |
| N4 prawdziwy przebieg zielony | Sonda bez zmiany zachowania (komentarz w e2e_tests.rs): 'gpu3d-filtr: ZIELONA: tests run: 1', e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan, kod 0 | spełnione |
| N4 mutacja czerwona na wybranym filtrze | e2e_tests.rs:222 assert!(error.is_none()) -> is_some(); test gpu3d::e2e_tests::new_game_move_end_turn_frames FAILED; 'gpu3d-filtr: CZERWONA: cargo test exited with code 101', kod 1. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/mutation-run.log | spełnione |
| N4 mutacja cofnięta kopią | e2e_tests.rs przywrócony z kopii; git diff a2d915f -- src-tauri/src/gpu3d/e2e_tests.rs puste; git status czysty | spełnione |
| N5 mapa (test K2) | Testy bramki w node --test tools/*.test.mjs (w tym bramki-przed-push.test.mjs) | spełnione |
| N5 strażniki, tools/*.test.mjs i tools/i18n/*.test.mjs | 507 tests, 507 pass, 0 fail | spełnione |
| N5 actionlint | actionlint .github/workflows/*.yml: rc 0 | spełnione |
| N5 KOD-EN z --base 16de03b | check-new-code-en.mjs --mode error --base 16de03b... --push: 0 trafień, 2 ostrzeżenia nieblokujące, rc 0 | spełnione |
| N5 git diff --check | git diff --check 16de03b... HEAD: rc 0 | spełnione |
| Procedura df przed budową (>= 8 GB) | Start 11 GB; w trakcie pierwszej budowy 4,0 GB (poniżej progu, zgłaszam); po sprzątaniu 14 GB | niespełnione częściowo |

Nie da się zmierzyć: nic z N1-N5 nie wymaga pominięcia; ograniczenie dotyczy tylko czasów pomiarowych przy obciążeniu hosta.

## Uwagi (bez wymogu poprawki przed integracją)
- Domyślny katalog celu cargo bramki (bez --cel-cargo) to cold build w os.tmpdir(), nie .target w worktree; dispatch wymaga prywatnego .target, co spełnia się tylko przy --cel-cargo.
- Wolne miejsce na dysku spadło do 4,0 GB w trakcie budowy; kolejne bramki cargo wymagają kontroli przed budową.
- 11 testów #[ignore] w pełnym zestawie nie jest uruchamianych ani przez CI, ani przez bramkę (zgodnie z tauri-gpu3d.yml).

## Ustalenia do naprawy
Brak ustaleń wymagających poprawki przed integracją.

## Sprzątanie
- Worktree weryfikacyjny /tmp/claude-0/s/978716030049/scratchpad/fc--GPU3D-LOKALNIE-20261230-r1 usunięty (git worktree remove + prune).
- Katalog .target usunięty.
- Nie wykonywano push, merge, PR, zmian w gra/, workflow ani natywnej aplikacji Tauri.
