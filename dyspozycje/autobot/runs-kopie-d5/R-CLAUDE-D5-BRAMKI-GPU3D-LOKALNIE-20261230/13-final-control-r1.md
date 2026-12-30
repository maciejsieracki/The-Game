# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230
GOAL: Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.
ZMIANY/COMMIT: Stan oceniany: a2d915f418424aa8c7f5a49c94fc669fcedcbdb9 (gałąź claude-wip/d5-gpu3d-lokalnie). Baza: 16de03b37dcaca03f83ebff04b1b4b1968194cd5, merge-base potwierdzony. Zakres (git diff --stat baza..a2d915f, 6 plików, +835/-2): tools/gpu3d-filtr.mjs (nowy, 400 linii), tools/gpu3d-filtr.test.mjs (nowy, 231 linii), tools/bramki-przed-push.map.json (+ wpisy gpu3d-lokalnie, gpu3d-filtr-testy, reguły wzorców, zmiana opisu tauri-gpu3d.yml, src-tauri -> bramka gpu3d-lokalnie). Zakres mieści się w allowlist (tools/ i map). Bez zmian w gra/, src-tauri, workflow. Poza zakresem: dyspozycje/autobot/runs/ (katalog raportów nie był czytany).
TESTY: patrz tabela K1 poniżej; zbiorczo: node --test tools/*.test.mjs tools/i18n/*.test.mjs 507/507 pass; gpu3d-filtr.test.mjs 23/23; actionlint rc 0; git diff --check rc 0; KOD-EN (check-new-code-en.mjs --mode error --base 16de03b) 0 trafień, rc 0; cargo gpu3d: całość 381 passed / 0 failed / 11 ignored, filtry resize_leak_tests 3 passed, siege_tests 45 passed, e2e 1 passed (zielona), mutacja e2e czerwona.
BLOKADY: brak blokad technicznych. Ograniczenie środowiska: w trakcie pierwszej budowy wolne miejsce na / spadło do 4.0 GB (poniżej progu 8 GB z dispatchu; start 11 GB, po zakończeniu bramki i sprzątaniu 14 GB). Pomiary czasu wykonane przy obciążeniu hosta (load average ok. 6-7 na 4 rdzeniach, równoległe tematy), więc nie są porównywalne z izolowanym przebiegiem.
RUNDY: 1/5
NASTĘPNY KROK: Integracja wg decyzji orkiestratora. Zarzut 2 (zakres reguły zależności) do decyzji właściciela, z rekomendacją przyjęcia z obecną notą w mapie. Bez poprawek wymaganych przed integracją.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja zarzutów (stan a2d915f)

Zarzuty i odpowiedzi: brak odpowiedzi na zarzuty w zadaniu, więc każdy zarzut liczony jako PRZYJMUJĘ (§3c pkt 2). Każdą tezę sprawdzono na kodzie.

1. NAPRAW (mechanizm z zarzutu jest nieprawdziwy; sugerowana poprawka już wdrożona)
   - Nie istnieje funkcja srodowiskoCargo; nadpisywanie CARGO_TARGET_DIR nie zachodzi.
   - runGate (tools/bramki-przed-push.mjs:468-474) ustawia CARGO_TARGET_DIR = ctx.cargoTarget(). gpu3d-filtr.mjs czyta process.env.CARGO_TARGET_DIR w chooseCargoTarget (tools/gpu3d-filtr.mjs ok. linii 354-358), więc wartość z bramki jest honorowana.
   - Priorytet opcja > env > mkdtemp (chooseCargoTarget) to dokładnie to, o co prosi zarzut, i jest przetestowany (tools/gpu3d-filtr.test.mjs:134-135). Ręczny test: option '/a' -> '/a'; env '/b' -> '/b'; brak obu -> mkdtemp, own true.
   - Pozostaje prawdziwa część: bez --cel-cargo domyślny katalog to tymczasowy katalog w os.tmpdir() (cold build za każdym razem, usuwany po przebiegu), a nie .target w worktree. Mapa nie przekazuje --cel-cargo (brak placeholdera ścieżki worktree). Zachowanie jest udokumentowane (naglowek skryptu, opis wpisu w mapie: bez niego katalog tymczasowy w /tmp). Zmierzono: cold build 14 min 28 s. Nie wymaga poprawki przed integracją; operator może użyć --cel-cargo <worktree>/.target.
   - Werdykt: NAPRAW nie jest potrzebne w kodzie; zarzut odrzucony co do mechanizmu, uwaga do opisu zachowania domyślnego (patrz wyżej).

2. DO DECYZJI CZŁOWIEKA (teza zmierzona, prawdziwa)
   - Zmierzone: 26 z 29 modułów gpu3d daje cały zestaw; filtr tylko dla e2e_tests, resize_leak_tests, siege_tests; closure('scene') = 29 elementów.
   - Pełny zestaw zmierzony ponownie: 11 min 55 s real, 11 min 31 s user (381 passed, 0 failed, 11 ignored).
   - Reguła jest konserwatywna (bezpieczna), jawnie opisana w nagłówku skryptu (pkt 5) i w nocie mapy. Zawężenie wymaga domknięcia zależności przez cechy i inferencję typów, a tego nie ma. Wybór kosztu (cały zestaw) czy zawężenia z opisem ryzyka należy do właściciela/Obrony. Rekomendacja Final Control: przyjąć z obecną notą.

3. NAPRAW (już wykonane, zarzut nieaktualny)
   - Zwrot 'as on the CI runner' nie występuje w gpu3d-filtr.mjs. Komentarz (linie 230-232) mówi, że tauri-gpu3d.yml nie ustawia WGPU_BACKEND; potwierdzono grep: brak WGPU_BACKEND w .github/workflows/tauri-gpu3d.yml.

4. NAPRAW (już wykonane, zarzut nieaktualny)
   - spawnSync ma timeout: CARGO_TIMEOUT_MS = 30 min (gpu3d-filtr.mjs, linia z timeout: CARGO_TIMEOUT_MS). CI: timeout-minutes 30 w tauri-gpu3d.yml:122. Przekroczenie daje NIE SPRAWDZONO (describeRunError, ETIMEDOUT), nie czerwoną.

5. ODDAL
   - Wymienione polskie identyfikatory (wybierzTesty, wczytajTeksty, klasyfikujWynik, powodPliku) nie występują w tools/ (grep bez trafień). KOD-EN w trybie error: 0 trafień, rc 0. Pozostały 2 ostrzeżenia nieblokujące, obie to literały kontraktu: etykieta 'NIE SPRAWDZONO' (gpu3d-filtr.mjs:69, etykiety są stałym kontraktem bramki) i nazwa klucza kodNieSprawdzono z mapy (gpu3d-filtr.test.mjs:226). Nie wymagają zmiany.

6. ODDAL
   - Wpis .target/ jest w .git/info/exclude wspólnego katalogu git (linia 7; potwierdzono). Nie jest częścią commitu ani allowlisty; wpływa wyłącznie na ignorowanie katalogów .target/ we wszystkich worktrees. Sprawa środowiskowa operatora, bez wpływu na wytwór.

7. ODDAL
   - Ryzyko resztkowe (zależność bez nazwy modułu w tekście, np. przez trait lub inferencję typów) jest opisane jako znane ryzyko w nagłówku skryptu (Known residual risk) i akceptowane w bramce; CI uruchamia pełny zestaw. Bez zmiany kodu.

## K1: tabela kryteriów końca (dispatch, runda 1; brak dopisków rund)

Kryteria z dispatchu (N1-N5) zmierzone ponownie na a2d915f418424aa8c7f5a49c94fc669fcedcbdb9 w świeżym worktree (usunięty po pomiarach).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| N1 czas kompilacji i całości | Bramka zimna (cel: katalog prywatny worktree): `node tools/gpu3d-filtr.mjs --baza 16de03b... --cel-cargo <wt>/.target`, filtr gpu3d::e2e_tests::, real 15 min 10 s, user 22 min 2 s, sys 45 s; kompilacja (Finished) 14 min 28 s. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/green-run.log | spełnione |
| N1 czas przebiegu całości | `cargo test --locked --features gpu3d -- --test-threads=1` z env bramki (CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, profil jak w bramce, REQUIRE_GPU=1, WGPU_BACKEND=vulkan): 381 passed, 0 failed, 11 ignored, real 11 min 55 s, user 11 min 31 s. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/whole-set-run2.log | spełnione |
| N1 czas przebiegu kilku filtrów | gpu3d::resize_leak_tests:: 3 passed, 1 ignored, real 49,8 s, user 49,1 s; gpu3d::siege_tests:: 45 passed, 3 ignored, real 1 min 48,5 s, user 1 min 47,3 s; gpu3d::e2e_tests:: (przebieg przyrostowy, po mutacji) test 22,89 s, real 2 min 51 s wraz z kompilacją 2 min 27 s, user 3 min 35 s | spełnione |
| N2 bramka w mapie tylko z --pelne | Wpis gpu3d-lokalnie: "szybka": false, polecenie node tools/gpu3d-filtr.mjs --baza {BAZA}; bramki szybkie pomijają ją | spełnione |
| N2 skrypt wybiera filtr po module, reguła jawna i przetestowana | node --test tools/gpu3d-filtr.test.mjs: 23 tests, 23 pass. Pomiar własny (skrypt liczący): 26/29 modułów -> cały zestaw, e2e_tests/resize_leak_tests/siege_tests -> filtr własny, scene (wspólny) -> cały zestaw, closure('scene') = 29 | spełnione |
| N2 zmiana wspólnego pliku = cały zestaw | Pomiar własny: scene nie jest w zbiorze filtrowanych; SHARED_MODULES (mod, scene, runtime, pacing, surface, present, recovery, camera) w kodzie i testach | spełnione |
| N3 REQUIRE_GPU=1 | cargoEnv: REQUIRE_GPU: '1' (gpu3d-filtr.mjs) | spełnione |
| N3 brak adaptera / SKIPPED / 0 testów = NIE SPRAWDZONO (kod 3) | classifyRun: SKIPPED, 'GPU adapter required'/'no GPU adapter', 0 uruchomionych, brak linii 'test result', brak linii 'e2e: name=' przy e2e -> kod 3; testy jednostkowe classifyRun w 23/23. Scenariusza bez adaptera nie odtwarzano na żywo (lavapipe dostępny); klasyfikacja sprawdzona testami | spełnione |
| N3 wzór klasyfikacji z tools/web-compare-lokalnie.mjs | Ten sam kontrakt etykiet (ZIELONA / CZERWONA / NIE SPRAWDZONO), kod 3 dla nie sprawdzono, wzorzec SKIPPED zgodny ze wzorem web-compare-lokalnie.mjs:62 i 107 | spełnione |
| N4 prawdziwy przebieg zielony | Sonda bez zmiany zachowania (dopisany komentarz w e2e_tests.rs), bramka: 'gpu3d-filtr: ZIELONA: tests run: 1', linia e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan, kod 0 | spełnione |
| N4 mutacja w kodzie gpu3d czerwona na wybranym filtrze | Mutacja e2e_tests.rs:222 assert!(error.is_none()) -> assert!(error.is_some()); bramka: test gpu3d::e2e_tests::new_game_move_end_turn_frames FAILED, 'gpu3d-filtr: CZERWONA: cargo test exited with code 101', kod 1. Log: /tmp/claude-0/s/978716030049/scratchpad/fc-r1-logs/mutation-run.log | spełnione |
| N4 mutacja cofnięta przez kopię pliku | Kopia e2e_tests.rs.orig przywrócona; git diff a2d915f -- src-tauri/src/gpu3d/e2e_tests.rs puste; git status czysty | spełnione |
| N5 mapa (test K2) | Testy bramki w node --test tools/*.test.mjs (w tym bramki-przed-push.test.mjs) — część 507/507 pass | spełnione |
| N5 strażniki workflow, node --test tools/*.test.mjs tools/i18n/*.test.mjs | node --test tools/*.test.mjs tools/i18n/*.test.mjs: 507 tests, 507 pass, 0 fail | spełnione |
| N5 actionlint | actionlint .github/workflows/*.yml: rc 0, bez wyjścia | spełnione |
| N5 KOD-EN z --base 16de03b | node tools/i18n/check-new-code-en.mjs --mode error --base 16de03b... --push: 0 trafień, 2 ostrzeżenia nieblokujące (patrz zarzut 5), rc 0 | spełnione |
| N5 git diff --check | git diff --check 16de03b... HEAD: rc 0, bez wyjścia | spełnione |
| Procedura df przed budową (>= 8 GB) | Start: 11 GB wolne na /. W trakcie pierwszej budowy 4,0 GB (poniżej progu, zgłaszam). Bramka i sprzątanie: .target usunięty, worktree weryfikacyjny usunięty | niespełnione częściowo (próg 8 GB przekroczony w trakcie budowy) |

Nie da się zmierzyć: nic z N1-N5 nie wymaga pominięcia. Jedyne ograniczenie to czasy pomiarowe przy obciążeniu hosta (opisane w BLOKADY).

## Uwagi (bez wymogu poprawki przed integracją)
- Domyślny katalog celu cargo bramki (bez --cel-cargo) to cold build w os.tmpdir(), a nie .target w worktree; dispatch wymaga prywatnego .target w worktree, co spełnia się tylko przy --cel-cargo. Operator powinien to uwzględnić przy uruchomieniu bramki.
- Wolne miejsce na dysku: przy budowie spadło do 4,0 GB. Dla kolejnych bramek cargo wspólny dysk wymaga kontroli przed budową.
- Testy oznaczone #[ignore] (11 w pełnym zestawie) nie są uruchamiane ani przez CI, ani przez bramkę (zgodnie z tauri-gpu3d.yml); nie jest to wada tego tematu.
- Mutacja e2e_tests.rs zadziałała na filtrze e2e; zachowanie czerwone wymaga, by test rzeczywiście dotykał zmienionej asercji, co potwierdza log.

## Ustalenia do naprawy
Brak ustaleń wymagających poprawki przed integracją.

## Sprzątanie
- Worktree weryfikacyjny /tmp/claude-0/s/978716030049/scratchpad/fc--GPU3D-LOKALNIE-20261230-r1 usunięty (git worktree remove + prune).
- Katalog .target usunięty.
- Nie wykonywano push, merge, PR, zmian w gra/, zmian w workflow ani natywnej aplikacji Tauri.
