STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (rejestr D5 poz. 74)
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekroczy próg, zanim job zbliży się do limitu.
ZMIANY/COMMIT: oceniany commit d0a4682140bd0d81118156397ddf9e31d32fdec2 (gałąź claude-wip/d5-gpu3d-wolne; kod w 6e481660e, raport Operatora w d0a468214). Diff względem bazy 9acda14d3 to 10 plików, wszystkie w allowliście: .github/workflows/tauri-gpu3d.yml; tools/gpu3d-czasy.mjs; tools/gpu3d-czasy.test.mjs; tools/gpu3d-czasy-probki/{failed,no-tests,ok-adapter-ignored,urwany,wolny-wycinek}.txt; katalog runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w src-tauri/, rust-port/, gra/, tools/bramki-przed-push.map.json, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md. git diff --check czysto. Ten raport jest niecommitowanym plikiem w worktree tematu.
TESTY:
- Świeży worktree na d0a4682140bd (usunięty po ocenie). node --test tools/gpu3d-czasy.test.mjs: 21/21 zielone.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 377/377. node --test tools/bramki-przed-push.test.mjs: 63/63.
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0. git diff --check 9acda14d3..HEAD: rc 0.
- node tools/rust-testy-po-lint.mjs: violations=0. node tools/cargo-locked-check.mjs: naruszeń 0. node tools/i18n/check-new-code-en.mjs --base 9acda14d3: 0 trafień, 667 linii w zakresie.
- Tryb strumienia na wolny-wycinek.txt (bez znaczników czasu): wyjście bajt w bajt równe wejściu, rc 0. Przy rc 3 z cargo (pipefail) potok zwraca 3. Nieosiągalny plik czasów: rc 0 i pełny tekst przechodzi.
- Analiza (analizuj/raport) na 5 próbkach: ok-adapter-ignored (adapter e2e 33,7 s, ignored, przerwanie), failed (3 FAILED), urwany (interrupted z dolną granicą), no-tests (brak tabeli), wolny-wycinek (157 s). Wyniki zgodne z opisem w raporcie Operatora.
- Mutacja w kopii (prevEndMs nie jest aktualizowany): 8 czerwonych z 21. Kopia testu workflow odrzucona przez lokalizację pliku (test czyta .github z repo); w worktree 21/21.
- Pomiar PRZED zweryfikowany przez gh (dane z CI, nie z raportu): 10 przebiegów success; czasy joba zgodne z tabelą 1. Mediany per test z 6 przebiegów tym samym algorytmem na pełnych logach: reach_the_screen 156,7 s (n=6), bars_of_every_drawn 67,6 s, fog islands 63,4 s, fog continents 59,2 s, several_buttons 54,9 s (n=4), battle_window_changes 44,8 s. Suma czasów vs "finished in": 0,00 s w 5 przebiegach; 51722158449: -2,43 s (zgodne z raportem, odtworzone). Brak skoków zegara, brak przerwań.
- Numery linii zweryfikowane w src-tauri: runtime.rs:2961 (test reach), :2983 (komentarz o llvmpipe), battle_camera.rs:1398, render_payload_fog_tests.rs:205 i :279. Liczba 20 przypadków (3 proporcje × 4 formaty + 2 × 4) zgodna z kodem.
- Nie uruchamiano cargo ani lokalnego przebiegu gpu3d (plan: niewymagany). Nie powstał CARGO_TARGET_DIR, nic do usunięcia.
BLOKADY: brak. Krok podsumowania po przekroczeniu limitu joba oraz pierwszy pomiar progu są możliwe do potwierdzenia tylko na CI.
RUNDY: 1/5 (ocena R1; werdykt PASS-WITH-NOTES; decyzja właściciela nie jest wymagana).
NASTĘPNY KROK: Obrona na ustaleniach 1–3 poniżej, potem Final Control. Integracja przez orkiestratora po FC.

## Ustalenia

1. dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225/10-operator-r1.md, sekcja 3 (MIERZONE): lista "Najwolniejsze" pomija gpu3d::battle_camera::tests::several_buttons_work_like_in_the_web. Jego mediana z 4 z 6 przebiegów to 54,9 s, czyli 5. miejsce przed battle_window_changes_free_gpu_resources (44,8 s). Oczekiwana poprawka: dopisać tę pozycję z n=4; przewidywane "ok. 21 s" (54,9 × 0,376 ≈ 20,6) ma wtedy podstawę w danych. Nie zmienia decyzji o progu (przewidywanie poniżej 30 s).

2. tools/gpu3d-czasy.mjs:234-236 (raport(), pętla ostrzeżeń ponad próg): dla testu `interrupted` z dolną granicą (lowerBound) ostrzeżenie pisze "took X s" bez prefiksu ">=", choć tabela w linii 201 go pokazuje. Oczekiwana poprawka: dodać ">= " przy t.lowerBound, tak jak w tabeli. Nit.

3. .github/workflows/tauri-gpu3d.yml:164-166 (krok testów): node nie jest przypięty (brak actions/setup-node; inne workflow'y, np. bridge-contract.yml:77 i msrv.yml, go przypinają). Gdyby node zabrakło na runnerze, potok zwróci błąd po stronie cargo (SIGPIPE) i zielone testy staną się czerwone. Oczekiwana poprawka: actions/setup-node@v4 z node-version 22 przed krokiem testów albo uzasadnienie w komentarzu, że ubuntu-latest ma node. Ryzyko, nie blokada.

## Uwagi (bez działania Obrony)

- Rejestr poz. 74: dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:386 nazywa test trwający 157 s window_frames_do_not_accumulate_gpu_resources. Log i kod wskazują window_frames_reach_the_screen_without_leaving_the_gpu (runtime.rs:2961); do_not_accumulate trwa ok. 6,8 s. Plik jest poza allowlistą tego tematu, więc poprawia go orkiestrator. Poprawna nazwa jest już w komentarzu workflow.
- Próg 30 s i przewidywania opierają się na jednolitym współczynniku 0,376 (skalowanie opt-level). Testy zdominowane przez llvmpipe/Mesa (render i odczyt z GPU, np. reach) mogą skalować się inaczej. Nagłówek workflow oznacza te wartości jako przewidywane, więc to ostrzeżenie metodologiczne, nie błąd. Pierwszy zielony przebieg na tym kodzie będzie prawdziwym pomiarem.
- Rozbieżność -2,43 s w 51722158449 jest odtworzona i nie wpływa na wynik. Możliwa przyczyna, niepotwierdzona: opóźnienia znaczników czasu GitHuba w logu. Nowy krok stempluje lokalnie, więc tej przyczyny nie ma.
- Zgodność z kryteriami: N1 (wynik testów bez zmian, pipefail, kod wyjścia zachowany), N2 (10 najwolniejszych, suma, kompilacja, zapas, ostrzeżenia), N3 (dane z 6 zielonych przebiegów, opis mierzone/przewidywane), N4 (oznaczenia interrupted/FAILED), N5 (lista ponad progiem z numerami linii), N6 (próbki i mutacja), N7 (bramki zielone) spełnione, z zastrzeżeniami z ustaleń 1–3.
