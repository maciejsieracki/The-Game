STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (rejestr D5 poz. 74)
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekroczy próg, zanim job zbliży się do limitu.
ZMIANY/COMMIT: kod w commicie 6e481660e (gałąź claude-wip/d5-gpu3d-wolne, worktree tematu); ten raport w osobnym commicie następującym po nim (SHA w polu commit wyniku). Allowlista: .github/workflows/tauri-gpu3d.yml; tools/gpu3d-czasy.mjs (nowy); tools/gpu3d-czasy.test.mjs (nowy); tools/gpu3d-czasy-probki/*.txt (5 wycinków prawdziwych logów CI, nowe); katalog runu. Nie zmieniono: src-tauri/, rust-port/, gra/, tools/bramki-przed-push.map.json (testy mapy przechodzą bez zmian), dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md.
RUNDY: 1/5

## 1. Pomiar PRZED (stan bazowy, gh api, 2026-12-25)

Dziesięć ostatnich zielonych przebiegów tauri-gpu3d.yml, czas joba (started_at do completed_at):

| przebieg | głowa | czas joba |
|---|---|--:|
| 51724287594 | 9eef965b3 | 29,98 min |
| 51723273315 | 3c5e60075 | 29,93 min |
| 51722158449 | 7bd17fcef | 20,42 min |
| 51719664750 | 0518e5056 | 20,15 min |
| 51716967015 | bb0db3cbd | 24,33 min |
| 51715144768 | 55c31fa80 | 26,02 min |
| 51712649433 | ffd0511c1 | 28,85 min |
| 51709619416 | 2e05c6a12 | 19,87 min |
| 51666097318 | fd892f9fc | 26,50 min |
| 51664312003 | 772bb2217 | 26,68 min |

Mediana 26,3 min, limit 30 min. Dwa przebiegi skończyły się mniej niż 2 min przed limitem. Przebiegi są na różnych głowach i z różnym zestawem testów (296 do 330), więc to nie jest pomiar jednego kodu.

Pozycja 73 (commit 0654c619c: debuginfo wyłączone i opt-level 1 przez env) jest w historii tematu, ale żaden z dziesięciu przebiegów jej nie zawiera (w ich workflow brak CARGO_PROFILE_TEST_OPT_LEVEL). Pierwszy przebieg na tym kodzie będzie pierwszym pomiarem nowej konfiguracji.

Przebieg 51666097318: testy 1138,8 s, kompilacja 373 s (cargo "Finished in 6m 13s").

## 2. Zmiany (N1, N2, N4)

- Krok testów: `cargo test --locked --features gpu3d -- --test-threads=1 2>&1 | node tools/gpu3d-czasy.mjs zmierz --czasy $RUNNER_TEMP/gpu3d-czasy.tsv | tee gpu3d-tests.log`. Polecenie cargo, REQUIRE_GPU=1, seryjność, pipefail i strażnik (krok Guard) bez zmian. Log tekstowy ma te same linie co przed zmianą.
- zmierz: kopiuje każdą linię bez zmian na stdout i dopisuje do pliku "<ms epoki><TAB><linia>" (synchronicznie, linia po linii, więc plik przetrwa przerwanie joba). Kod wyjścia zawsze 0. Przy błędzie pliku przestaje znakować i dalej kopiuje (test: nieosiągalna ścieżka daje exit 0 i pełny tekst).
- podsumuj (krok "Timing summary", if: always(), continue-on-error): 10 najwolniejszych testów (nazwa, s, udział, status), suma czasów i zgodność z "finished in" z tego samego logu, czas kompilacji (z linii cargo "Finished"), zapas do limitu 30 min (z GPU3D_JOB_START ustawianego pierwszym krokiem joba), testy FAILED i przerwane zawsze w tabeli. Ostrzeżenia ::warning:: : jedno na test ponad próg 30 s; jedno, gdy zapas spadnie poniżej 10 min. Raport Markdown trafia do $GITHUB_STEP_SUMMARY.
- Model czasu (sprawdzony na logu): libtest w trybie seryjnym drukuje linię testu po jego zakończeniu, więc czas testu k to t(koniec k) minus t(koniec k-1), a początkiem jest linia "running N tests". Test, który pisze w trakcie (adapter e2e), ma linię "test NAME ... <tekst>", a wynik to osobna linia "ok" albo "FAILED".
- Przerwanie (N4): przebieg bez linii "test result:" jest oznaczony jako "interrupted", z dolną granicą czasu działającego testu. Nazwa tego testu jest znana tylko wtedy, gdy zdążył wypisać początek linii (inaczej: "unnamed"). Próbka urwany.txt: ">= 5,8 s".
- Nie zweryfikowano na runnerze, że krok podsumowania działa po przekroczeniu limitu joba. To jest przewidywanie oparte na always().

### Ustalenie dla rejestru (poz. 74)

Rejestr i dispatch podają 157 s dla gpu3d::runtime::tests::window_frames_do_not_accumulate_gpu_resources. Log pokazuje przesunięcie o jeden test:
- window_frames_do_not_accumulate_gpu_resources kończy się o 21:19:19,41 i trwa 6,8 s (poprzedni koniec 21:19:12,59),
- window_frames_reach_the_screen_without_leaving_the_gpu kończy się o 21:21:56,33 i trwa 156,9 s (src-tauri/src/gpu3d/runtime.rs:2961).
Ta sama kolejność w 51664312003 (156,5 s). Nie zmieniałem rejestru, bo jest poza allowlistą. Orkiestrator powinien poprawić nazwę w poz. 74.

## 3. Próg (N3)

- MIERZONE (stara konfiguracja, sześć zielonych przebiegów z logów gh api: 51666097318, 51664312003, 51724287594, 51723273315, 51722158449, 51719664750): mediana per test. Najwolniejsze: reach_the_screen 156,7 s (n=6); bars_of_every_drawn_frame_face_the_camera_like_the_web 67,6 s; fog_payload_size_on_islands_easy_start 63,4 s; fog_payload_size_on_continents_from_start_to_long_scouting 59,2 s; gpu3d::battle_camera::tests::several_buttons_work_like_in_the_web 54,9 s (n=4: test jest w czterech przebiegach 51719664750, 51722158449, 51723273315, 51724287594, a w 51666097318 i 51664312003 go nie ma, bo powstał później; próbki 65,5 / 65,9 / 43,4 / 44,3 s, mediana z logów zweryfikowana w Obronie); battle_window_changes_free_gpu_resources 44,8 s (n=6).
- PRZEWIDYWANE (nowa konfiguracja): czas nowy = czas stary x 0,376 (opt-level: 374 s / 995 s, pomiar lokalny, debuginfo wyłączone w obu, 4 współdzielone rdzenie; zakres 0,34 do 0,45). Przewidywane: reach ok. 59 s (53 do 71), bars ok. 25 s (23 do 30), fog islands ok. 24 s, fog continents ok. 22 s, several_buttons ok. 21 s.
- Próg 30 s na test: przewidywane 1 do 2 ostrzeżenia (reach zawsze, bars przy górnym zakresie). Dla starej konfiguracji ten sam próg dałby 9 ostrzeżeń, dlatego próg dotyczy nowej konfiguracji.
- Przewidywany czas joba (z tabeli poz. 73): ok. 15,6 min, zapas ok. 14 min, ponad 10 min progu.
- Opis w nagłówku tauri-gpu3d.yml rozdziela to, co zmierzone, od tego, co przewidywane.

## 4. Lista ponad progiem dla D2 (N5, bez zmian w kodzie D2)

| test | plik:linia | czas (stara konf. zmierzona) | czas (nowa przewidywana) | co test robi najdłużej (odczyt kodu) |
|---|---|--:|--:|---|
| gpu3d::runtime::tests::window_frames_reach_the_screen_without_leaving_the_gpu | src-tauri/src/gpu3d/runtime.rs:2961 | 156,9 s | ok. 59 s | 20 przypadków renderu okna: mapa 3 proporcje x 4 formaty (12) i bitwa 2 x 4 (8). Każdy: world.render, rysowanie WindowFrame, odczyt obrazu z GPU (last_image). Komentarz w treści (runtime.rs:2983) mówi, że klatka bitwy jest wolna na llvmpipe. |

Tuż pod progiem (przewidywane, do wiadomości D2): gpu3d::battle_camera::tests::bars_of_every_drawn_frame_face_the_camera_like_the_web (src-tauri/src/gpu3d/battle_camera.rs:1398), ok. 25 s: renderuje klatkę bitwy dla każdego kroku każdego przypadku z testdata/battle-bars.json. Testy fog (src-tauri/src/render_payload_fog_tests.rs:279 i :205), ok. 24 s i 22 s: kodu nie czytano.

## 5. Testy (N6)

Próbki: wycinki prawdziwych logów CI z zachowanymi znacznikami czasu GitHuba (wycinki ciągłe, więc każdy przedział ma prawdziwego poprzednika):
- ok-adapter-ignored.txt: zwykłe testy, linia adaptera między nazwą a ok (e2e: 33,67 s), test ignored, urwany w połowie testu (oczekiwane "interrupted" z nazwą testu z linii początkowej).
- wolny-wycinek.txt: 157 s i 6,8 s (nagłówek "running" skopiowany z czasu linii 2819).
- failed.txt: trzy testy FAILED (0,6 do 0,9 s), oznaczone FAILED w tabeli.
- urwany.txt: anulowany job, brak "test result:", przerwanie oznaczone.
- no-tests.txt: tylko kompilacja, bez testów ("No test output", kompilacja 373 s).

Mutacje (na kopii w scratchpadzie, worktree nietknięty):
- przesunięcie nazw o jeden test: 4 czerwone (w tym test regresji 157 s),
- brak obsługi błędu zapisu: 1 czerwony (test "never breaks the pipeline").
Cofnięto przez ponowne skopiowanie pliku; po cofnięciu 21/21 zielone.

Testy skryptu: node --test tools/gpu3d-czasy.test.mjs: 21/21. Pełny zestaw node --test tools/*.test.mjs tools/i18n/*.test.mjs: 377/377.

## 6. Bramki (N7)

- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 377 pass, 0 fail.
- node --test tools/bramki-przed-push.test.mjs: 63/63 (mapa zgodna z workflow).
- node tools/rust-testy-po-lint.mjs: violations=0.
- node tools/cargo-locked-check.mjs: naruszeń 0 (51 komend cargo, 8 lockfile).
- node tools/i18n/check-new-code-en.mjs --base 9acda14d3: 0 trafień, 0 ostrzeżeń, 667 dodanych linii w zakresie (po commicie).
- git diff --check 9acda14d3..HEAD: czysto.
- Kompilacja cargo ani testy gpu3d nie były uruchamiane lokalnie (plan: niewymagane); prywatny CARGO_TARGET_DIR nie powstał, więc nie było czego usuwać.

## 7. Reguła przeciw samooszukiwaniu (suma czasów vs "finished in", ten sam log)

| przebieg | testy | suma s | "finished in" s | różnica s |
|---|--:|--:|--:|--:|
| 51666097318 | 296 | 1138,8 | 1138,78 | 0,0 |
| 51664312003 | 296 | 1123,5 | 1123,48 | 0,0 |
| 51724287594 | 330 | 1344,0 | 1343,97 | 0,0 |
| 51723273315 | 320 | 1337,3 | 1337,32 | 0,0 |
| 51722158449 | 320 | 852,6 | 855,06 | -2,4 |
| 51719664750 | 318 | 841,4 | 841,38 | 0,0 |
| 51687730447 (FAILED) | 304 | 818,9 | 818,90 | 0,0 |

Różnica -2,4 s w 51722158449 nie jest wyjaśniona. Sprawdzono w tym logu: 320 unikalnych nazw testów (bez duplikatów), zero skoków zegara wstecz, brak przerwania, jedna sekcja z wynikiem (pozostałe dwie to 0 testów). Źródła libtest nie ma lokalnie, więc nie da się sprawdzić, od której chwili libtest liczy swój zegar. Skala: 0,3 % czasu testów. Skrypt wypisuje różnicę przy każdym przebiegu, więc będzie widoczna.

## 8. Pomiar PO (narzut skryptu, lokalnie, 4 współdzielone rdzenie, 3 powtórzenia, pełny log 3021 linii)

- cat | tee: 3 do 6 ms real, 2 do 3 ms user.
- cat | zmierz | tee: 59 do 68 ms real, 34 do 54 ms user, 20 do 37 ms sys.
- wyjście przez zmierz | tee jest bajt w bajt równe wyjściu cat | tee (cmp).
- podsumuj na 3021 liniach: 34 ms real, 26 ms user.
Przy czasie testów ok. 1140 s narzut jest pomijalny (ok. 0,01 %).

## 9. Ryzyka i uwagi

1. Pierwszy przebieg CI na tym kodzie jest pomiarem nowej konfiguracji. Progi (30 s) i przewidywania (x 0,376) trzeba potwierdzić w jego logu.
2. Skrypt używa node z obrazu ubuntu-latest (jak rust-renderer.yml, bez setup-node). Brak node czerwieniłby krok testów, a nie zielenił go.
3. Krok podsumowania po przekroczeniu limitu joba: przewidywanie, nie sprawdzone na runnerze.
4. Próbki mają rozszerzenie .txt, bo .gitignore ignoruje *.log. Usunięto końcowe spacje z próbek (puste linie logu GitHuba miały spację na końcu, git diff --check je zgłaszał).
5. Zmieniono wyzwalacze workflow: tools/gpu3d-czasy.mjs w paths (zmiana skryptu uruchamia 30-minutowy job). Świadoma decyzja.
6. Podpis commitów: dispatch wskazywał "Co-Authored-By: Claude <noreply@anthropic.com>", a atrybucja systemowa tej sesji wskazuje "Claude Haiku 5.5". Zastosowano atrybucję systemową (Haiku 5.5) i Claude-Session z dispatchu. Do decyzji orkiestratora, czy poprawić.
7. Poz. 74 w rejestrze ma błędną nazwę testu (patrz sekcja 2).

## 10. Stan worktree i granice

- Brak push, PR, merge, deployu. Nic nie uruchomiono na GitHub (poza odczytem gh api). gra/ nietknięte, src-tauri/ i rust-port/ nietknięte.
- Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-wolne zostaje (nie usuwano).

NASTĘPNY KROK: Evaluator R1 (allowlista, pomiar PRZED/PO, próbki, mutacje, bramki), potem Final Control; integracja przez orkiestratora po FC. Pierwszy zielony przebieg CI na tym kodzie po integracji jest pomiarem progu i przewidywań.
DEPLOY/PUSH: NIE WYKONANO
