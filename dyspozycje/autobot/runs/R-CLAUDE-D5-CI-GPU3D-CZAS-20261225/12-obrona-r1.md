STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: job(y) gpu3d w CI z zapasem co najmniej 10 min do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach). Stan po tej rundzie: zapas PRZEWIDYWANY (nie zmierzony w CI), G1 częściowe.
ZMIANY/COMMIT: .github/workflows/tauri-gpu3d.yml (allowlista; tylko komentarze, wartości env i timeout bez zmian) oraz ten plik 12-obrona-r1.md. Commit na gałęzi claude-wip/d5-gpu3d-czas; SHA podany w polu commit wyniku (nie wpisany tutaj, bo plik jest w tym commicie). Nie dotknięto src-tauri/, rust-port/, gra/, tools/, Cargo.toml. Untracked 11-evaluator-r1.md (plik Evaluatora) nie jest częścią commita.

Zmiany w workflow (tylko komentarze, zakres pliku):
- linie 25-42: blok „Timing” przepisany na pary tej samej konfiguracji i maszyny; przewidywanie zmienione z „about 18 min” na PREDICTED ok. 15,6 min (zakres 14,8-17,1).
- linie 79-81: komentarz uzasadniający timeout-minutes: 30 (decyzja zapisana wprost).
- linie 89-94: komentarz o zakresie CARGO_PROFILE_TEST_OPT_LEVEL (zależności i crate'y workspace; civ-engine zostaje na 2).

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):
1. PRZYJMUJĘ. Dowód: plik workflow linie 25-42. Przeliczenie:
   - Porównanie budowy na tej samej maszynie i w tej samej konfiguracji: base-config (debuginfo włączone, opt-level domyślny) 362 s real / 618 s user (6m02s / 10m18s, pomiar Evaluatora) vs konfiguracja tego pliku (debuginfo wyłączone, test opt-level 1) 387 s real / 708 s user (6m27s / 11m48s). Koszt budowy zmiany: +25 s real (+7%), +90 s user (+15%). Stare +37% (373/294) porównywało CI z debuginfo włączonym do lokalnego E0 z wyłączonym; usunięte.
   - Liczba testów w obu bazach podana w komentarzu: CI przed zmianą 296 (fd892f9: 287 passed + 9 ignored), lokalnie 318 (0654c619c: 308 passed + 10 ignored, lista --list identyczna w E0, E1 i pomiarze Evaluatora, 318 testów).
   - Krok testów: porównanie tego samego zestawu (318) E0 995 s z sześcioma przebiegami konfiguracji tego pliku (E1: 448, 356, 383 s; Evaluator: 346, 372, 336 s), średnia 374 s, zakres 336-448 s, stosunek 0,375 (0,34-0,45).
   - Przewidywanie (PREDICTED, nie zmierzone na runnerze): narzut 78 s (1590 s całego joba minus 1512 s kroku testów) + build 373 s x 387/362 = 399 s + testy 1139 s x 318/296 = 1224 s (liniowo po liczbie testów, to założenie) x 0,375 = 460 s (413-551 s). Razem 937 s = 15,6 min (890-1028 s = 14,8-17,1 min). Zapas do 30 min: ok. 14,4 min (12,9-15,2).
   - Ta sama metoda dla bazy 0654c619c bez zmiany (318 testów): 78 + 373 + 1224 = 1675 s = ok. 27,9 min. Czyli dzisiejszy zapas to ok. 2 min, a zmiana ma go podnieść do ok. 14 min (przewidywanie).
   - Etykieta PREDICTED zostaje; wynik 18 min z poprzedniej wersji komentarza wycofany.

2. PRZYJMUJĘ (G1 oznaczone jako CZĘŚCIOWE). Co zmierzono, na tej maszynie:
   - (c) poziom optymalizacji testów przez env: E1 vs E0 (oba debuginfo wyłączone): build 294 s -> 403 s real (519 s -> 720 s user); testy 995 s -> 336-448 s real (6 przebiegów, 308 passed, 10 ignored, exit 0).
   - (b) debuginfo wyłączone: E0 (294 s / 519 s, sesja Operatora) vs base-config (362 s / 618 s, sesja Evaluatora): build -68 s real, -99 s user. To pomiar między sesjami przy różnym obciążeniu (inne tematy), więc niepewność rzędu kilkunastu procent; wskazane jako przybliżenie, nie czysty pomiar.
   - Konfiguracja tego pliku (b+c) vs base-config: build +25 s real (pomiar w jednej sesji, opisany w pkt 1).
   - (a) podział na 2 procesy lub 2 joby: NIE ZMIERZONE. Obserwacja: w kroku testów user ~ real (ok. 1 rdzeń z 4), więc to kandydat rezerwowy.
   - (d) inne tanie opcje (np. CARGO_BUILD_JOBS=4, linker): NIE ZMIERZONE; nie wprowadzono.
   - DECYZJA (zapisana wprost): wybrano (b)+(c) jako najprostszy wariant spełniający GOAL. Przewidywany zapas ok. 14,4 min (pkt 1) przy wymaganym 10 min. Podział na joby (a) NIE jest wdrażany w tej rundzie. Wariant (a) (i ewentualnie d) zostanie zmierzony tylko wtedy, gdy pierwszy przebieg CI na tym kodzie da zapas poniżej 10 min. Dispatch G1 jest więc spełniony częściowo.
   - G4 bez zmian: env nie zmieniono, a zmiany dotyczą wyłącznie komentarzy; wyniki przebiegów Operatora i Evaluatora nadal dotyczą tej konfiguracji.

3. PRZYJMUJĘ. Dowód: plik workflow linie 89-94 przed zmianą mówiły „the test profile is built with opt-level 1”. Teraz: „The test profile opt-level 1 applies to dependencies and workspace crates (tauri, wgpu, tokio, ...); civ-engine keeps opt-level 2 from [profile.dev.package.civ-engine] in Cargo.toml.” Sprawdzone: src-tauri/Cargo.toml linie 46-47 zawierają `[profile.dev.package.civ-engine]` i `opt-level = 2`. Zachowanie cargo (civ_engine na 2, reszta na 1) to odczyt cargo JSON Evaluatora; w tej rundzie nie uruchamiano builda, więc nie powtarzano go tutaj. Komentarz podaje też skutek w lokalnym kroku testów (ok. 60%).

4. DO DECYZJI CZŁOWIEKA. Stan: timeout-minutes: 30 pozostaje (plik linia 81), z komentarzem linie 79-80 zapisującym decyzję. Uzasadnienie: GOAL/G5 wymaga limitu opartego na pomiarze, ale nie ma przebiegu CI na tym kodzie; jedyne liczby to przewidywanie (15,6 min), a limit ustawiony na podstawie przewidywania mógłby przerwać zielony przebieg. Obniżenie progu (np. do 20 min) jest zmianą progu, którą dispatch wymienia jako sprawę spoza gry, więc decyzja należy do właściciela albo Final Control. Do rozstrzygnięcia: zaakceptować 30 min do pierwszego odczytu CI (rekomendacja tego raportu), czy od razu podać inną wartość.

WYNIKI BRAMEK PO POPRAWCE (worktree, przed commitem):
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- git diff --check: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0, rc 0.
- node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc 0.
- node tools/i18n/check-new-code-en.mjs --base fa22f255a14f12b18d7274d37764c2d2595c98cc: przed commitem 0 hit, 0 warning, rc 0 (skrypt sprawdza linie w commitach własnych; ponowny przebieg po commicie podany w wyniku).
- Cargo: nie uruchamiano w tej rundzie (zmiana wyłącznie w komentarzach YAML, wartości env bez zmian). Nie utworzono CARGO_TARGET_DIR, więc nie było czego usuwać.

BLOKADY:
1. Czas nowej konfiguracji w CI nie jest zmierzony (wymaga pushu, zakazanego w tym temacie). 15,6 min to przewidywanie.
2. G1: warianty (a) i (d) niezmierzone; decyzja (b)+(c) zapisana w odpowiedzi 2.
3. Limit 30 min: decyzja do rozstrzygnięcia przez właściciela albo Final Control (odpowiedź 4).
4. Pomiar (b) jest między sesjami (różne obciążenie); oznaczony jako przybliżenie.

RUNDY: 1/5 (Obrona, runda 1)
NASTĘPNY KROK: Evaluator, runda 2 (ponowna ocena tego samego TEMATU i gałęzi claude-wip/d5-gpu3d-czas); potem Final Control i integracja. Po integracji jeden przebieg CI tauri-gpu3d na nowym kodzie, odczyt czasu przez gh api (tylko odczyt). Jeśli zapas < 10 min, kandydat: wariant (a) podziału na 2 procesy.
DEPLOY/PUSH: NIE WYKONANO
