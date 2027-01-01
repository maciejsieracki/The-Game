STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231 (D3-75)
GOAL: Zwycięstwo lub porażka z danymi ekranu końca (rodzaj, tura, udział Mocy, epoka, cywilizacja) dociera z silnika w odpowiedzi po turze i zapytaniem GetGameEnd, jak web (pin 07d2fbd72). Tylko dane, bez UI (D2). Reguły zwycięstwa bez zmian.
ZMIANY/COMMIT: ocenior commit 06cafb54a2fc1df43f52c53ec81fdda9ed315fe2 (baza ef290a2946, gałąź claude-wip/d3-koniec-gry). Diff: 13 plików, +790/-13, wszystkie w allowliście dispatchu. Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, suites/. git diff --check: czysto.

TESTY (własny świeży worktree --detach 06cafb54a2, usunięty po ocenie):
- view-model: cargo +1.100.1 test: 15/15 PASS.
- civ-engine --lib koniec_gry: 2/2 PASS (koniec_gry_dto_przegrana_niesie_dane_ekranu, koniec_gry_dto_dominacja_i_luki).
- bridge_contract (w tym bridge.rs przez #[path]): 71/71 PASS; filtr game_end: handle_answers_the_game_end_read_only PASS.
- cargo +1.100.1 fmt --check (engine, view-model): OK.
- frontend-v2: npm ci OK; tsc --noEmit exit 0; node --test src/controller/gameEnd.test.mjs: 9/9 PASS.
- tools/bramki-przed-push.mjs --base ef290a2946: wszystkie uruchomione szybkie bramki zielone (git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy). Długie/CI-only nie uruchamiano lokalnie (msrv 1.88, engine-testy, engine-clippy, frontend-v2-testy-node itd.) - zgodnie z zapisem bramki.
- Mutacji nie powtarzano (Operator: mutacja filtra udzialMocy na true -> czerwony test koniec_gry_dto_przegrana_niesie_dane_ekranu; przywrócono).

BLOKADY: brak blokad technicznych. Powód FAIL: patrz ustalenie 1 i 2.

USTALENIA (zgodność z dispatchem: K1 luki nazwane, komentarze po angielsku):

1. [wysoka] Pole `epoka` podaje wartość, której źródło nie odpowiada webowi, i nie jest nazwane jako luka.
   Web (main.ts:43489, `eraLabel: eraLabels[player.era]`) bierze etykietę z realnego `player.era` gracza.
   Port (playable.rs:4145-4177, `victory_power_inputs`) bierze epokę z `inputs.epochs[human]` lub z `start_epoch`. Moduł turn_war_epoch.rs (linie 9-25) mówi wprost: epoka człowieka to `DerivedFromStartEra` (zakład z epoki startu, nie odczyt stanu), epoka jest STATYCZNA między turami (KNOWN_GAPS[0]), a `PlayableState` nie ma badań, więc nie awansuje.
   Skutek: `stats.epoka` (playable.rs:3749 `epoka: era`) i w konsekwencji `gameEnd.epoka` ("Kamień") są zawsze wartością startową, a nie stanem gracza. Gdy web pokaże inną epokę, port poda pole jako obecne i poprawne (gaps bez `epoka`), co łamie zasadę z kroku 1 dispatchu ("nazwana luka, nie zgadywanie") i kontrakt "pole bez danych -> gap".
   Oczekiwana poprawka (jedna z dwóch, decyzja Operatora):
   a) w `evaluate_victory` / `GameEndStats` nie wypełniać `epoka` z wejścia `DerivedFromStartEra` (np. `epoka: Option<i64>` ustawione tylko dla `EpochSource::Tracked`, w produkcji brak) -> `game_end_view.rs:67-68` da gap "epoka" zamiast etykiety; zaktualizować testy `koniec_gry_dto_przegrana_niesie_dane_ekranu` (linia ~5135-5136 w playable.rs: `dto.epoka == Some("Kamień")`) i `koniec_gry_dto_dominacja_i_luki`;
   b) albo zostawić etykietę, ale wpisać jawnie w module doc `game_end_view.rs` (linie 1-10) i w raporcie "braki dla D6": `epoka` = pochodna z epoki startu, nie odczyt `player.era`; dodać to do listy luk L1-L3 w raporcie Operatora (dziś NOTATKI mówią "do weryfikacji", a tabela K1 wiersz 8 mówi JEST).
   Rekomendacja Evaluatora: a) (zgodne z "nie zgadywać").

2. [niska, zasada języka] Komentarz GetGameEnd w bridge.rs:214-216 jest zdaniowo uszkodzony i zawiera polski tekst (dispatch: komentarze po angielsku):
   `/// R-CLAUDE-...: end of game (web ..., buildVictoryScreenData), z buildVictoryScreenData,` / `/// gra/src/main.ts:43488-43494 @ pin 07d2fbd72). Answer: State (state unchanged) + gameEnd, once the game has` / `/// without gameEnd the game still runs. ... Bez StateChanged, bez wymogu generacji sesji. Luki w gaps.`
   Oczekiwana poprawka: jeden spójny angielski komentarz, np. "End of game (web showVictoryScreen / buildVictoryScreenData, gra/src/main.ts:43488-43494 at pin 07d2fbd72). Answer: State (unchanged) + gameEnd once the game has ended; without gameEnd the game still runs. Read-only: no StateChanged, no session generation. Gaps are listed in gaps."
   Podobnie: bridgeTypes.ts (dodany blok przy `GameEndBridgeDto`) zawiera "Pole bez danych jest omitted" - zamienić na angielski.

3. [niska, poprawność komentarza] game_end_view.rs:32-33 twierdzi, że `udzial_mocy` jest skończony ("so it is finite"). `power_share` (victory.rs:193-202) propaguje NaN (test power_share_propaguje_nan_jak_math_max, victory.rs:361-364). Pole nie trafia do DTO poza dominacją, a dominacja z NaN jest odrzucana, więc DTO jest poprawne. Ale `impl Eq for GameEndStats` opiera się na tym założeniu. Oczekiwana poprawka: poprawić komentarz (NaN możliwy, PartialEq nie jest zwrotny dla NaN) albo wymusić skończoność (`if !share.is_finite() { 0.0 }` z uzasadnieniem w komentarzu) - decyzja autora.

4. [info, zgodne z dispatchem] Luka L1 (przegrana po utracie ostatniego miasta w bitwie barbarzyńców, web main.ts:34017-34039 `sprawdzPrzegranaPoUtracieMiasta` wołane z `onBarbarianCityBattleResolved`) jest nazwana w module doc game_end_view.rs:8-9 i w raporcie Operatora. Port nie ma takiego wywołania (grep check_defeat: tylko victory.rs i faza Victory). Akceptowalne jako luka dla D6, ale DTO nie ma gap dla tego przypadku - to brak w zakresie danych, nie błąd pola. Do wpisu "braki dla D6" w raporcie Operatora.

5. [info] Raport Operatora (10-operator-r1.md) jest nieśledzony (nie w commicie) - zgodnie z zapisem, ale bramka "dowód" wymaga go w runs/ przy FC; sprawdzić, czy trafia do paczki.

6. [info] Operator wskazał Co-Authored-By z nazwą modelu i Claude-Session, dispatch wymagał wariantu bez nazwy modelu. Rozstrzygnięcie systemowe jest w CLAUDE.md orkiestratora; do decyzji orkiestratora, nie blokuje oceny.

NEUTRALNE (zweryfikowane, bez zastrzeżeń):
- Kind mapping, tura = state.turn w chwili rozstrzygnięcia (test tura == 2), udział tylko dla dominacji, gaps w kolejności stałej, walidacja przy wyjściu z mostu, rollback koniec_gry_stats w advance_turn (playable.rs:3289, 3315), reset przy wczytaniu (4024), serde(skip) jak koniec_gry.
- Kind "przegrana" i "dominacja" zgodne z pinem; nauka nieosiągalna zgodnie z pinem (rakieta nigdy nie ustawiona).
- civLabel: web wyświetla player.civType wprost, port podaje PlayablePlayer.civilization (civ_id, np. "rzymianie"). Ta sama klasa wartości (klucz typu), brak zastrzeżenia.
- Zmiana addytywna: CONTRACT_VERSION bez zmian; COMMAND_KINDS 43, typetest 30.
- Pliki poza allowlistą: brak.

POPRAWKI DO WPROWADZENIA PRZEZ OPERATORA (kolejna runda 2/10, ten sam ID):
1. Ustalenie 1 (epoka): wybrać wariant a) lub b) i zaktualizować testy/doc/raport.
2. Ustalenie 2 (komentarz bridge.rs:214-216 i bridgeTypes.ts): przepisać po angielsku.
3. Ustalenie 3: poprawić komentarz albo wymusić skończoność udzialu.
4. Raport: dopisać L1 do "braki dla D6" (już jest) i uzupełnić tabelę K1 wiersz 8 o status "pochodna z epoki startu".
Po poprawkach: ponowić cargo test (civ-engine --lib koniec_gry, bridge_contract game_end), view-model test, gameEnd.test.mjs, fmt --check.

RUNDY: 1/10
NASTĘPNY KROK: Operator (runda 2) usuwa ustalenia 1-3, potem Evaluator r2 z tym samym ID. Final Control dopiero po PASS. Integracja i deploy dopiero po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree kontrola/eval--KONIEC-GRY-DTO-20261231-r1 usunięty (git worktree remove --force, prune), katalog target-eval-r1 usunięty. Gałąź claude-wip/d3-koniec-gry nietknięta; brak push, merge, PR.
