# DISPATCH R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224 (dział D3 SILNIK-DTO, pozycja 28)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 28, z tabeli montażu D2-21); zwolnił się slot po D3-27.
BAZA: 2a0ed88a5c72cb62eeca768f464f7a9ed221a5a9 = wip 436263a86 + -fc D3-27 (aef60566d, komenda GetTurnEvents, jeszcze niescalona; ten sam bridge.rs).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72: ui/diploListHud.ts (DiploListEntry 23-47, compareDiploListEntries 60, DiploPlayerSummary 68, diploListEntryFromRelation ok. 495-560); game/diplomacy-display.ts:701 formatDiploCivListLines i DiploCivListEntryInput; main.ts buildPlayerDiploRelations (przed 8362), buildPlayerDiploListEntries 8365, diploPairPartnerNames 8374, getDiplomaticContacts 22523.
- Port: domain/diplomacy.rs (Relation, zaufanie(), respekt(), relation_tier 811), PlayableState.war, simplified_diplomacy_owners. Kontakt dyplomatyczny: według komentarzy sesja NIE ma odkrywania kontaktów (ai_turn_core.rs:26, brake_inputs.rs:168-172).
- Front ma już ui/diploListHud.ts (kopia weba, formatuje linie) i controller/diplomacyQueries.ts.
- Wzorzec: D3-25 (UnitCardDto), D3-26 (CityPanelDto), D3-27 (TurnEventsDto): DTO w view-model, składanie w engine/src/domain, jedna komenda odczytu w moście, dekoder we froncie, lista `gaps`.

## NAJPIERW
Tabela: każde pole wpisu listy i podsumowania gracza → linia weba i reguła → stan lub funkcja w porcie → PODAJE / LUKA (nazwana, kandydat D6). Osobno: która cywilizacja trafia na listę (kontakt, miasta-państwa, barbarzyńcy, wyeliminowani, własny fotel) i w jakiej kolejności.

## GOAL
Front dostaje z silnika, dla aktywnego fotela, listę poznanych państw z progiem relacji, zaufaniem i respektem w obie strony oraz danymi linii listy, z wartościami jak w webie; czego silnik nie zna, jest nazwane w `gaps`.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie.
2. Jedna komenda odczytu w moście i DTO w view-model; stan gry po odczycie bez zmian; kontrakt tylko addytywny.
3. DTO niesie liczby i identyfikatory; formatowanie linii i etykiet zostaje we froncie (ta sama funkcja co w webie), bez drugiej kopii reguł i tekstów w Ruście. Pole bez danych jest pominięte, nigdy zerowe.
4. Tajność: jeśli silnik nie zna kontaktów, NIE podawaj wszystkich państw jako poznanych bez oznaczenia. Wybierz zachowanie, które nie ujawnia graczowi więcej niż web, a brak nazwij luką; uzasadnij linią weba. Jeśli da się to rozstrzygnąć tylko decyzją produktową, zapisz warianty i zgłoś.
5. Próg relacji, zaufanie i respekt z istniejących funkcji silnika. Kierunek respektu (ich do nas i nasz do nich) sprawdzony na stanie asymetrycznym albo nazwany luką, jeśli silnik trzyma jedną wartość.
6. Test z wektorami z kodu weba na pinie (generator w repo, gra/ tylko przez git show): progi relacji na granicach, wojna, sojusz, miasto-państwo, kolejność listy.
7. Test przez most na sesji z dwoma fotelami: każdy fotel dostaje swoją perspektywę.
8. Mutacje: zamienione strony respektu, zły próg, usunięta luka; każda czerwieni test.
9. Dekoder i typ we froncie z testem. HUD nie jest podłączany (D2).
10. Lista nazw luk we froncie ma test porównujący ją z plikiem Rust (odczyt źródła), żeby kopie nie mogły się rozjechać. Dopisz taki sam test dla listy luk D3-27 (uwaga Final Control D3-27).

## ALLOWLISTA
rust-port/view-model/src/ (nowy plik diplo_list.rs i eksport w lib.rs) i nowy test w view-model/tests/; rust-port/engine/src/domain/ (nowy plik diplo_list_view.rs i wpis w mod.rs); rust-port/engine/src/bridge.rs (nowa komenda i odpowiedź, bez zmian istniejących); rust-port/engine/tests/ (nowe pliki diplo_list_*; bridge_contract.rs tylko dopisanie); src-tauri/frontend-v2/src/controller/ (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts tylko pole wymagane przez typ, nowe diploList.ts i diploList.test.mjs, turnEvents.test.mjs tylko test z kryterium 10); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224/.
Wymuszone przez kompilator gałęzie match poza listą: dozwolone minimalnie, wymienione w raporcie.
NIE: diplomacy*.rs, war_turn_state.rs, playable.rs, save_load.rs (D6); render_frame.rs, view-model/src/owners.rs i units.rs (D3-12); src-tauri/src/** (D3-24); rust-port/client/tests/decor_hidden_improvements.rs (D1); ui/**, main.ts, renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy, bridge_contract, turn_events_web_vectors, city_panel_web_vectors, unit_card_web_vectors, r3d_sejw_stan_3d, --lib; view-model cargo test; client cargo check --all-targets; src-tauri cargo check --lib; clippy --all-targets -D warnings i cargo fmt --check w engine i view-model; front: tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; git diff --check. Wynik obok stanu PRZED. Przed Final Control git fetch i git merge-tree z origin/rust-port-wip/civ3-claude-20261220 (NIE z lokalną gałęzią o tej nazwie, jest nieaktualna).
PLIKI POMOCNICZE: tylko nazwy `dyplo-*` w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu nazwy: zatrzymuj tylko własne procesy po PID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz twierdzenia „silnik tego nie ma” bez wyniku przeszukania (podaj wzorzec) i zakaz twierdzenia o webie bez linii z pinu. Zakaz wektorów wygenerowanych z portu. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie zgłaszaj tego jako decyzji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
