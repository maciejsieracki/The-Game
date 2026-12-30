STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: job(y) gpu3d w CI z zapasem co najmniej 10 min do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach). Runda 3: naprawa ustalenia Final Control 1 (G1): warianty (a) i (d) z komentarza Timing zostały opisane jawnie, z powodem pominięcia albo jako pusty. Zapas nadal PRZEWIDYWANY (nie zmierzony w CI), limit 30 min bez zmiany do decyzji właściciela.
ZMIANY/COMMIT: .github/workflows/tauri-gpu3d.yml (allowlista): +15 linii, wyłącznie komentarze YAML w bloku Timing (po linii 48), bez zmiany env, kroków, strażnika i timeout-minutes: 30. Plik raportu 18-operator-r3.md w katalogu runu. Nie dotknięto src-tauri/, rust-port/, gra/, tools/, Cargo.toml, testów. Nie dodano 11-evaluator-r1.md ani 15-evaluator-r2.md (untracked, pliki Evaluatora, poza commitem). Commit: git add konkretnych plików; SHA końcowego commita podany w polu commit wyniku (raport nie może zawierać własnego SHA). Stopka commita: atrybucja systemowa (Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session), a nie generyczny Co-Authored-By z dispatchu; pozostałe wymagania dispatchu (wiadomość po polsku, dwie linie stopki, git -c user.name=Claude) zachowane.

POPRAWKA (ustalenie Final Control 1, G1), co zmieniono w .github/workflows/tauri-gpu3d.yml:
- Dodano blok „Variants considered for the goal (at least 10 min of slack)” po linii 48, przed `"on":`.
- (a) podział testów na 2 procesy lub 2 joby: NIE zmierzone, NIE wdrożone. Powód: wybrany wariant przewiduje ok. 15,6 min, zapas ok. 14,4 min względem 30 min (cel: co najmniej 10 min), więc podział nie jest potrzebny do celu. Wartość PRZEWIDYWANA, gdyby był potrzebny: 2 joby, każdy z własną kompilacją z zimnego cache (ok. 399 s) i połową testów (ok. 230 s), dałyby ok. 11,8 min czasu rzeczywistego przy ok. dwukrotnie większym czasie CPU kompilacji. 2 procesy testów w jednym jobie nie były uruchamiane na lavapipe: rust-renderer.yml odnotowuje SIGSEGV dla równoległych testów w jednym procesie, a osobne procesy są niezweryfikowane. Wariant (a) jest kandydatem tylko wtedy, gdy pierwszy przebieg CI na tym kodzie da zapas poniżej 10 min.
- (b) bez debuginfo: część wybranej konfiguracji (CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0); jego efekt sam w sobie nie był mierzony osobno.
- (d) inne tanie opcje: nie zdefiniowano żadnej, pozycja pusta. Wymienianie kolejnych bez pomiaru byłoby domysłem.
- Wartości env, kroki testów, strażnik i timeout bez zmian. Cargo.toml i kod testów bez zmian. Zestaw testów (318) bez zmian, bo zmiana jest tylko komentarzem.

TESTY (po edycji, w worktree, przed commitem; cargo nie uruchamiano, bo zmiana jest wyłącznie komentarzem YAML; CARGO_TARGET_DIR nie utworzono, nic do usunięcia):
- git diff --stat: 1 plik, 15 insertions(+), 0 deletions(-).
- git diff --check (zmiana w worktree, przed commitem): rc 0.
- Kontrola, że poza komentarzami nic się nie zmieniło (git diff -U0, linie dodane/usunięte nie zaczynające się od „#”): 0 linii.
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0, rc 0.
- node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc 0.
- node tools/i18n/check-new-code-en.mjs --base fa22f255a14f12b18d7274d37764c2d2595c98cc: 0 hit(s), 0 warning(s), 35 in-scope added line(s) in 1 file(s) checked, mode=error, rc 0.

BLOKADY:
1. Czas nowej konfiguracji w CI nie jest zmierzony (wymaga pushu, zakazanego w tym temacie). 15,6 min to przewidywanie (zakres 14,8-17,1 min).
2. G1 częściowe: (a) i (d) nie zmierzone; (a) opisany jawnie jako nie użyty z powodu zapasu przewidywanego powyżej 10 min. Pomiar (a) lokalnie wymagałby kompilacji od zera i równoległych procesów lavapipe na współdzielonej maszynie (4 rdzenie), co dawałoby szum pomiaru; nie wykonano.
3. Limit timeout-minutes: 30 do decyzji właściciela (nie zmieniany przez Operatora).
4. Nierozstrzygnięte uwagi Evaluatora r2 (nit, bez wymogu poprawki): zdanie o „tym samym blobie” w komentarzu dotyczy fd892f9/772bb221, nie bazy fa22f255a; lokalny lavapipe to LLVM 20.1.2, runner LLVM 22.1.2. Nie zmieniano w tej rundzie, bo ustalenie Final Control 1 ich nie obejmuje.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator (runda 3) na commicie z polem commit; potem Final Control i integracja przez orkiestrator. Po integracji jeden przebieg CI tauri-gpu3d na nowym kodzie, odczyt czasu przez gh api (tylko odczyt), z liczbą vCPU i wersją lavapipe z logu. Decyzja właściciela o limicie 30 min. Jeśli zapas < 10 min, kandydat: wariant (a).
DEPLOY/PUSH: NIE WYKONANO
