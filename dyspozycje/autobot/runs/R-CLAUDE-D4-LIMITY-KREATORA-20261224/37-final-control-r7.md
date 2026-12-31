# Final Control, runda 7/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: na mapach Malenki i Mały (kontynenty, wyspy) nie da się wybrać ani uruchomić pary "cywilizacje x miasta-państwa" mieszczącej się na mniej niż 90% map; pozostałe rozmiary i typy jak w webie.

## Zarzuty
Brak zarzutów do rozstrzygnięcia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy).

## ZMIANY/COMMIT
Stan f97cfd11a7609f8a669f75d65dd0c9e2f9a2c087, merge-base z origin/rust-port-wip/civ3-claude-20261220 (6910d8b446) = 93e2e77363. 52 pliki, wszystkie w allowliście wraz z dopiskami rund; zero zmian w gra/, ui-params.json, locales, playable*, p6_m00_skeleton.rs, mapgen/mod.rs. Nic nie poprawiałem i nie commitowałem.

## Kryteria końca (pomiar na f97cfd11a7, RUSTUP_TOOLCHAIN=1.100.1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela limitów ze skryptu, test porównuje z CSV | `generate.py --check`: "new-game-limits.json is up to date"; testy `d4_limits_table_matches_generator`, `d4_limits_json_measurement_matches_csv` ok | spełnione |
| K2 reguła w silniku, most addytywny | diff bridge.rs: tylko nowe pole z `serde(default)` i DTO; front tylko przekazuje i stosuje `*Effective`; test `new_game_limits_request_is_additive_and_lowers_measured_menus` ok (bez pola: brak `limits`, menu jak dotąd) | spełnione |
| K3 wszystkie oferowane pary mają share >= 0,90 | `d4_limits_every_offered_pair_has_margin` ok; własna sonda przez most z prawdziwym rosterem (3 epoki, 2 rozmiary, 2 typy, udziały 5..85) i niezależne sprawdzenie w Pythonie z CSV: 835 par, 0 poza zapasem; 279 usuniętych opcji, 0 usuniętych mimo spełniania reguły | spełnione |
| K4 Standardowy+, Pangea, Ziemia bez zmian | ta sama sonda (w tym 4 większe rozmiary): 0 menu różnych od żądania bez limitów; `d4_limits_outside_measurement_menu_unchanged` ok | spełnione |
| K5 front: zmiany i preferencje obniżają wybór, buildParams wysyła obniżoną | `main.newgame-limits.test.mjs` na prawdziwym main.ts i newGameFlow (w komplecie *.test.mjs); mutacja M3 czerwieni 7 testów | spełnione |
| K6 DOM kreatora: skrócone menu Malenki, wyspy, 20% | `run-newgame-rust-path.mjs --pin-dir <edb8fb56>`: exit 0, 33 przypadki, 0 niespełnionych; odczyt DOM: civ ["2","3"] (web 2,3,5), miasta-państwa ["3","4"], domyślna 3, ląd 20% (harness jsdom, silnik zastępczy z tabeli) | spełnione (uwaga 1) |
| K7 harness web vs port bez nowych różnic | `npm run harness:newgame`: exit 0, oczekiwane=133, known_bug=6, nieoczekiwane=0, nieaktualne=0; expected-newgame-diffs.json bez zmian | spełnione |
| K8 co najmniej 3 mutacje czerwienią testy | M1 próg 0,90->0,50: 5 FAIL; M2 miasta-państwa bez zależności od liczby cywilizacji: 4 FAIL; M3 brak obniżenia z preferencji (newGameFlow): 7 FAIL; M4 klucz pamięci bez nowych pól (main.ts): 2 FAIL; pliki przywrócone z kopii, git status czysty | spełnione |
| R2.1 klucz pamięci podręcznej z nowymi polami | main.ts baseKey ma landFractionPercent i civTypesCount; M4 czerwona | spełnione |
| R2.2 limit dla obowiązującego udziału lądu, brak drogi obejścia | testy world-type, fast Dalej, powrót po nieudanym starcie, preferencje: ok | spełnione |
| R2.3 mutacje frontendowe | M3, M4 jak wyżej | spełnione |
| R2.4 KOD-EN 0 trafień | `check-new-code-en.mjs --mode error ...`: 0 hit(s), 28 ostrzeżeń | spełnione (uwaga 3) |
| R2.5 bramki (bez --pelne) | fmt 0; clippy --all-targets -D warnings 0; npm ci 0, npm run check 0, typecheck 0; node --test na 88 plikach: 831 testów, 826 pass, 0 fail, 5 skipped | spełnione |
| R4 moduł w domain/, bez zmian p6_m00_skeleton i mapgen/mod.rs | diff tych plików pusty; testy p6_m00_skeleton ok w pełnym przebiegu | spełnione |
| R5 test przeniesiony bez zmiany, uruchamia się, mutacja go czerwieni | `git diff --stat f36dde5bd 172217e6f0`: tylko bridge_contract.rs (-82), p6_d4_wizard_limits.rs (+90), suites; test ok, M1 i M2 go czerwienią | spełnione |
| R6 plik danych w loaderze i testach, pełne cargo test | `cargo test --locked --no-fail-fast`: exit 0, 53 cele, 5876 passed, 0 failed, 8 ignored; data_compliance (all_30) i data_loader ok; asercje 29->30 wynikają z nowego pliku | spełnione |
| Bramki pozostałe | suites `generate.py --check` OK; suite_guard, p6_m02_new_game, p6_d4_genopts_session ok w pełnym przebiegu; `git diff --check` 0; verify-repin-ui3-copies.test.mjs 25/25 | spełnione |

Kryterium niezmierzone: pełny `bramki-przed-push.mjs --pelne` (dopisek 2026-12-25: wykonuje kierownik po dołączeniu wip; nie jest wymagany do tej oceny).

## Użycia reguły 4 (para bez pomiaru, wynik zastępczy >= 0,90)
- Malenki (4 cyw., 5 m.-p.): tylko brąz i żelazo; kontynenty 40/70/80, wyspy 50-80.
- Mały (5 cyw., 6 m.-p.): tylko brąz i żelazo; kontynenty 30-80, wyspy 40-80.
Pangea i Ziemia: NIE_ZMIERZONO, bez limitu. Najmniejsza para spełnia zapas we wszystkich zmierzonych kombinacjach.

## Uwagi (nie wymagają kolejnej rundy)
1. K6: run-newgame-rust-path to jsdom z silnikiem zastępczym, nie Chromium; dopisek kierownika dopuszcza ten harness. Silnik związany z tabelą własnymi testami i sondą przez most.
2. Integracja: `git merge-tree` z bieżącym wip daje konflikty w rust-port/engine/src/domain/mod.rs (sąsiednie wpisy) i w plikach generowanych tests/suites/{README.md,g04-g12.rs}. Rozwiązać: zachować oba wpisy w mod.rs, przegenerować suites, powtórzyć bramki po scaleniu.
3. rust-port/engine/src/domain/mapgen/params.rs:1225: nowy komunikat `.expect(...)` po polsku ("menu musi miec co najmniej jedna opcje"); narzędzie KOD-EN go nie łapie, dispatch wymaga angielskiego. Ścieżka nieosiągalna, można poprawić przy scalaniu.
4. Runda 7 (limit liczony po menu wszystkich epok): kontynenty 20% Malenki 3 (było 4), Mały 6 (było bez limitu); menu kamienia bez zmian; w brązie i żelazie przy limicie 3 na Malenkiej zostaje jedna opcja. Zgodne z GOAL i K3. 00-dispatch.md nie ma dopisku rundy 7.

BLOKADY: brak
RUNDY: 7/10
NASTĘPNY KROK: integracja przez kierownika/orkiestratora (dołączenie wip, rozwiązanie konfliktów, generate.py, bramki --pelne, -fc).
DEPLOY/PUSH: NIE WYKONANO
