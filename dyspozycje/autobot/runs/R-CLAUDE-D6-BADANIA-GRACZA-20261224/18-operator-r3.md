# Operator r3: R-CLAUDE-D6-BADANIA-GRACZA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6)
GOAL: Gracz przez komendy silnika wybiera cel badań i układa plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72): zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia i przetrwa zapis i odczyt.
ZMIANY/COMMIT:
- Baza rundy: 77e15be2f (Final Control r2). Przed moim commitem na gałęzi pojawił się commit c9c00a417 („Dispatch D6-75: rozstrzygnięcie F1”), który dopisuje do 00-dispatch.md rozstrzygnięcie F1 (patrz niżej).
- Commit kodu: fb9d2281d. Zmienione pliki (oba w allowliście): `rust-port/engine/src/domain/playable.rs` (advance_turn: ścieżka błędu kroku człowieka; test `failed_human_step_rolls_back_the_whole_turn`), `rust-port/engine/src/domain/player_research.rs` (F3 w nagłówku; seam testowy `FORCE_STEP_ERROR`; luki K9 w nagłówku).
- Commit końcowy (nagłówek `player_research.rs` z liniami pinu dla D6-36 i D6-17 oraz ten raport): SHA w polu `commit` wyniku. Nie zmieniano `gra/`, `ai_turn_exec.rs`, `tests/suites/**`, `WERSJE.md`, plików poza allowlistą. Nie dodano `17-final-control-r2.md` (nieśledzony plik Final Control, poza zakresem Operatora).

ROZSTRZYGNIĘCIA ZARZUTÓW R2 (ustalenia Final Control 17-final-control-r2.md):

- F1 (`ai_turn_exec.rs` poza allowlistą): w tej rundzie nie zmieniano pliku. Na gałęzi jest commit c9c00a417 z dopiskiem do 00-dispatch.md: „allowlista rozszerzona o `rust-port/engine/src/domain/ai_turn_exec.rs`, tylko w zakresie podziału fazy AI wokół kroku badań człowieka”, zapisany jako sprawa techniczna działu. Mój dispatch z zadania mówił „do decyzji właściciela”. Nie mogę zweryfikować tej decyzji samodzielnie; Evaluator i Final Control mają ją potwierdzić wobec 00-dispatch.md. Zmiana 27 linii w `ai_turn_exec.rs` (`run_ai_phase_research`, `run_ai_phase_after_research`, podział `run_phase_with` na `run_phase_body`) pozostaje w historii bez zmian.
- F2 (ścieżka błędu kroku człowieka): NAPRAWIONO. Przy `Err` z `run_turn_step` (playable.rs, faza AI) przywracany jest ten sam zestaw migawek co przy niekompletnej kolejce faz: kolejka faz, wojna, ekonomia, `stores` (całość z migawki przed krokiem AI, bo krok AI zapisuje `stores.ai_research_current_by_owner`), koniec gry, flaga, `player_ever_owned_city`, jednostki, miasta, `city_prod_by_city`, mapa, `hex_clearing`. Komentarz w kodzie opisuje to, co faktycznie się dzieje: fazy przed krokiem (Diplomacy, tick wycinek i oblężenia w Economy) już zmieniły te pola.
  - Test: `research_turn_tests::failed_human_step_rolls_back_the_whole_turn`. Wymusza błąd kroku (seam `FORCE_STEP_ERROR`, tylko `cfg(test)`, thread-local), wstawia wycinkę w toku (`turns_left: 3`), wywołuje `advance_turn` i sprawdza: błąd `HumanResearch`, `turn` bez zmian, `hex_clearing` równe migawce, cały `PlayableState` równy migawce, zbadana technologia nieobecna.
  - Weryfikacja, że test łapie błąd: po tymczasowym usunięciu dopisanych przywróceń (osiem linii, w tym koniec gry) test pada (`turns_left` 2 zamiast 3). Plik przywrócono do wersji poprawionej (porównanie bajt w bajt) i dopiero potem uruchomiono bramki.
  - Seam testowy wybrano świadomie: w danych gry nie ma osiągalnego błędu kroku, a błąd trudności (`replace_difficulty_of`) trafia wcześniej w `human_resource_cap` fazy Economy, gdy wycinka jest w toku. Seam działa tylko w buildzie testowym.
- F3 (nazwa funkcji w tabeli K1): NAPRAWIONO. Wiersz „start of a new game” wskazuje `doStartGame` main.ts:44904, z wywołaniem `grantTechEpokWczesniejszych` w main.ts:44933 i resetami main.ts:44935-44936 (sprawdzone na pinie 07d2fbd72).
- K9 (lista luk w nagłówku modułu): NAPRAWIONO w zakresie, który da się zweryfikować. Nagłówek podaje teraz linie pinu dla D6-36 (playerState.ts:444-445, main.ts:39016, main.ts:39023-39057), dla D6-17 (wspólne źródło `city_economy_science`, web `aiEcon.nauka` main.ts:38956 i :38983), dodaje D6-50 (main.ts:39023 i :39057) i ekrany D3 (`selectPlayerResearchSlug` main.ts:8578, `buildResearchPlanSnapshot` main.ts:8615). Wszystkie linie sprawdzone na pinie. Pełna lista K9 z r2 (14-operator-r2.md) bez zmian.
- Uwagi U1-U4 z Final Control: bez zmian (zgodnie z ich treścią nie wymagają poprawki).
- Zarzuty z obrony r2: bez zmian w tej rundzie.

KRYTERIA K (stan po rundzie 3):
- K1: spełnione po poprawce F3 (linie sprawdzone na pinie w r2 i ponownie tutaj dla nazwy `doStartGame`).
- K2-K6, K8: bez zmian w kodzie poza opisanym; testy zielone w pełnym biegu silnika (patrz TESTY).
- K7: spełnione także dla ścieżki błędu kroku człowieka (F2).
- K9: lista zaktualizowana w nagłówku (patrz wyżej).

TESTY (wszystko na fb9d2281d, z wyjątkiem komentarza w nagłówku z commita końcowego):
- `cargo +1.100.1 test --locked --lib research_turn_tests`: 4 passed (w tym nowy test).
- `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/engine, pełny bieg, po zmianach): wszystkie binaria EXIT 0; suma z 53 wyników: 5833 passed, 0 failed, 8 ignored. Lib: 273 passed (w r2: 272, +1 nowy test).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): EXIT 0.
- `cargo +1.100.1 fmt --check` (rust-port/engine): EXIT 0 (sprawdzone także po edycji nagłówka).
- `cargo +1.88.0 check --locked --lib` (rust-port/engine): EXIT 0.
- `cargo +1.100.1 test --locked` (rust-port/client): EXIT 0, bez failed.
- Nie uruchomiono w tej rundzie: `cargo +1.88.0 check --all-targets` (MSRV, CI), src-tauri (clippy i check uruchomione w r2; zmiana dotyczy wyłącznie wnętrza silnika, bez zmian API publicznego), `cargo +1.97.0` (nie jest wymagane przez dispatch, punkt 8).
- `python3 tests/suites/generate.py --check` (w rust-port/engine): OK. `python3 -m unittest tests/suites/test_generate.py`: 7 testów OK.
- `git diff --check`: OK.
- `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --mode error`: 0 blokad, 38 ostrzeżeń (w r2 było 36). Dwa nowe, nieblokujące: identyfikator tematu `R-CLAUDE-D6-BADANIA-GRACZA-20261224` w komentarzu nowej linii (playable.rs:2978) i istniejące pole `gracz_kiedys_mial_miasto` w nowej linii przywracania (playable.rs:2988). Pozostałe to ostrzeżenia z wcześniejszych rund.
- `node tools/bramki-przed-push.mjs --base e5fad4d3f` na fb9d2281d: zielone git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy. Nie uruchomiono (długie, według skryptu): bridge-contract-cjs, engine-clippy i engine-testy (wykonane ręcznie powyżej), client-testy i client-clippy (client-testy wykonane ręcznie powyżej), src-tauri-clippy; tylko CI: rust-engine.yml (job Windows), tauri-gpu3d.yml, msrv.yml, tauri-windows-check.yml. Bramki frontendu nie były potrzebne (brak zmian w src-tauri/frontend-v2 ani locales). Wynik skryptu NIE jest pełnym zielonym zestawem.
- Po commicie końcowym zmieniono tylko komentarze w nagłówku `player_research.rs`: fmt i i18n sprawdzone ponownie, bramki cargo nie powtarzano.
- Katalog `.target` (CARGO_TARGET_DIR) usunięto po bramkach. Logi testów nie są w repo.

BLOKADY: brak blokad tematu. Ograniczenia (jawne):
- Jeden człowiek (`HUMAN_OWNER_ID` = 1, turn_war_inputs.rs:82): zgodnie z decyzją działu i jawnym ograniczeniem w nagłówku.
- Dochód nauki gracza = 0 do D6-17; „tury do końca” bez wartości, jak web.
- Luki K9 poza zakresem tematu: D6-36 (era i mnożnik), D6-50 (wpisy kroniki), D3 (UI planu), dane tech.json (opisowe różnice, D6-12 i D6-62).
- Poza zakresem tej rundy, zauważone w kodzie (istniały wcześniej, nie zmieniano): ścieżka niekompletnej kolejki faz w `advance_turn` nie cofa `phase_queue` ani `war` i nie cofa `stores.ai_research_current_by_owner`; ścieżki błędu fazy Diplomacy i Economy (tick wycinek) cofają tylko kolejkę, wojnę i ekonomię. Proponuję osobną pozycję; nie zmieniano, bo dispatch rundy 3 wskazywał zestaw migawek z gałęzi niekompletnej kolejki jako wzorzec.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator r3 (ten sam ID i gałąź; sprawdzić F2 i test ścieżki błędu, F3, K9 w nagłówku oraz potwierdzić rozstrzygnięcie F1 w c9c00a417), potem Final Control r3, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
