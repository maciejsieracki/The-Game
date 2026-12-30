STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika = pin web 07d2fbd72 (units.json bajt-w-bajt; wektory zależne od jednostek z generatorów uruchomionych na pinie; test p6_repin_jednostki zielony na danych z pinu).
RUNDY: 3/5 (Operator, Haiku 5.5). Baza tej rundy: a9f91ea51 (gałąź claude-wip/d6-repin-jednostki). Worktree: /tmp/claude-0/s/681008379446/scratchpad/d6-repin.

## ZMIANY/COMMIT
- 783475eaf: merge FETCH_HEAD = rust-port-wip/civ3-claude-20261220 @ 4061c3ebe (DOPISEK pkt 5 i 8, świeży wip). Jedyny konflikt: rust-port/engine/tests/suites/README.md, rozwiązany przez `python3 tests/suites/generate.py` (zapisano 5 plików, grup: 12); `generate.py --check`: OK. Gra/ bez zmian.
- Commit wektorów i raportu: SHA w polu `commit` raportu strukturalnego (ostatni commit gałęzi). Zakres tego commita: 3 pliki wektorów (poniżej), dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/18-operator-r3.md, katalog r3-skrypty/ (cmp_ignore_pin.py, units-mixed-wariant.py).
- Zmienione wektory (rust-port/engine/tests/):
  - p6_adv_q5_vectors/q5.json: 1 linia, pole `pin` i wartości z generatora na pinie (228 różnic wartości względem poprzedniego pliku, pole pin ignorowane; wszystkie z Konnica i Jeździec chiński, patrz KONTROLA poniżej).
  - p6_adv_q6_vectors/q6.json: 71 różnic wartości, j.w.
  - p6_empirefood_vectors/empirefood.json: 1194 różnic wartości, j.w.
  - p6_adv_q5_vectors/unit_table_0..5.json: bajt-w-bajt jak wcześniej w repo (PIN == zastane), NIE podmieniane.
  - Brak zmian w plikach .rs testów, asercjach, wzorach i formułach w tej rundzie.
- Pole `pin` w trzech plikach: było f873221eeb497dc8351716f4dd882fd5506731af, jest 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e (hybrid2, patrz BLOKADY 1).

## PUNKTY DOPISKU RUNDY 3
1. Skrypt regen-ekonomia-r3.sh uruchomiony z SCRATCH=/tmp/claude-0/s/681008379446/scratchpad/d6-r3-scratch (poza repo) i ESB=.../scratchpad/esb/node_modules/esbuild/lib/main.js. Drzewo hybrid2 zgodne z 1ec5ddd3b60807e9b8f43d2100d4265aaeb22759 (skrypt sprawdza i nie przerwał). Wyniki: vec2/KONTROLA i vec2/PIN.
   KONTROLA (jednostki sprzed repinu) == zastane pliki: q5, q6, empirefood różnią się WYŁĄCZNIE polem `pin` (porównanie JSON bez klucza pin: 0 różnic dla każdego z trzech; unit_table_0..5 bajt-w-bajt). Kontrola ZALICZONA.
2. Podmiana wykonana wynikiem PIN, bez ręcznej edycji (cp z vec2/PIN). unit_table_* porównane: identyczne, nie podmieniano.
3. Dowód pochodzenia różnic (metoda wariantu mieszanego): units.json = baza 180c08305 z podmienionymi TYLKO wierszami 8 „Konnica” i 14 „Jeździec chiński” z 07d2fbd72 (Epoka Brąz→Żelazo, Tech Jeździectwo→Sztuka wojenna; oba wiersze są w tabeli K1). Wariant mieszany daje PLIKI BAJT-W-BAJT RÓWNE wynikowi PIN dla q5, q6 i empirefood (cmp: identyczne; porównanie bez pin: 0 różnic). Czyli 100% różnic PIN względem KONTROLI pochodzi z tych dwóch jednostek. Pozostałe 49 wierszy różniących baza→pin (fieldPower, Zastąp specjalnie, Top3, opisy, Tech innych jednostek) nie zmienia tych trzech wektorów.
   Uwaga do K1: tabela K1 z rundy 1 była liczona od 97671f26; różnica baza wektorów 180c08305 → 07d2fbd72 to 51 wierszy (2 z wpływem na wektory, 49 bez wpływu na te wektory). Lista z rundy 2 (q3) dała ten sam wynik: tylko Konnica i Jeździec chiński.
4. Cztery czerwone testy po podmianie: zielone, bez zmiany asercji i wzorów:
   - p6_adv_q5_tick::whole_advance_city_economy_matches_running_web ok
   - p6_adv_q5_tick::zloto_resolver_is_snapshot_before_drain_z_q4_3 ok
   - p6_adv_q6_wire::game_economy_wiring_matches_running_web ok
   - p6_empirefood_e2e::empire_food_block_matches_running_web ok
   (oraz ich kontrole negatywne: p6_adv_q6_wire::negative_control_changed_inputs_diverge_from_web, p6_empirefood_e2e::negative_control_changed_food_inputs_diverge_from_web: ok)
5. Świeży wip: git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220 → FETCH_HEAD = 4061c3ebe (zawiera a1e5c34ac: sprawdzone `merge-base --is-ancestor`). Merge z konfliktem tylko w suites/README.md (pkt 4 wyżej, sekcja ZMIANY). Po merge jeden pełny `cargo test --locked --no-fail-fast`, patrz TESTY.
6. Różnice pinów niepochodzące z jednostek (econ-params, rzeki, magazyn, utrzymanie surowców, huta) NIE ruszane (D6-67 i dalsze). Błąd E0716 na 1.88 przy `--tests` (tests/p6_forced_war_g2.rs, suite_g05) zastany, poza CI; nie sprawdzany ponownie w tej rundzie po merge (poza msrv.yml).

## TESTY
- Generator suites: `python3 tests/suites/generate.py --check` → OK (grupy i blok Cargo.toml zgodne).
- Cztery czerwone testy (cargo test --locked --test suite_g04 --test suite_g05, filtr): 4 + 2 passed, 0 failed (przed podmianą: czerwone; patrz runda 2).
- Pełny `cargo test --locked --no-fail-fast`, toolchain domyślny 1.97.0, RAZ po zmianach: 52 binarki, passed 5608, failed 0, ignored 8, exit 0. W tym: p6_repin_jednostki 5/5 ok (pin_falanga_combat_stats_match_web_pin, pin_field_power_cache_matches_pin_values, pin_field_power_formula_matches_cache, pin_horse_units_moved_to_iron_era, units_count_is_pin_count); tauri_shell_wires_the_same_command_and_event_contract ok.
- `cargo clippy --locked --all-targets -- -D warnings` (1.97.0): exit 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: exit 0. Testy na 1.100.1 w tej rundzie NIE uruchamiane (tylko clippy).
- `cargo fmt --check`: exit 0.
- MSRV 1.88 (msrv.yml): `cargo +1.88.0 check --locked` exit 0; `--test bridge_contract` exit 0; `--test suite_g09` exit 0.
- `git diff --check`: exit 0.
- `node tools/bramki-przed-push.mjs --cel-cargo <.target>` (przed instalacją narzędzi: exit 2, niesprawdzone actionlint/apt-install-test/frontend-v2-typecheck; po instalacji): exit 0. Zielone: bramki-testy, git-diff-check, i18n-kod-en, actionlint, cargo-locked, apt-install-test, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy. Czerwone: brak. Nieuruchomione (długie / tylko CI): bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy; workflow tylko CI: bridge-contract.yml, frontend-v2.yml, rust-engine.yml, rust-renderer.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml (poza check 1.88 wyżej), tauri-windows-check.yml. Skrypt sam zwraca WYNIK: NIEPEŁNY dla pełnego zestawu; engine-testy i engine-clippy wykonane ręcznie jak wyżej.
- Narzędzia zainstalowane w sandboxie tej sesji, nie w repo: shellcheck (apt), actionlint v1.7.7 (go install), `npm ci` w src-tauri/frontend-v2 własnego worktree (katalog gitignored).
- Katalog .target usunięty po bramkach (rm -rf). Worktree nie usunięty.

## KRYTERIA (stan po rundzie 3)
- K1 (tabela różnic stara → pin): SPEŁNIONE (runda 1; w tej rundzie bez zmian).
- K2 (units.json == pin bajt w bajt): SPEŁNIONE; ponownie sprawdzone cmp po merge (git show 07d2fbd72:gra/data/units.json | cmp - rust-port/engine/data/units.json).
- K3 (derived zależne od jednostek z pinu, opisane): SPEŁNIONE dla 4 plików (runda 1); bez zmian w tej rundzie.
- K4 (wektory z generatora na pinie; lista z powodami; niewykonalne zgłoszone): SPEŁNIONE Z ZASTRZEŻENIEM (pin 9d8d4d7a9, BLOKADY 1). Zregenerowane: purchase-vectors, unit_price.json, p6_1d (runda 1); q3 (runda 2); q5, q6, empirefood (runda 3). Lista zmienionych wartości z powodem: wyłącznie Konnica i Jeździec chiński (K1). Brak ręcznej edycji.
- K5 (test statystyk Falangi i fieldPower z pinu; czerwony na bazie): SPEŁNIONE; zielony na danych z pinu (1.97.0 pełny run, 5/5).
- K6 (komentarze o starym pinie): SPEŁNIONE (runda 1); bez zmian.

## BLOKADY / UWAGI DLA EVALUATORA
1. Pin f873221ee nie jest osiągalny w klonie (rundy 2). Drzewo hybrid2 odtworzone co do bajtu (1ec5ddd3…, sprawdzone w skrypcie), commit hybrid2 został utworzony lokalnie z ustalonymi datami: 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e. Ten obiekt istnieje tylko w tym klonie, NIE jest na remote. Pole `pin` w q5/q6/empirefood wskazuje na 9d8d4d7a9; w innym klonie etykieta nie zostanie rozwiązana. Wektory są jednak zweryfikowane kontrolą (KONTROLA == zastane pliki, poza polem pin). Decyzja dla Final Control: czy akceptujemy etykietę lokalnego hybrid2 (zalecane: tak, z adnotacją w raporcie), czy wymagamy osiągalnego commita.
2. Różnice pinów niepochodzące z jednostek (rzeki, econ-params, magazyn, utrzymanie, huta): poza tematem, do osobnych pozycji (D6-67 i dalsze). Q3 (c) z rundy 2 pokazuje 8126 różnic tego typu, nie ruszane.
3. Generator empirefood/q6 nie przechodzi na 07d2fbd72 z web-bundle (builtByCity), zastany problem; nie dotyczy podmiany wykonanej tutaj (wynik PIN wygenerowany na hybrid2).
4. Testy na 1.100.1 nie uruchamiane w tej rundzie (tylko clippy); pełny zestaw bramek CI (długie i tylko-CI) nie uruchomiony lokalnie.
5. Gałąź zawiera wip 4061c3ebe; zamierzony merge do wip nie wykonany (zakaz).

## WERYFIKACJA WARIANTU MIESZANEGO (skrypty)
Zapisane w r3-skrypty/: units-mixed-wariant.py (budowa pliku mieszanego z dwóch units.json) i cmp_ignore_pin.py (porównanie JSON z pominięciem klucza pin, wypisuje różnice ścieżkami). Pliki pośrednie (units-180.json, units-pin.json, wyniki KONTROLA/PIN/MIX) pozostają poza repo w SCRATCH=/tmp/claude-0/s/681008379446/scratchpad/d6-r3-scratch.

## NASTĘPNY KROK
Evaluator (ta sama runda 3, ID tematu): zweryfikować wariant mieszany (MIX == PIN, bajt-w-bajt, trzy wektory), kontrolę KONTROLA == zastane (bez pin), listę czterech testów, wynik pełnego cargo test (52/5608/0), bramki (exit 0 szybkie, długie CI) i decyzję co do etykiety pin 9d8d4d7a9 (BLOKADY 1). Potem Final Control. Integracja i READY_FOR_DEPLOY: nie w tej roli.

## DEPLOY/PUSH
NIE WYKONANO
