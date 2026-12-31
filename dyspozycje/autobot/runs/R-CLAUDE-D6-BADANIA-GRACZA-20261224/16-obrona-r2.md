STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6), runda 2/5, obrona po FAIL Evaluatora r2 (15-evaluator-r2.md)
GOAL: Gracz-człowiek przez komendy silnika wybiera cel badań i układa plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72): zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia i przetrwa zapis i odczyt.

ZMIANY/COMMIT:
- Ten commit (gałąź claude-wip/d6-badania-gracza, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-badania; pełny SHA w polu commit wyniku). Baza: a2d2675d0.
- Commit 4b5d1e7e7 (praca w toku przed przerwą, limit użycia) już zawierał większość poprawek zarzutów 1, 3, 4, 5, 6 i 7; w tej obronie je zweryfikowałem, dokończyłem i sprawdziłem bramkami.
- Pliki w tym commicie (allowlista): rust-port/engine/src/domain/player_research.rs (dokumentacja: jawne ograniczenie do jednego fotela, cel po wczytaniu, zakres linii zapisu); rust-port/engine/tests/p6_unit_replace_l3_state.rs (literał `Obróbka drewna` z i18n-allow zamiast `\u{f3}`); dyspozycje/autobot/runs/R-CLAUDE-D6-BADANIA-GRACZA-20261224/16-obrona-r2.md.
- Poprzednio w tym temacie (4b5d1e7e7 i wcześniej, bez zmian w tej obronie): playable.rs (kolejność kroku tury, wrappery komend, test kolejności), ai_turn_exec.rs (run_ai_phase_research / run_ai_phase_after_research), bridge.rs (get_human_research), tests/p6_badania_gracza*.rs, tests/p6_badania_gracza_vectors/{generator.mjs,loader-hooks.mjs,vectors.json}, tests/bridge_contract.rs, tests/suites/** (wyłącznie generatorem).
- gra/: 0 linii zmian względem e5fad4d3f (`git diff e5fad4d3f HEAD -- gra` = 0). Dołączony wip e5fad4d3f jest już w historii (merge 4de10a1f1).
- Lokalnie poza repo: .target (katalog celu cargo) usunięty po bramkach; wpis w .git/info/exclude z rundy 2 został.

ODPOWIEDZI NA ZARZUTY EVALUATORA R2:

1. PRZYJMUJĘ. Kolejność jak web: badania AI, krok człowieka, akcje AI, z tym samym cofaniem.
   - rust-port/engine/src/domain/playable.rs:2974-2986 (wnętrze fazy AI w advance_turn): `stores_before_ai` → `run_ai_phase_research` → `run_turn_step` (błąd: cofa phase_queue, war, economy i stores do migawki) → `run_ai_phase_after_research`.
   - rust-port/engine/src/domain/ai_turn_exec.rs:709-721: `run_ai_phase_research` (badania AI, zwraca liczbę) i `run_ai_phase_after_research` (reszta fazy AI). `run_phase_with` (playable.rs wywołanie przez `run_ai_phase_session`) używa tych samych dwóch kroków, więc zachowanie harnessu się nie zmienia.
   - Komentarz w playable.rs:2967-2973 cytuje web: runWorldEndTurn main.ts:38990 (badania AI) → main.ts:39013 (krok człowieka) → main.ts:39800 i dalej (akcje AI).
   - Test: playable.rs:5944 `research_turn_tests::human_and_ai_research_steps_commute_in_the_turn` porównuje trzy porządki: kolejność webu, dawną (człowiek, potem cała faza AI) i odwrotną (cała faza AI, potem człowiek). Stan JSON jest identyczny; test sprawdza też, że badania AI coś zmieniły (`researched > 0`, zbiór AI różny od przed turą).
   - K7 zielony: playable.rs:5906 `incomplete_turn_rolls_back_the_human_research_step`; kontrola dodatnia playable.rs:5896 `complete_turn_spends_the_exact_cost_and_records_the_tech`.
   - Cytat w K9 (pkt 6 poprzedniego raportu „main.ts:34965”) był błędny: 34965 to wnętrze `runAiResearchForOwner` (funkcja od main.ts:34917), a wywołanie w turze jest pod main.ts:38990.
   - Uwaga (luka sprzed tematu, nie zmieniana): ścieżka niekompletnej kolejki faz (playable.rs:2998-3003) cofa `researched_techs_by_owner`, ale nie `stores.ai_research_current_by_owner`, do którego zapisuje wybór badania AI (ai_turn_research.rs `choose_for_owner` i `run_ai_research_selection`). Dotyczy wyłącznie badań AI, więc zgodnie z dispatchem („badania AI bez zmian”) nie ruszam tego w tym temacie; do zgłoszenia jako osobna pozycja.

2. PRZYJMUJĘ jako jawne ograniczenie (rozstrzygnięcie działu, WZNOWIENIE pkt 2 dispatchu). Bez zmiany kodu w tej rundzie.
   - Stan jest mapą per fotel (`economy.human_research_by_owner`, BTreeMap), ale komendy, odczyt i krok tury działają na jednym fotelu: `HUMAN_OWNER_ID` = 1 (rust-port/engine/src/domain/turn_war_inputs.rs:82; player_research.rs `human_owner`).
   - Jawny zapis w nagłówku modułu player_research.rs (sekcja „Explicit limitation”): jeden fotel człowieka; wiele foteli to D6-33 HOT-SEAT.
   - Zakres 1 dispatchu jest więc spełniony tylko dla jednego fotela. Nie piszę, że jest zamknięty.
   - Web: science dopisywana każdemu fotelowi (main.ts:38896-38900), zapis dla wszystkich (main.ts:37214-37228), krok badań tylko dla głównego (main.ts:39013, komentarz main.ts:39005-39011).

3. PRZYJMUJĘ. Tabela webu w player_research.rs (nagłówek) ma poprawione linie pinu 07d2fbd72. Sprawdzone `git show 07d2fbd72`:
   - setPlayerResearchTarget: playerState.ts:509 (była :471).
   - enqueueResearchTarget: playerState.ts:607 (była :558).
   - dequeueResearchTarget: playerState.ts:640 (była :588).
   - clearResearchQueue: playerState.ts:656 (była :604); wiersz mówi, że web tej funkcji nie wywołuje przy zmianie kolejności.
   - researchStep: playerState.ts:375, komentarz od :359 (była :362).
   - Koniec tury: wiersz wskazuje runWorldEndTurn main.ts:38130 i krok człowieka main.ts:39013. triggerPlayerEndTurn (main.ts:43901) już nie jest w tabeli; wywołanie endActiveHumanTurn to main.ts:43587, wywołanie runWorldEndTurn main.ts:43733.
   - Zmiana kolejności: main.ts:8674 (`dequeueResearchTarget` dla każdej pozycji planu) i main.ts:8675 (`enqueueResearchTarget` w nowej kolejności). Wiersz opisuje to poprawnie; port robi clear + enqueue, a K3 (replay wektorów) sprawdza równoważność.

4. PRZYJMUJĘ. Doprecyzowany opis po wczytaniu:
   - Web: restoreGameFromSave (main.ts:46225) nie resetuje `playerResearchTargetId` gracza głównego. Pętla wczytywania (main.ts:46414-46421) bierze `player` dla HUMAN_OWNER_PRIMARY i nie zeruje celu. Jedyne resety celu w pinie to main.ts:27421, 44935, 45297, 45663, 45897 (żaden w zakresie 46225-46500).
   - Port buduje nowy stan przy wczytaniu, więc cel jest pusty; to odpowiada przeładowaniu strony, a nie wczytaniu w tej samej sesji.
   - Zapisane w wierszu „load” tabeli i w komentarzu pola `HumanResearchState::target` (player_research.rs). Test p6_badania_gracza.rs:473 `explicit_target_that_is_not_current_is_lost_on_load_as_after_a_page_reload` (zmieniona nazwa i komentarz, zgodnie z tym).

5. PRZYJMUJĘ. Testy mostu na zwykłej nowej grze:
   - tests/p6_badania_gracza_bridge.rs:120 `research_commands_work_on_a_plain_new_game` (PlayableGame::new, bez miasta: odczyt, ustawienie celu, odczyt po komendzie).
   - tests/p6_badania_gracza_bridge.rs:151 `research_query_works_after_founding_the_first_city_on_a_plain_game` (PlayableGame::new + found_first_city(None) + get_human_research).
   - Istniejące: p6_badania_gracza_bridge.rs:38, 68, 98 (new_with_founded_start_city). Odpowiedzi innych komend bez pola `humanResearch` (test :98).

6. PRZYJMUJĘ. rust-port/engine/tests/p6_unit_replace_l3_state.rs:376 ma teraz literał `"Obróbka drewna"` z dopiskiem `// i18n-allow: web tech name from game data (research.ts, tech.json)`; zapis `\u{f3}` usunięty. Test `zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu` (suite_g11): 13 passed.

7. PRZYJMUJĘ, z zastrzeżeniem o ostrzeżeniach. Komentarze i napisy w generator.mjs są po angielsku (zmiana w 4b5d1e7e7, sprawdzone: w komentarzach generatora nie ma polskich słów; pole `source` w vectors.json też po angielsku).
   - Regeneracja: git archive 07d2fbd72 (gra/src, gra/data) do katalogu poza repo, main.ts z pinu, esbuild z .../scratchpad/esb. Polecenie: `node --experimental-transform-types rust-port/engine/tests/p6_badania_gracza_vectors/generator.mjs --web <web> --main <main.ts> --esbuild <esb>/node_modules/esbuild/lib/main.js --rust-tech rust-port/engine/data/tech.json --out <tmp>/vectors.json`. Wynik: `cases 18 ops 123`, `cmp` z committowanym vectors.json: IDENTYCZNE.
   - check-new-code-en (`node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD`): 0 blokad, 36 ostrzeżeń (nieblokujących). Pozostałe ostrzeżenia to: identyfikator tematu `R-CLAUDE-D6-BADANIA-GRACZA-20261224` w komentarzach (zawiera słowo „GRACZA”), nazwy plików `p6_badania_gracza*.rs` i `mod p6_badania_gracza*` w tests/suites/g04.rs (wymagane przez allowlistę dispatchu), identyfikatory web w tabeli dokumentacji (`graczeSave`) i jeden tekst testu z „gracz”. Nie da się ich usunąć bez zmiany identyfikatora tematu lub nazw plików zapisanych w dispatchu; nie są to polskie komentarze.

8. PRZYJMUJĘ. Wyniki (szczegóły w TESTY):
   - `cargo +1.88.0 check --locked --lib` dla src-tauri: EXIT 0, 0 ostrzeżeń.
   - `cargo +1.88.0 check --locked --lib` dla rust-port/engine: EXIT 0.
   - Client na 1.88: sprawdzony w rundzie 2 Operatora (EXIT 0); w tej obronie nie powtarzany, bo zmiany są tylko w engine (client nie zmieniony w tej rundzie).
   - Pełny `src-tauri clippy --all-targets -- -D warnings` (z cechą gpu3d) NIE URUCHOMIONO: wymaga src-tauri/frontend-v2/dist (npm build) i bibliotek GTK/WebKit. Zrobiono `cargo +1.100.1 clippy --locked --lib -- -D warnings` (EXIT 0) i `cargo +1.100.1 fmt --all -- --check` (EXIT 0).

TESTY (worktree, na tym commicie; CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2):
- Pełny `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/engine): 5832 passed, 0 failed, 8 ignored, 53 binarek (Operator r2: 5830; +2 nowe testy mostu).
- Celowane: suite_g04 filtr `p6_badania_gracza`: 59 passed (w tym 3 testy mostu; replay: every_vector_case_replays_on_the_engine_state_by_state); suite_g11 `p6_unit_replace_l3_state`: 13 passed; bridge_contract: 66 passed; lib `research_turn_tests`: 3 passed.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine): EXIT 0.
- `cargo +1.100.1 fmt -- --check` (engine): EXIT 0. `cargo +1.100.1 fmt --all -- --check` (client, src-tauri): EXIT 0.
- Klient: `cargo +1.100.1 test --locked --no-fail-fast`: 293 passed, 0 failed; `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0.
- Generator wektorów: regeneracja z pinu = committowany vectors.json (cmp IDENTYCZNE).
- `python3 tests/suites/generate.py --check`: OK (w rust-port/engine); `tests/suites/test_generate.py`: OK.
- `git diff --check`: czysto.
- `node tools/bramki-przed-push.mjs --base e5fad4d3f --cel-cargo <.target>`: zielone git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy; exit 0. Nie uruchomiono w skrypcie (długie): bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy (wykonane ręcznie jak wyżej, poza pełnym src-tauri), rust-engine.yml, msrv.yml, tauri-gpu3d.yml, tauri-windows-check.yml (tylko CI). Wynik skryptu to „szybkie bramki zielone; dłuższe i CI-only NIE URUCHOMIONO”.
- Test w przeglądarce / aplikacji: nie dotyczy (zakaz uruchamiania aplikacji Tauri w tym temacie).

NIE SPRAWDZONO (jawnie):
- msrv.yml (cargo check --all-targets na 1.88 dla wszystkich crate'ów), rust-engine.yml, tauri-gpu3d.yml, tauri-windows-check.yml: tylko CI.
- src-tauri clippy --all-targets i z gpu3d: wymaga dist frontendu i bibliotek systemowych.

BLOKADY: brak blokad wykonania. Dwie decyzje są już podjęte w dispatchu (fotele: jawne ograniczenie, poz. 33 HOT-SEAT; kolejność: wykonana).

LISTA LUK (aktualna, wobec webu, z plikiem i linią; zamiast poprzedniej listy K9 pkt 6 poprawiono cytat):
1. D6-36 AWANS-EPOKI: web playerState.ts:444-445 (era = max, mnożnik 10) i main.ts:39016 (reconcilePlayerEraFromResearch); port nie zapisuje ery ani mnożnika w run_turn_step (player_research.rs). NIEZAMKNIETE.
2. D6-17 PRODUKCJA-PARYTET (dochód nauki): ai_turn_research.rs `city_economy_science` zwraca 0 (wspólne źródło dla AI i gracza). W zwykłej grze pula człowieka nie rośnie; badania gracza ruszą po D6-17. Tury do końca przy dochodzie 0 = brak wartości (jak web).
3. D6-50 WPISY-KRONIKI: web main.ts:39023 i 39057 (komunikat „Zbadano”, kronika) nie są portowane. NIEZAMKNIETE.
4. D3 (ekrany, panel planu): web main.ts:8578-8690 i buildResearchPlanSnapshot (main.ts:8615); port ma komendy i odczyt get_human_research, brak UI planu. NIEZAMKNIETE.
5. Wiele foteli ludzkich: port ma jeden fotel (turn_war_inputs.rs:82); komendy i krok dotyczą jednego. Jawne ograniczenie; D6-33 HOT-SEAT.
6. Kolejność kroku: zgodna z webem (patrz zarzut 1). Zastąpiona wcześniejsza pozycja „engine przed AI”.
7. Zły indeks przy zmianie kolejności: web main.ts:8660-8670 cicho nic nie robi; engine zwraca IndexOutOfRange i nie zmienia stanu. Różnica API, nie stanu.
8. Dane technologii: rust-port/engine/data/tech.json vs gra/data/tech.json. Pola badań zgodne (generator, techTableDiffs: research=0). Różnice opisowe: pole `id` w 32 wierszach (tylko Rust), „Odblokowuje budynek” w 5 wierszach, „Uwagi” w 1 wierszu. Właściciel: D6-12 DATA-ID-B / D6-62 DATA-REPIN-TECH.
9. Zapis jawnego celu: zgodny z webem (main.ts:37214-37228 nie zapisuje celu; po wczytaniu brak, main.ts:46412-46421). Nie jest luką.
10. Pre-existing (nie w tym temacie): ścieżka niekompletnej kolejki faz (playable.rs:2998-3003) nie cofa `stores.ai_research_current_by_owner` (wybór badania AI). Dotyczy badań AI; zgłosić osobno.

NASTĘPNY KROK: Evaluator r3 na tym samym ID i gałęzi (commit tej obrony). Potem Final Control. Bez integracji, bez deployu, bez pusha.
DEPLOY/PUSH: NIE WYKONANO
