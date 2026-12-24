# DISPATCH R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224 (dział D3 SILNIK-DTO, pozycja 27)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 27, z tabeli montażu D2-21); zwolnił się slot po D3-26.
BAZA: 915d29ee531bb63192a899e4103304fec8b4d1d8 (wip bf98fd2d4 z gałęzią -fc D3-26 @a8f7417d8, której na wip jeszcze nie ma).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72: gra/src/ui/sidePanelHud.ts:35-86 (SidePanelEventKind, SidePanelEventAction `centerCamera` q/r/cityId, SidePanelEvent z hex, cityId, ownerId, turnCreated, action, important, blocking, negative, origin); gra/src/main.ts `collectTurnEvents` / `collectTurnEventsUncached` (ok. 18844-18950): dzienniki rationAuto, war, village, tradeRoute, borderMarch, ostrzeżenia buntu, bunt, pusta produkcja, skrzynka dyplomacji i dalsze; klik karty main.ts ok. 27036-27080; game/farm-assign-hint.ts:234 (jedyne znane źródło akcji `centerCamera`); game/event-lifetime.ts (wygasanie), game/eot-event-defer.ts (odroczenie), game/side-panel-event-action.ts, side-panel-event-link.ts.
- Port: `PlayableState.capture_events` (playable.rs ok. 1063; typy city_capture_apply.rs ok. 2375-2420: PlayableCaptureEvents.war_event_log); domain/siege_capture_events.rs. Według tabeli D2-21 dziś do frontu trafiają tylko captureEvents. Pozostałe dzienniki prawdopodobnie nie istnieją.
- Wzorzec do naśladowania: D3-25 (UnitCardDto, GetUnitCard) i D3-26 (CityPanelDto, GetCityPanel): DTO w view-model, składanie w engine/src/domain, jedna komenda odczytu w moście, dekoder we froncie, lista `gaps`.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i tabela: każde źródło wydarzenia z collectTurnEventsUncached i miejsca zapisu do dzienników → linia weba → kind, blocking, hex/action/cityId (czy web je w ogóle ustawia) → czy stan portu niesie dane → werdykt: PODAJE / LUKA (nazwana, kandydat D6). Osobno: reguła kolejności, wygasania i limitu listy w webie oraz jej odpowiednik w porcie.

## GOAL
Front dostaje z silnika listę wydarzeń tury aktywnego gracza w kolejności i z treścią jak w webie, z heksem i akcją kamery wtedy, gdy web je ustawia; każde źródło, którego silnik nie zapisuje, jest jawnie wymienione w `gaps`.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie, wszystkie źródła weba.
2. Jedna komenda odczytu w moście i DTO w view-model; stan gry po odczycie bez zmian; zmiana kontraktu tylko addytywna.
3. DTO niesie pola SidePanelEvent, które mają pokrycie: id, icon, title, subtitle, kind, blocking, negative, turnCreated, hex/cityId/ownerId, action (centerCamera), important. Pole bez danych jest pominięte, nigdy zerowe. Nie dokładaj heksu ani akcji, których web nie ustawia; jeśli heks da się ustalić, a web go nie podaje, opisz to jako propozycję.
4. Źródła, których stan nie niesie: nazwane w `gaps`, w raporcie jako kandydaci D6. Nie dopisuj zapisu nowych zdarzeń do silnika. Zdarzenia, które web liczy na bieżąco ze stanu (np. ostrzeżenie buntu, pusta kolejka), podaj tylko, gdy port ma tę samą regułę i dane; inaczej luka.
5. Bez drugiej kopii reguł; teksty z tego samego źródła co dziś w porcie.
6. Kolejność, wygasanie i limit jak w webie: test z wektorami wygenerowanymi z kodu weba na pinie (generator w repo, gra/ czytane tylko przez git show) dla co najmniej: pustej listy, wydarzeń z dwóch tur, przekroczonego limitu.
7. Test przez most na sesji: gracz dostaje tylko swoje wydarzenia; opisz i przetestuj, co dostaje drugi aktywny fotel. Cudze zdarzenia nie przeciekają (web: `isMe`, origin 'other-civs').
8. Mutacje: odwrócona kolejność, brak wygasania, usunięta luka; każda czerwieni test.
9. Dekoder i typ we froncie z testem. HUD i kamera nie są podłączane (to D2).

## ALLOWLISTA
rust-port/view-model/src/ (nowy plik turn_events.rs i eksport w lib.rs) i nowy test w rust-port/view-model/tests/; rust-port/engine/src/domain/ (nowy plik turn_events_view.rs i wpis w mod.rs); rust-port/engine/src/bridge.rs (nowa komenda i jej odpowiedź, bez zmian istniejących); rust-port/engine/tests/ (nowe pliki turn_events_*; bridge_contract.rs tylko dopisanie); src-tauri/frontend-v2/src/controller/ (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts tylko pole wymagane przez typ, nowe turnEvents.ts i turnEvents.test.mjs); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224/.
Wymuszone przez kompilator gałęzie match poza listą: dozwolone minimalnie, wymienione w raporcie.
NIE: playable.rs, save_load.rs, city_capture_apply.rs, siege_capture_events.rs (zapis zdarzeń, D6), render_frame.rs, improvement_build.rs (D3-33), map_view.rs, src-tauri/src/render_payload.rs (D3-8, D3-24), city_panel.rs, ui/**, main.ts, renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy, bridge_contract, city_panel_web_vectors, unit_card_web_vectors, r3d_sejw_stan_3d, --lib; view-model cargo test; client cargo check --all-targets; src-tauri cargo check --lib; clippy --all-targets -D warnings i cargo fmt --check w engine i view-model; front: tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip.
PLIKI POMOCNICZE: tylko nazwy `wydarz-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz twierdzenia „silnik tego nie ma” bez wyniku przeszukania (podaj wzorzec) i zakaz twierdzenia o webie bez linii z pinu. Zakaz pustej listy bez `gaps` jako dowodu działania. Zakaz wektorów wygenerowanych z portu. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie jest to decyzja właściciela.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
