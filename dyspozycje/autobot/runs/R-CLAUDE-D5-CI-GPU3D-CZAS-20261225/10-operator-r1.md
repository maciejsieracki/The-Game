STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: job(y) gpu3d w CI kończą się z co najmniej 10 min zapasu do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach).
ZMIANY/COMMIT: .github/workflows/tauri-gpu3d.yml (allowlista). Zmiany: w `env` joba dodane CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1 (bez zmian Cargo.toml); nagłówkowy blok „Czas” przepisany po angielsku na pomiar i przewidywanie; timeout-minutes 30 bez zmian; kroki, strażnik i wyzwalacze bez zmian. Dodany plik: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-CZAS-20261225/10-operator-r1.md. Nie dotknięto src-tauri/, rust-port/, gra/, tools/. Commit: patrz pole commit (SHA w StructuredOutput).

POMIAR PRZED (CI, gh api, tylko odczyt):
- 51666097318: job 21:02:01 -> 21:28:31 = 26,5 min; checkout 39 s, apt 25 s, Rust 8 s, krok testów 1512 s (kompilacja 373 s + testy 1139 s; zgodne z 00-dispatch.md).
- 51664312003: job 20:50:16 -> 21:16:57 = 26,7 min; krok testów 1494 s.
- Zapas przed zmianą: ok. 3,5 min (limit 30 min). Cel (zapas >= 10 min) wymaga job <= 20 min, czyli zejścia o ok. 6,5 min.
- Nie ma user-time w API CI; user time tylko lokalnie.

POMIAR LOKALNY (4 rdzenie, inne tematy w tle, load 1,5-5,3; CARGO_BUILD_JOBS=2; toolchain 1.100.1; cold build; testy seryjne --test-threads=1; REQUIRE_GPU=1; real / user):
- E0 (debuginfo off, opt-level domyślny, jak prescribe dispatch): build 294 s / 519 s; testy 995 s / 1001 s; wynik 308 passed, 10 ignored, exit 0.
- E1 (debuginfo off, CARGO_PROFILE_TEST_OPT_LEVEL=1): build 403 s / 720 s; testy 448 s / 500 s (run 1), 356 s / 357 s (run 2), 383 s / 382 s (run 3); każdy run: 308 passed, 10 ignored, exit 0.
- G4 (stabilność): 3 z 3 przebiegi E1 zielone; w każdym logu: 1 linia `e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)"`, `new_game_move_end_turn_frames ... ok`, 0 SKIPPED, 0 FAILED, `test result: ok.` (logi: scratchpad gpu3d-czas, E1-test.log, E1-r2-test.log, E1-r3-test.log).
- G2 (zestaw testów): `cargo test -- --list` przed (binarki E0) i po (E1): pliki posortowane, cmp identyczne (322 linie, 318 testów). Brak #[ignore] dodanych, brak osłabień; REQUIRE_GPU=1 zostaje. Jednorazowe porównanie wyników float: wszystkie testy przechodzą przy opt-level 1 (308/308 jak przy opt-level 0).
- Wnioski lokalne: krok testów spada ok. 2,2x (995 s -> 356-448 s); kompilacja rośnie ok. 37% (294 s -> 403 s), bo zależności kompilują się z opt-level 1. Netto lokalnie: 1289 s -> 806-851 s.

WARIANTY G1 (co zmierzono, co nie):
- (c) poziom optymalizacji testów przez env: ZMIERZONE (E1 vs E0), wybrane.
- (b) bez debuginfo: w dispatchu lokalnie wymuszone dla każdego przebiegu, więc czystego porównania z debuginfo=2 na tej maszynie NIE zrobiono (bez pomiaru z debuginfo; wynik (b) to założenie, nie pomiar). Konfiguracja CI już dodaje CARGO_PROFILE_TEST_DEBUG=0 jak rust-engine.yml.
- (a) podział testów na 2 procesy/joby: NIE zmierzone. Obserwacja: user ~= real w krokach testów (356/357 s, 382/382 s), czyli krok testów wykorzystuje ok. 1 rdzeń z 4. To kandydat na dalszy zapas, jeśli przewidywanie CI okaże się za optymistyczne; w tej rundzie nie wdrożono (dispatch: dzielić tylko, gdy reszta nie wystarcza).
- (d) inne tanie (np. CARGO_BUILD_JOBS=4, linker, cache): NIE zmierzone; CARGO_BUILD_JOBS=4 nie wprowadzono (runner 4 vCPU i limit pamięci, nie zbadano).
- CI-odczyt wariantów: NIEMOŻLIWY bez przebiegu CI na nowym kodzie (zakaz pushu). Tylko istniejące przebiegi (powyżej) zostały odczytane z CI.

PRZEWIDYWANY CZAS CI PO ZMIANIE (PREDICTED, nie zmierzony w CI):
- Metoda A (proporcja całego joba): 1592 s x (851/1289) = ok. 1051 s = 17,5 min.
- Metoda B (składanie kroków): narzut ok. 73 s + kompilacja 403 s x (373/294) = ok. 511 s + testy 448 s x (1139/995) = ok. 513 s => ok. 1097 s = 18,3 min.
- Założenie obu metod: CI skaluje się jak lokalny pomiar (runner nie jest zmierzony). Rozrzut lokalny ok. +-10% (obciążenie innymi tematami).
- Przewidywany zapas: ok. 11,5-12,5 min względem limitu 30 min (cel >= 10 min spełniony warunkowo, do potwierdzenia przebiegiem CI).

TESTY (G6):
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- git diff --check: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0, rc 0.
- node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc 0.
- KOD-EN (node tools/i18n/check-new-code-en.mjs --base fa22f255a14f12b18d7274d37764c2d2595c98cc): przed commitem rc 0, ale 0 linii w zakresie (zmiana nie była jeszcze w commicie); po commicie (2 commity własne): 0 hit(s), 0 warning(s), 16 linii w zakresie w 1 pliku, mode=error, rc 0; git diff --check fa22f255a..HEAD rc 0.
- tools/bramki-przed-push.map.json: bez zmian (wpis tauri-gpu3d.yml tylko CI; test map przechodzi w node --test).

BLOKADY:
1. Czas w CI nie jest zmierzony dla nowej konfiguracji: wymaga pushu i przebiegu CI (zakazane dla Operatora). Wynik 18 min to przewidywanie.
2. Warianty (a) i (d) oraz izolowany pomiar (b) niezmierzone (patrz wyżej).
3. Rozjazd w starym nagłówku workflow: poprzedni blok podawał testy 121 passed; lokalnie zestaw to 308 passed + 10 ignored (lista identyczna przed/po). Stary blok usunięty, nowy podaje aktualne liczby.
4. Test step w CI (1139 s testów) nie zgadza się z sumą 1512 s bez kompilacji, o ile liczyć kompilację 373 s; zgodne: 373 + 1139 = 1512 s. Brak sprzeczności.
5. Dysk: w chwili pomiaru 20 GB wolne; target E0/E1 usunięty po bramkach.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator: sprawdzić diff workflow (env i blok czasu, języka komentarzy KOD-EN), powtórzyć G2 (lista) i G4 wg logów. Final Control: decyzja o zapasie 10 min w świetle przewidywania. Po integracji: jeden przebieg CI tauri-gpu3d na nowym kodzie, odczyt czasu przez gh api (do odnotowania w raporcie integracji); jeśli zapas < 10 min, kandydat: wariant (a) podziału na 2 procesy.
DEPLOY/PUSH: NIE WYKONANO
