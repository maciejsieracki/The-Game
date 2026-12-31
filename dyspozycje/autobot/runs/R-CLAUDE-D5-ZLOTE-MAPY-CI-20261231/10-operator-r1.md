STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user).
ZMIANY/COMMIT: Brak zmian w kodzie silnika. Commit tylko pliku raportu tej rundy (dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/10-operator-r1.md). Kandydat zmiany (rust-port/engine/Cargo.toml: [profile.test.package.civ-engine] opt-level = 3) zmierzony i ODRZUCONY, bo nie daje mierzalnego skrócenia; patch zachowany poza repo: /tmp/claude-0/s/978716030049/scratchpad/zlote-work/cargo-profile-r0.patch. Plik Cargo.toml przywrócony do HEAD (git status czysty przed commitem raportu).
TESTY:
- Stan wyjściowy worktree (sprzed tej rundy): commit 69b701a2e5 (00-dispatch.md) oraz niezacommitowana zmiana Cargo.toml z poprzedniej, przerwanej próby. Nie zmierzona, więc została zmierzona w tej rundzie i odrzucona.
- K1, czasy PRZED (HEAD ad37b028e5, 3 powtórzenia, --test-threads=1, wall / user):
  - suite_slow, p6_d4_golden_maps_168x120:: (5 przypadków): 175,2 / 173,7 ; 169,0 / 168,6 ; 164,8 / 164,2 s (mediana wall 169,0 s)
  - suite_g06, p6_d4_golden_maps_108x74:: (5 przypadków): 26,3 / 25,5 ; 23,0 / 22,6 ; 23,2 / 23,1 s (mediana 23,2 s)
  - suite_g01, p6_d4_golden_maps:: (6 przypadków): 6,8 / 5,6 ; 4,7 / 4,7 ; 5,2 / 5,2 s (mediana 5,2 s)
- K1, czasy PO (kandydat Cargo.toml, 3 powtórzenia, wall / user):
  - suite_slow: 159,8 / 159,3 ; 159,5 / 158,3 ; 170,1 / 169,0 s (mediana 159,8 s)
  - suite_g06: 22,1 / 22,1 ; 21,0 / 20,6 ; 22,5 / 21,8 s (mediana 22,1 s)
  - suite_g01: 5,5 / 5,5 ; 4,7 / 4,6 ; 5,3 / 5,1 s (mediana 5,3 s)
- Wniosek z pomiaru: różnica mediany suite_slow ok. -5 %, g06 ok. -5 %, g01 ok. +2 %; rozrzut pojedynczych przebiegów (ok. 10 s w suite_slow) jest tego samego rzędu, więc nie jest to dowiedzione skrócenie. Liczby per przypadek nie są podane (libtest nie wypisuje czasu pojedynczego testu bez zbiorczego uruchomienia; zbiorcze czasy grupy są powyżej).
- K2: nie dotyczy, bo nie zmieniono testów ani asercji. Mutacja oczekiwanej wartości nie była wykonywana, bo nie ma zmiany do sprawdzenia.
- K3 (na czystym HEAD, po przywróceniu Cargo.toml):
  - cargo test --locked --test suite_guard: 36 passed, 0 failed
  - cargo fmt --all -- --check: exit 0
  - python3 tests/suites/generate.py --check: OK, grupy i Cargo.toml zgodne z generatorem
  - git diff --check: exit 0
  - clippy nie uruchomiony: brak zmian w kodzie do sprawdzenia; czas rundy nie uzasadniał pełnego przebiegu na niezmienionym kodzie.
- Build: CARGO_TARGET_DIR w worktree/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0. Mierzone na 4 rdzeniach wspólnych z innymi tematami.
BLOKADY: Cel skrócenia nie został osiągnięty żadną zmianą w allowliście. Dalsze skracanie wymagałoby zmiany samego kodu testów lub mapgen (poza allowlistą tematu) albo decyzji właściciela o zmianie progu/zakresu testów; w tej rundzie nie wykonano takiej zmiany.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje pomiary PRZED/PO i decyzję o odrzuceniu kandydata. Jeśli właściciel chce mimo to zachować profil testowy, wymaga to osobnej decyzji (zysk poniżej szumu pomiaru).
DEPLOY/PUSH: NIE WYKONANO
