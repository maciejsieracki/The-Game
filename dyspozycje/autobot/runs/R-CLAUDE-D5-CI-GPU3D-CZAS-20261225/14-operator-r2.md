STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: job(y) gpu3d w CI z zapasem co najmniej 10 min do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach). Stan po rundzie 2: zapas PRZEWIDYWANY (nie zmierzony w CI), G1 częściowe, limit 30 min bez zmiany do decyzji właściciela.
ZMIANY/COMMIT: .github/workflows/tauri-gpu3d.yml (allowlista; tylko komentarze w bloku Timing, wartości env, kroki, strażnik i timeout-minutes: 30 bez zmian) oraz dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-CZAS-20261225/14-operator-r2.md. SHA commita podany w polu commit wyniku (plik raportu jest w tym commicie, więc SHA nie jest wpisany tutaj). Nie dodano 11-evaluator-r1.md (plik Evaluatora, untracked, poza commitem). Nie dotknięto src-tauri/, rust-port/, gra/, tools/, Cargo.toml.

USTALENIA FINAL CONTROL (runda 1) - STAN:
1. [naprawione z korektą opisu] .github/workflows/tauri-gpu3d.yml:25-34 (po zmianie). Komentarz „both on fd892f9” zastąpiony zapisem: 51666097318 = 26.5 min na fd892f9, 51664312003 = 26.7 min na 772bb221, ten sam plik workflow (ta sama zawartość: blob 7c98317f2ce595b08c319af39c614523c27ba55c w obu commitach; `git diff --stat fd892f9 772bb221` dla tauri-gpu3d.yml i apt-install.sh puste), te same 296 testów.
   KOREKTA do ustalenia: Final Control podał, że 772bb221 jest potomkiem fd892f9. Git tego nie potwierdza: `git merge-base --is-ancestor` daje rc=1 w obu kierunkach, merge-base to d6b30568d. Słowo „potomek” nie trafiło do komentarza. Liczby weryfikowane w logach CI (gh api, tylko odczyt): job 159706850953 (przebieg 51666097318): „test result: ok. 287 passed; 0 failed; 9 ignored”, finished in 1138.78s; job 159700890937 (przebieg 51664312003): „287 passed; 0 failed; 9 ignored”, finished in 1123.48s. Liczby 287/9/296 bez zmian.
2. [naprawione] Liczba rdzeni runnera i czas user z CI NIE zostały odczytane, i to zapisano wprost w komentarzu (linie 30-34 po zmianie). Sprawdzone: API przebiegu nie podaje vCPU (pole labels: ["ubuntu-latest"], runner_name: GitHub Actions 1000005687); log joba 159700890937 (287 KB) nie zawiera liczby CPU (grep vcpu|nproc|cores|cpu: tylko nazwy pakietów i git core.sshCommand); log nie zawiera wyjścia `time`, a API nie daje czasu CPU. Czasy user w komentarzu są lokalne (współdzielone 4 rdzenie).
3. [naprawione w tekście odpowiedzi, nie w pliku] Obrona r1 podawała „Stare +37% (373/294)”. Poprawnie: 373/294 = 1,27, czyli +27% (budowa bazowa CI z debuginfo vs lokalny E0 bez debuginfo). +37% to 403/294, czyli budowa wariantu E1. Plik workflow nie zawiera „37%” (grep potwierdzony). Poprawną liczbę podaje ta sekcja raportu, a odpowiedź do Final Control powinna używać +27% dla 373/294.
4. [DO DECYZJI WŁAŚCICIELA, bez zmiany w pliku] timeout-minutes: 30 (linia 86 po zmianie) zostaje do pierwszego odczytu CI na tym kodzie. Decyzja o obniżeniu progu nie należy do Operatora. Komentarz nad limitem nadal zapisuje ten stan. Rekomendacja: zostawić 30 min do przebiegu CI, potem właściciel ustala próg z pomiaru.

TESTY (po edycji, w worktree, przed commitem; zmiana tylko komentarze YAML, bez cargo):
- git diff --check: rc 0. Diff: 8 dodanych, 3 usuniętych linii, jeden plik.
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0.
- node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0.
- node tools/i18n/check-new-code-en.mjs --base fa22f255a14f12b18d7274d37764c2d2595c98cc: przed commitem 0 hit, 0 warning, mode=error, 30 linii w zakresie. Ponowny przebieg po commicie: w wyniku.
- Cargo: nie uruchamiano (zmiana wyłącznie w komentarzach; wartości env bez zmian). Nie utworzono CARGO_TARGET_DIR, nic do usunięcia.
- Pomiary z rundy 1 (E0, E1, base-config, przebiegi G4) nie są powtarzane; dotyczą tych samych wartości env.

ZMIANY W BLOKU TIMING (po poprawce, skrót):
- Dwa przebiegi CI przed zmianą: 26.5 min na fd892f9 (51666097318), 26.7 min na 772bb221 (51664312003), ten sam plik workflow, 296 testów (287 passed, 9 ignored).
- Krok testów 51666097318: 1512 s = kompilacja 373 s + testy 1139 s; checkout 39 s, apt 25 s, Rust 8 s.
- Liczba rdzeni runnera i czas user z CI: nie odczytane (powód w komentarzu).
- Pomiary lokalne jak w rundzie 1, opisane jako lokalne.
- Przewidywanie 15,6 min (zakres 14,8-17,1) zostaje oznaczone PREDICTED; nie jest pomiarem CI.

G1 (warianty, stan bez zmian względem rundy 1): (c) zmierzone i wybrane; (b) przybliżone (między sesjami); (a) podział na 2 procesy i (d) inne tanie NIE zmierzone i NIE wdrożone. Do ewentualnego użycia, jeśli pierwszy przebieg CI da zapas poniżej 10 min.

BLOKADY:
1. Czas nowej konfiguracji w CI nie jest zmierzony (wymaga pushu, zakazanego w tym temacie). 15,6 min to przewidywanie.
2. G1 częściowe: (a) i (d) niezmierzone (decyzja zapisana w rundzie 1).
3. Limit timeout-minutes: 30 do decyzji właściciela (pkt 4 wyżej).
4. Korekta opisu „potomek” w ustaleniu 1 (Final Control): git nie potwierdza relacji przodek/potomek.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator, runda 2 (ten sam TEMAT, gałąź claude-wip/d5-gpu3d-czas, commit z polem commit), potem Final Control i integracja. Po integracji jeden przebieg CI tauri-gpu3d na nowym kodzie, odczyt czasu przez gh api (tylko odczyt), w tym liczba vCPU, jeśli da się ją odczytać. Jeśli zapas < 10 min, kandydat: wariant (a) podziału na 2 procesy.
DEPLOY/PUSH: NIE WYKONANO
