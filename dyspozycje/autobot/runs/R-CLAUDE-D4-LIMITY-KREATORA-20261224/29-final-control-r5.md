STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224 (poz. 28, runda 5/5)
GOAL: Final Control rundy 5 na stanie 7bb1b65d2bdda0d2cd9b5e1f020bf06445a48f6d (claude-wip/d4-limity-kreatora): rozstrzygnięcie zarzutów 1-4, weryfikacja przeniesienia testu i ponowny pomiar kryteriów końca (K1).

ZMIANY/COMMIT: Brak zmian w kodzie przez FC (świeży worktree /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-LIMITY-KREATORA-20261224-r5 usunięty po przeglądzie; dwie mutacje Rust i jedna frontendowa przywrócone kopią, sha256 zgodne z 7bb1b65).
Zakres rundy 5 (7bb1b65 wobec f36dde5bd, 14 plików): dyspozycje/.../00-dispatch.md i 28-obrona-r5.md (dyspozycje/**); rust-port/engine/tests/bridge_contract.rs (tylko 82 usunięte linie, zero dodanych); rust-port/engine/tests/p6_d4_wizard_limits.rs (nowy, +90); rust-port/engine/tests/suites/README.md i g04..g12.rs (wynik generate.py). Brak zmian w src/, data/, frontend, gra/. Zakres mieści się w allowliście. Wobec b2ef3f45 gałąź zawiera 865 plików z innych, już scalonych wip (poza zakresem tej rundy).
Przeniesienie testu: treść funkcji new_game_limits_request_is_additive_and_lowers_measured_menus jest identyczna z f36dde5bd; jedyna różnica to `use bridge::NewGameLimitsInput;` przeniesiony z ciała funkcji do importów pliku (konieczne po przeniesieniu, bez zmiany asercji).
SHA256 src/domain/new_game_limits.rs w 7bb1b65 = 9dead0faf477248ce751265693dd21cd35a9cacd4670f62333d5280ed233b55e (zgodnie z przywróconym plikiem).

ODPOWIEDZI NA ZARZUTY (rozstrzygnięcie):
1. Zarzut "Brak ustaleń blokujących" — ODDAL (nie wskazuje wady; potwierdzone: wszystkie bramki zielone, patrz TESTY).
2. Wzorzec #[path = "../src/bridge.rs"] — ODDAL, z korektą liczby. Faktycznie 23 pliki tests/*.rs włączają bridge.rs (w tym p6_d4_wizard_limits.rs), czyli 22 inne, nie 14. Odpowiedź obrony (22) jest poprawna. Dodatkowe 35 testów modułu bridge biegnie w suite_g04 (35 #[test] w src/bridge.rs). To wzorzec istniejący, nie wada tej rundy.
3. Ubytek 32 -> 31 #[test] w bridge_contract.rs — ODDAL. Potwierdzone: f36dde5bd ma 32 #[test], 7bb1b65 ma 31; diff to wyłącznie usunięcie (82 deletions). Usunięty test biegnie w suite_g04 (log: p6_d4_wizard_limits::new_game_limits_request_is_additive_and_lowers_measured_menus ... ok). CI uruchamia cargo test --locked --all-targets (rust-engine.yml, linie 101 i 217). bridge_contract: 66 passed. Skrypt tests/bridge_contract.cjs asercji listy handlerów nie dotyka (jej asercja w bridge_contract.rs została).
4. KOD-EN 0 trafień — ODDAL z korektą opisu. Wynik: "new-code-en: 0 hit(s); 28 warning(s)". Warningi NIE dotyczą wyłącznie frontendu: wśród widocznych są także pliki Rust tego tematu (src/domain/new_game_limits.rs:38,112; tests/p6_d4_new_game_limits.rs:162,225,236,248,282,287; tests/p6_d4_wizard_limits.rs:68,71, ten ostatni plik przeniesiony w tej rundzie). Są niebłokujące (tryb error: 0 hit). Zdanie "poza zakresem tej rundy" jest tylko częściowo prawdziwe. Nie wymaga poprawki przed integracją.

PORZĄDKOWE PRZEGLĄDY ZAKRESU:
- git diff --check f36dde5bd..HEAD: czysto (rc 0).
- generate.py --check (rust-port/engine): OK. unittest tests/suites: 7 testów OK.
- Brak #[ignore] dodanych w tym temacie; 4 ignorowane w suite_g04 to p6_d4_civ_capacity (uruchamiane w --release, nie z tej rundy).

TESTY (dokładne wyniki, RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR, usunięty po bramkach):
- cargo test --locked --test suite_g04: 418 passed, 0 failed, 4 ignored. W tym p6_d4_new_game_limits: 8/8 ok; p6_d4_wizard_limits::new_game_limits_request_is_additive_and_lowers_measured_menus ok; moduł bridge (35) ok.
- cargo test --locked --test bridge_contract: 66 passed.
- cargo test --locked --test suite_guard: 7 passed.
- cargo test --locked --test suite_g06 p6_m00_skeleton: 5 passed.
- cargo fmt --check: rc 0.
- cargo clippy --locked --all-targets -- -D warnings: rc 0.
- node tools/i18n/check-new-code-en.mjs --mode error (flagi z dispatchu): 0 hit(s), 28 warning(s), rc 0.
- Frontend (src-tauri/frontend-v2, npm ci wykonane w worktree): npm run check rc 0; npm run typecheck rc 0; node --test wszystkich 86 plików *.test.mjs: 809 testów, 808 pass, 0 fail, 1 skipped.
- Mutacje (każda przywrócona kopią, sprawdzona zgodność sha/cmp):
  M1: SHARE_THRESHOLD 0.90 -> 0.50 (src/domain/new_game_limits.rs:44): CZERWONE, 3 FAILED: d4_limits_table_matches_generator, d4_limits_every_offered_pair_has_margin, p6_d4_wizard_limits::new_game_limits_request_is_additive_and_lowers_measured_menus.
  M2: city_states_max liczy z najmniejszą liczbą cywilizacji zamiast wybranej (pominięta zależność od liczby cywilizacji): CZERWONE, 4 FAILED: d4_limits_every_offered_pair_has_margin, d4_limits_table_matches_generator, d4_limits_value_over_cap_lowers_to_highest_allowed, p6_d4_wizard_limits::new_game_limits_request_is_additive_and_lowers_measured_menus.
  M3: frontend newGameFlow.ts, buildParams: usunięte obniżenie civTypesCount/cityStatesCount do wizardLimits (ostatnia linia obrony): ZIELONE, main.newgame-limits.test.mjs 7/7 pass. Mutant przeżył. Warstwa obniżenia w syncCivTypesOptions (ui) nadal daje poprawną wartość, a test nie ma osobnej asercji na buildParams przy jej braku. Zgodne z uwagą 2 rundy 4 (obrona w głąb bez osobnego testu); nie jest wadą przeniesienia.

KRYTERIA KOŃCA (K1), pomiar na 7bb1b65d2:
| kryterium | pomiar (polecenie i wynik) | wynik |
| K1.1 tabela ze skryptu z CSV; test porównuje i czerwieni przy rozjeździe | generate.py --check: "new-game-limits.json is up to date" rc 0; suite_g04 d4_limits_json_measurement_matches_csv ok, d4_limits_table_matches_generator ok; M1 czerwieni table_matches_generator | spełnione (rozjazd samych danych JSON nie był mutowany osobno) |
| K1.2 reguła w silniku, frontend pyta, most addytywny | suite_g04 p6_d4_wizard_limits ok (brak pola new_game_limits = brak "limits", menu jak w webie); bridge_contract 66 ok; newGameQueries.test.mjs "Rust query provider exposes the wizard limits..." ok; reguła w src/domain/new_game_limits.rs, frontend czyta snapshot (newGameFlow.ts:2305, 2354, 2358) | spełnione |
| K1.3 każda oferowana para (2 rozmiary x 2 typy x lądy) ma share >= 0,90 lub reguły 4 | d4_limits_every_offered_pair_has_margin ok; d4_limits_smallest_pair_always_has_margin ok | spełnione |
| K1.4 Standardowy, Duży, Ogromny, Super Huge, Pangea, Ziemia bez zmian menu | d4_limits_outside_measurement_menu_unchanged ok (Pangea/Ziemia: brak limitu, measured_scope None) | spełnione |
| K1.5 test frontendu na prawdziwym newGameFlow.ts: rozmiar, typ, udział lądu, liczba cyw. obniżają wybór; prefs; buildParams | main.newgame-limits.test.mjs: 7/7 ok (bootMain bundluje src/main.ts przy każdym przebiegu); pełny przebieg 808/809 zielone | spełnione |
| K1.6 harness Chromium: Malenki, wyspy, 20% lądu, skrócone menu | NIE ZMIERZONO w tym przebiegu: run-newgame-rust-path.mjs i run-newgame-current.mjs wymagają --pin-dir (web edb8fb56) i pełnego uruchomienia harnessu; poza zakresem rundy 5. Częściowe pokrycie: test JSDOM "Wyspy: default land 20%, civ cap 4" (main.newgame-limits.test.mjs:116) ok | nie zmierzono (częściowo pokryte testem JSDOM) |
| K1.7 różnice harnessu tylko od limitów, wpisane do expected-newgame-diffs.json z kategorią | expected-newgame-diffs.json nie zmieniony względem b2ef3f45 (diff pusty), brak wpisów limitowych; harness nie uruchomiony, więc brak dowodu, że nie ma nowych różnic | nie zmierzono (stan pliku zgodny z dopiskiem rundy 2) |
| K1.8 >= 3 mutacje czerwienią testy, cofnięte kopią | M1 czerwona (3 FAILED), M2 czerwona (4 FAILED), M3 frontendowa zielona (przeżyła) | niespełnione w pełnym zakresie: 2 z 3 wykazane; trzecia mutacja frontendowa przeżyła (patrz M3) |
| R2 baseKey zawiera nowe pola; test na main.ts | main.newgame-limits.test.mjs zielony (testy zmiany suwaka i typu świata); mutacji klucza nie wykonano | nie zmierzono mutacji klucza |
| R2/R4 bramki: npm run check, typecheck, wszystkie *.test.mjs, fmt, clippy, KOD-EN, suite_guard, p6_m00 | patrz TESTY | spełnione |
| R5 (1) diff wobec f36dde5bd = tylko przeniesienie; (2) nowy test biegnie i mutacja go czerwieni; (3) lista zielonych | patrz ZMIANY/COMMIT i TESTY; M1 czerwieni test przeniesiony | spełnione |

Kryteria niemierzalne w tym przebiegu: K1.6 i K1.7 (harness Chromium wymaga pin-dir web i osobnego uruchomienia poza zakresem rundy 5), mutacja klucza pamięci podręcznej (R2).

BLOKADY: Brak blokad zakończenia przeglądu. Brak ustaleń blokujących. Nie wykonano: harness Chromium (K1.6/K1.7), mutacji klucza cache, trzeciej czerwonej mutacji frontendowej; frontend ma lukę wykrywalności obniżenia w buildParams (M3).

RUNDY: 5/5 (ostatnia runda limitu). Wynik nie wymaga kolejnej rundy kodu.

NASTĘPNY KROK: Orkiestrator może przyjąć 7bb1b65d2 do scalenia/integracji z zachowaniem notatek: (a) luka M3 (obniżenie w buildParams bez testu) jest znana i zaakceptowana w rundzie 4; (b) K1.6/K1.7 nie uruchomione w tym przebiegu; (c) KOD-EN warningi (niebłokujące). Kierownik działu może uruchomić harness newgame z pin-dir przed -fc, jeśli wymaga pełnego K1.6/K1.7. Push, merge i deploy poza zakresem FC.

DEPLOY/PUSH: NIE WYKONANO
