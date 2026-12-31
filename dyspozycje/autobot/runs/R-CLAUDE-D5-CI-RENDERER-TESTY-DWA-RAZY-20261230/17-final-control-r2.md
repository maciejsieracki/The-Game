STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230
GOAL: Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.
ZMIANY/COMMIT: stan oceniany 7169a9748610f06ecc18ef7e9fe90c781de60c80 (gałąź claude-wip/d5-renderer-dwa). Merge-base z e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd: zgodny z BAZA. Zakres (diff e7d9bb..HEAD, 9 plików, wszystkie w allowliście rundy 1 i dopisku rundy 2): .github/workflows/rust-renderer.yml; tools/bramki-przed-push.map.json; tools/rust-testy-po-lint.test.mjs; katalog runu (00-dispatch, 10-operator-r1, 14-operator-r2, 16-obrona-r2, cpu-keys.txt, gpu-keys.txt). Brak zmian w kodzie Rust i w gra/. Brak zmian poza allowlistą.
TESTY: (K1: tabela kryteriów poniżej)
BLOKADY: brak blokad dla tematu. Niemierzalne lokalnie (z powodem w tabeli): czas nowego kroku GPU i całego joba wobec timeout 30 min; ścieżka „brak adaptera" w runtime. Poza zakresem, nieuruchomione: bramki frontend-v2 (brak node_modules i pinów w worktree; żadna zmiana frontendu w zakresie).
RUNDY: 2/5 (ta runda: FC r2). Wynik: PASS-WITH-NOTES, defenseNeeded=false.
NASTĘPNY KROK: integracja orkiestratora (poza tym raportem; FC nie integruje). Przy pierwszym przebiegu CI nowej konfiguracji zmierzyć czas kroku „Tests (feature gpu...)" i job względem timeout 30 min (patrz ustalenie N1).
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1), pomiar na 7169a9748610f06ecc18ef7e9fe90c781de60c80

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| S1: spis testów CPU i GPU z `cargo test -- --list`; część wspólna i różnice | `cargo test --locked --all-targets -- --list` (bez cechy): 856 par binarka::nazwa; `... --features gpu -- --list`: 1001 par. Porównanie par z cpu-keys.txt i gpu-keys.txt: różnica 0 w obu kierunkach. `comm`: CPU bez odpowiednika w GPU = 0; GPU-only = 145. | spełnione |
| S1: czasy z logów co najmniej 3 przebiegów CI (gh api, tylko odczyt) | `gh api repos/maciejsieracki/The-Game/actions/runs/{51670077299,51677271171,51675582025}/jobs`. Krok CPU: 240 s, 226 s, 311 s. Krok GPU: 501 s, 466 s, 636 s. Zgodne z zakresami w komentarzu workflow (linia 79). | spełnione |
| S2: usunięcie powtórki tylko, gdy krok GPU uruchamia każdy test kroku CPU w konfiguracji wykrywającej inne błędy | Każda z 856 par CPU występuje w kroku GPU (ta sama binarka i nazwa). Różnice konfiguracji: `--features gpu`, `--test-threads=1`, lavapipe. Kod różnicujący cechę: src/lib.rs:51 (moduł gpu), src/lib.rs:60 (readback), src/raster/atlas/mod.rs:28 (moduł gpu), tests/cpu_sanity.rs:6 (readback). Brak `cfg(not(feature = "gpu"))` w źródle (`grep`: 0 trafień). Warunek „ta sama konfiguracja" jest spełniony co do kodu testowanego, nie wprost co do flag: patrz zarzut 1. | spełnione z zastrzeżeniem (dokumentowane) |
| S2: kompilacja bez cechy gpu nadal sprawdzana (cargo check/clippy bez cech) | Krok „Clippy (CPU only)" (linia 110): `cargo clippy --locked --all-targets -- -D warnings`. Ponownie uruchomione przez FC: rc=0, „Finished". `cargo fmt --all -- --check`: rc=0. | spełnione |
| S3: liczba różnych testów przed i po taka sama, pokazana z listy | Przed: unia kroku CPU i GPU = 1001 par (CPU ⊂ GPU). Po: krok GPU = 1001 par. Różnica 0. Wykonań na przebieg: przed 856 + 1001 = 1857, po 1001 (usunięto 856 powtórzeń). | spełnione |
| S4: strażnik rust-testy-po-lint | `node tools/rust-testy-po-lint.mjs`: violations=0, jobs=29, test-steps-after-lint=10, rc=0. | spełnione |
| S4: rust-lint-coverage | `node tools/rust-lint-coverage.mjs`: covered=6 exceptions=1 missing=0 stale=0, rc=0. | spełnione |
| S4: cargo-locked-check | `node tools/cargo-locked-check.mjs`: workflow=13 komend-cargo=51 Cargo.lock=8 naruszeń=0, rc=0. | spełnione |
| S4: mapa bramek | Mapa JSON poprawna. `node --test tools/bramki-przed-push.test.mjs tools/cargo-locked-check.test.mjs tools/rust-lint-coverage.test.mjs`: pass 313, fail 0. `node tools/bramki-przed-push.mjs --plan --base e7d9...` wymienia zmienione pliki i bramkę renderer-testy. Uruchomienie domyślne: wynik NIEPELNY (frontend-v2 bez node_modules i pinów); poza zakresem tematu. | spełnione dla renderer; frontend poza zakresem |
| S4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | 686 testów, pass 686, fail 0, rc=0. W tym mutacje z dopisku rundy 2 (ok 542, 544, 545, 546). | spełnione |
| S4: actionlint | `actionlint .github/workflows/rust-renderer.yml`: rc=0. | spełnione |
| S4: KOD-EN z --base e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd | `node tools/i18n/check-new-code-en.mjs --base e7d9... --head HEAD`: 0 trafień, 0 ostrzeżeń, 85 dodanych linii w zakresie w 2 plikach, rc=0. | spełnione |
| S4: git diff --check | `git diff --check e7d9... HEAD`: rc=0. | spełnione |
| Dopisek r2: krok GPU zależy od steps.rust.outcome, nie od lavapipe | rust-renderer.yml:151: `if: (success() \|\| failure()) && steps.rust.outcome == 'success'`. Krok lavapipe (linia 131) stoi przed nim i nie jest w jego warunku. | spełnione (statycznie) |
| Dopisek r2: brak adaptera daje czerwony wynik z nazwą | rust-renderer.yml:155-157: `grep -qE 'SKIPPED.*no GPU adapter'` → `::error::` i exit 1. Format komunikatu w źródle testów (np. tests/gpu_offscreen.rs, tests/gpu_units.rs, tests/gpu_wonders.rs) zgodny z tym wzorcem. | spełnione (statycznie) |
| Dopisek r2: testy CPU biegną także po nieudanej instalacji lavapipe | Warunek kroku GPU (linia 151) nie zawiera `steps.lavapipe`. | spełnione (statycznie) |
| Dopisek r2: guard czerwieni przy usunięciu kroku GPU i przy braku --all-targets | Mutacje w tools/rust-testy-po-lint.test.mjs: „mutation: removing the gpu test step turns the linux job check red" (ok 545), „mutation: dropping --all-targets ... turns the linux job check red" (ok 546). | spełnione |
| Dopisek r2: „Guard ... linux job runs the tests once" | ok 544: dokładnie jeden `cargo test` w linux job, to `--all-targets --features gpu`. | spełnione |
| Dispatch: Cargo z CARGO_BUILD_JOBS=2, prywatny target, usunięty po bramkach | Build bez cechy i z cechą: rc=0. Lokalny cargo 1.97; CI używa 1.100.1 (rozbieżność, patrz N2). Target usuwany po raporcie. | spełnione |
| Dispatch: NIE pushować, NIE mergować, NIE PR, NIE zmieniać gra/ | Nie wykonano; brak zmian w gra/. | spełnione |
| Dispatch: NIE uruchamiać natywnej aplikacji Tauri | Nie uruchomiono. | spełnione |
| Dispatch: komentarze po angielsku | Nowe komentarze w rust-renderer.yml i w teście guard po angielsku. | spełnione |
| Niemierzalne: czas nowego kroku GPU (CPU zjedzone przez szeregowe testy CPU w kroku GPU) i zapas do timeout-minutes 30 | Wymaga przebiegu CI tej konfiguracji; agenci nie uruchamiają CI (dispatch). Lokalnie nie zmierzono: czasy CI pochodzą ze starej konfiguracji. | niemierzalne lokalnie (N1) |
| Niemierzalne: ścieżka „brak adaptera" w runtime | W kontenerze wgpu wybiera llvmpipe przez backend GL, także przy VK_ICD_FILENAMES=/nonexistent i WGPU_BACKENDS=vulkan, więc brak adaptera nie daje się wymusić. Sprawdzono tylko wzorzec grep na komunikacie ze źródła (static). | niemierzalne lokalnie (N3) |

## Weryfikacja zarzutów (bez wskazania autora; brak odpowiedzi, więc każdy zarzut liczony jako PRZYJMUJĘ)

1. Dokumentacja S2: warunek „ta sama konfiguracja" nie jest spełniony wprost. Werdykt: NAPRAW.
   Teza prawdziwa: krok GPU nie uruchamia CPU w tych samych flagach (`--features gpu`, `--test-threads=1`, lavapipe). Zmiana w kodzie testowanym jest ograniczona do modułów gpu i readbacku `gpu_feature_enabled()` (src/lib.rs:51, :60; src/raster/atlas/mod.rs:28; tests/cpu_sanity.rs:6). Kompilację bez cechy sprawdza clippy w kroku „Clippy (CPU only)" (linia 110, zweryfikowane lokalnie).
   Poprawka jest w pliku: komentarz nad krokiem GPU (rust-renderer.yml:135-149) opisuje build bez cechy jako sprawdzany clippy, a testy jako biegnące w buildzie z cechą gpu. Ustalenie: serializacja testów CPU (`--test-threads=1`) jest zmianą względem poprzedniej konfiguracji CPU (dawniej równoległej). Nie jest opisana w komentarzu CPU; patrz N4.

2. Izolacja sygnału: SIGSEGV w binarce mieszanej (src/lib.rs unittests, tests/label_zoom_web.rs, tests/view_frame_objects.rs) może zamaskować wyniki CPU tej binarki. Werdykt: NAPRAW (w pliku), z drobną korektą sformułowania.
   Ryzyko jest rzeczywiste i nowe: poprzedni krok CPU uruchamiał binarkę bez cechy gpu, więc był na to odporny. Komentarz w nagłówku (rust-renderer.yml:62-65) i nad krokiem GPU (linie 146-149) je odnotowuje. Krok nie daje fałszywej zieleni, bo SIGSEGV kończy krok czerwono. Sformułowanie „the CPU results of that binary are not reported" jest zbyt mocne: libtest z `--test-threads=1` wypisuje wynik każdego testu po jego zakończeniu, więc utracone są wyniki testów po crashu oraz podsumowanie binarki. Nie blokuje; patrz N5.

3. Nit: tests/cpu_sanity.rs jest trywialnie zielony w buildzie GPU (`gpu_feature_enabled() == cfg!(feature = "gpu")`, czyli true == true). Werdykt: NAPRAW (odnotowane). Komentarz workflow (rust-renderer.yml:143-145) mówi, że gałąź `false` nie biegnie w CI. Test i tak był tautologią readbacku stałej. Ten raport odnotowuje to jako ustalenie końcowe.

4. Nit: komentarz o „856 CPU test names ... subset of 1001" bez listy. Werdykt: NAPRAW. Komentarz (rust-renderer.yml:116-121, 135-139) wskazuje katalog runu, 10-operator-r1.md, cpu-keys.txt i gpu-keys.txt. Pliki istnieją w worktree. Liczby 856 / 1001 / 145 zweryfikowane ponownie.

## Ustalenia FC (nie zarzuty)

- N1 (nie blokuje, do pomiaru po integracji): komentarz z czasami joba (rust-renderer.yml:70-84) opisuje jeszcze konfigurację z dwoma krokami testów (CPU 223-320 s, GPU 456-636 s, job 784-1065 s). Nowa konfiguracja nie ma pomiaru całego joba. Serialne testy CPU dołożone do kroku GPU mogą go wydłużyć. Zapas do limitu 30 min nie jest sprawdzony. Zalecenie: dopisać w komentarzu, że czas nowej konfiguracji nie jest zmierzony, i zmierzyć pierwszy przebieg CI.
- N2 (informacyjne): lokalny cargo to 1.97, CI używa Rust 1.100.1. Listy testów (pary binarka::nazwa) porównano z plikami z CI-owej konfiguracji tylko lokalnie; rozbieżność toolchaina nie była sprawdzana.
- N3 (informacyjne): w kontenerze wgpu korzysta z llvmpipe przez GL. Sam test `gpu_units` na tym backendzie daje 5 failed (wynik środowiska, nie CI, który używa lavapipe przez Vulkan). Ścieżki „brak adaptera" nie odtworzono w runtime.
- N4 (nie blokuje): zmiana `--test-threads=1` dotyczy także kroku testów CPU, nie tylko GPU. Nie jest opisana w komentarzu nad testami CPU. Zalecenie: dopisać jedno zdanie.
- N5 (nit, nie blokuje): sformułowanie w rust-renderer.yml:146-149 o „CPU results of that binary are not reported" doprecyzować: „results of tests after the crash, and the binary summary, are not reported".
- N6 (poza zakresem): bramki-przed-push, domyślny przebieg, NIEPELNY; frontend-v2 wymaga npm ci i pinów. Nie dotyczy zmienionych plików.

## Metoda i granice

- Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc--TESTY-DWA-RAZY-20261230-r2 (detached 7169a97486), usunięty na końcu razem z target (/tmp/claude-0/s/978716030049/scratchpad/wt-renderer-dwa/.target).
- Czytałem: 00-dispatch (z gałęzi), workflow, testy guard, pliki cpu-keys.txt i gpu-keys.txt (tylko do porównania z pomiarem). Nie czytałem raportów 10, 14, 16 ani innych raportów katalogu.
- Logi: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-list/ (listy testów, statusy), fc-r2-node.log, fc-r2-kod.log, fc-r2-clippy-cpu.log.
- Nie pushowano, nie mergowano, nie zmieniano gra/, nie uruchamiano Tauri.

## Werdykt

PASS-WITH-NOTES. Nie ma wady wymagającej kolejnej rundy. Wszystkie wymienione bramki S1–S4 i dopiski rundy 2 są zmierzone lub zweryfikowane statycznie na stanie 7169a97486. Uwagi N1, N4 i N5 nie blokują integracji, ale N1 wymaga pomiaru pierwszego przebiegu CI.
