STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru” ma własny kod odmowy w SiegeBattleErrorDto. Runda 6: ustalenia 1-5 Final Control r5, bez zmian kodu.

ZMIANY/COMMIT: baza rundy c25fb1114a819638ac0188dcc4ce6ed1331913ca (gałąź claude-wip/d6-zajecie-miasta). Zmienione wyłącznie pliki w katalogu runs tematu:
- 16-obrona-r2.md: tabela K1, nowe wiersze 21-25; uwaga o rejestrze; sprostowanie wiersza 18 (c);
- 22-operator-r4.md i 28-obrona-r5.md: sprostowanie bramek i stanu wpisów D6-106/D6-108;
- 27-evaluator-r5.md i 29-final-control-r5.md: dodane do repo bez zmian;
- 30-operator-r6.md: ten raport.
SHA commita tej rundy jest w polu commit wyniku (plik nie może zawierać własnego SHA). Brak zmian w gra/, rust-port/, src-tauri/, locales/, tools/.

ODPOWIEDZI NA USTALENIA:
1. Bramki w raportach 22 i 28: dopisano sprostowanie. `cargo test --features gpu3d --lib siege_tests`: 49 passed / 4 failed / 4 ignored; na bazie 3b5257c767: 48 passed / 4 failed. Cztery niezaliczone testy wgpu (panika Validation Error, środowisko bez GPU) są te same na bazie, więc nie są regresją. src-tauri `cargo clippy --lib -- -D warnings` na c25fb1114a: EXIT 0. Liczby te pochodzą z pomiaru Final Control r5; w tej rundzie gpu3d i clippy src-tauri nie były uruchamiane ponownie. Bramek pełnych nie nazywam zielonymi.
2a. D6-106 i D6-108: pozycje są już w rejestrze na origin/rust-port-wip/civ3-claude-20261220 (odczytany lokalny ref dbc15165dc; D6-106 dopisana w 58adcf5e2e) w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md: „106. ZAJECIE-MIASTA-LUKI” (seedCityOwnerDefaults, applyLiveSafeRationForCity, inGarnizon) i „108. MIASTO-FLAGA-PANSTWA-STAN” (startCityState). Kopia pliku na gałęzi tematu ich nie zawiera (stąd wynik Final Control). Nie scalałem wip i nie zmieniałem rejestru (poza allowlistą).
2b. Pięć kroków z NOT_APPLIED_ALWAYS (city_capture_apply.rs) wpisano do tabeli K1 jako luki z odwołaniem do decyzji D-ZMA-4 (dyspozycje/autobot/runs/R-RUSTPORT-P6-ZDOBYCIE-MIASTA-A-Q1/01-operator-r1.md, która wymienia wszystkie pięć):
   - foundedByOwner (web post-battle-map.ts:587): D-ZMA-4; w rejestrze D6 nie ma pozycji, która wymienia to pole. Dział może chcieć ją dopisać.
   - rebelState (post-battle-map.ts:589): D-ZMA-4; temat pokrewny D6-30.
   - onCityCapturedCulture (post-battle-map.ts:592): D-ZMA-4; temat pokrewny D6-48, której opis nie wymienia tego kroku.
   - triggerRebelProtectionWarConsequence (main.ts:36090): D-ZMA-4; temat pokrewny D6-30.
   - syncCityGarnizon (main.ts:36219): D-ZMA-4; temat pokrewny D6-74.
3. Pozostałe bramki wykonane (wyniki niżej).
4. Nazwa testu city_without_wall_is_refused_before_battle_with_own_code: zrobione w c25fb1114a, bez dalszej pracy.
5. Uwagi bez blokady (oddalone, odnotowane):
   - gpu3d: poza dwoma przypadkami z dopisku r3 commit dodał funkcję testową no_defenders_with_a_catapult_takes_the_city_without_battle (pin main.ts:36830-36834); przechodzi wg pomiaru Final Control r5.
   - Powiadomienie UI po zdobyciu bez bitwy nie ma wierszy (rows: []) i nie odświeża mapy: luka D2-53.
   - Teksty storm-no-defenders (pl, en) zmienione zgodnie z dopiskiem r3.

TESTY (na c25fb1114a; commit tej rundy zmienia tylko pliki .md w runs; toolchain 1.100.1, CARGO_TARGET_DIR=<worktree>/.target, CARGO_INCREMENTAL=0, debug=0, CARGO_BUILD_JOBS=2; .target usunięty; maszyna współdzielona, obciążenie ok. 10; logi w /tmp/claude-0/s/681008379446/scratchpad/d6-gates-r6/):
- `python3 rust-port/engine/tests/suites/generate.py --check`: EXIT 0.
- `npm run harness -- --pin-dir <gra/src i gra/data z edb8fb56>`: EXIT 1; modułów 15, przypadków 3861, różnic 6 (minimapHud.ts 2, mapLoadingOverlay.ts 2, saveLoadDialog.ts 2). Temat nie zmienia tych modułów (diff frontu to cztery pliki w src/controller). Evaluator r5 uzyskał różnic=6 także na bazie 3b5257c767; w tej rundzie bazy nie mierzyłem. To nie jest wynik zielony.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): EXIT 0.
- `cargo test --locked --no-fail-fast` (rust-port/engine, pełny): EXIT 0; 5918 passed, 0 failed, 8 ignored (5153 s).
- `cargo test --locked` (rust-port/client): EXIT 0; 293 passed, 0 failed, 0 ignored.
- `node tools/bramki-przed-push.mjs --base 3b5257c767` (bez --pelne): EXIT 0. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy, engine-inputs-clippy. Czerwone: brak. Nie uruchomione przez ten skrypt: gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, i18n-testy, src-tauri-clippy i części tylko CI. Skrypt sam zaznacza: to nie jest zielony zestaw pełny.
- Z pozycji nieuruchomionych: engine-clippy, engine-testy i client-testy zmierzone osobno wyżej. frontend-v2-testy-node, bridge-contract-cjs, client-clippy, i18n-testy: ostatni pomiar w r4 (--pelne, zielone), w r6 nie powtarzane.
- Po commicie tej rundy: `node tools/i18n/check-new-code-en.mjs --mode error --base 3b5257c767`: EXIT 0, 0 trafień, 2 znane ostrzeżenia nieblokujące (cityAttack.test.mjs:337, :436); `git diff --check` dla rundy i dla tematu (bez dyspozycje/): EXIT 0.
- Weryfikacja w przeglądarce: NIE WYKONANO (zakaz uruchamiania natywnej aplikacji Tauri).

BLOKADY:
- gpu3d: 4 testy wgpu niezaliczone w środowisku bez GPU (tak samo na bazie); bramka --pelne nie jest zielona.
- Harness DOM: 6 różnic w trzech modułach nietkniętych przez temat.
- Luki K1: D6-106, D6-108, D2-53, D6-30 oraz D-ZMA-4 (wiersze 21-25).

RUNDY: 6/10.
NASTĘPNY KROK: Final Control na commicie tej rundy, potem integracja przez orkiestratora (przy scaleniu wip wejdą pozycje D6-106 i D6-108 z rejestru). Nie READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
