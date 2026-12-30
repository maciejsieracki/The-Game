# DISPATCH R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Most odrzuca komendę declare_war (bridge.rs, dwa miejsca: adapter i gałąź dispatch), więc gracz nie może zacząć wojny, a bez niej nie ma szturmu. Dział D2 czeka z oknem wypowiedzenia (D2-50).

## GOAL
Komenda declare_war gracza zmienia stan sesji tak jak playerDeclareWarOnOwner w webie (pin 07d2fbd72, gra/src/main.ts:13152-13186), z tymi samymi odmowami i tą samą kolejnością kroków.

## NAJPIERW (web, git show 07d2fbd72)
1. main.ts:13152-13186 (playerDeclareWarOnOwner), 11817 (isPeaceLockedBetween), 12176 (chargeWarDeclarationCredibility), 23688 (breakTreatiesOnWar), 23867 (applyAllianceObligationsOnWar), 10753 (recordWarDeclarationEvent).
2. gra/src/game/diplomacy-layers.ts:253 (computeDiplomaticContacts), 272 (diplomacyLayerForOwner), 399 (playerDiplomacyActionAllowed); main.ts:22523-22533 i 13479 (kiedy kontakty się aktualizują), zapis main.ts:37311 i jego odczyt.
3. Port: diplomacy_player_war.rs (declare_war_by_player, gotowy rdzeń kroków a-d), brake_war_effects.rs (apply_alliance_obligations_on_war), brake_inputs.rs (is_peace_locked_between, contacts_for), turn_war_pipeline.rs:231 (odczyt diplomaticallyDiscoveredOwners), playable.rs (record_war_card). Używaj gotowych funkcji, nie pisz drugich.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. declare_war przez most na produkcyjnej ścieżce (PlayableGame::new + found_first_city(None)) ustawia relację obu stron na wojnę; test czerwony na bazie.
K2. Każdy krok webu, który ma miejsce w stanie portu, ma osobną asercję: kara wiarygodności i odwet, zerwanie rozejmu, zerwanie umów z karą, obowiązki sojuszników, flaga agresora i przyczyna, licznik bez wojny obu stron, karta wydarzenia. Kolejność kroków jak web, w tym obowiązki sojuszników przed zmianą relacji. Krok bez miejsca w stanie: jawna lista z linią webu.
K3. Odmowy jak web, bez żadnej zmiany stanu: blokada pokoju oraz brak kontaktu z państwem. Każda ma własny kod maszynowy w odpowiedzi mostu (nie tylko tekst), addytywnie, żeby D2 mogło pokazać właściwy komunikat.
K4. Kontakty: port wylicza je z pola widzenia gracza jak computeDiplomaticContacts, trwale (raz poznane zostaje), w tych samych chwilach co web, osobno dla każdego ludzkiego fotela, bez barbarzyńców i wyeliminowanych. Zapis i odczyt sejwu w kształcie webu; stary sejw bez pola działa jak w webie.
K5. Przypadki, których playerDeclareWarOnOwner sam nie blokuje (cel to gracz, barbarzyńcy, para już w wojnie, nieistniejący właściciel, declarer inny niż aktywny fotel): sprawdź, czy web może je wywołać. Jeśli nie, most odrzuca je jawnym błędem; opisz to w raporcie.
K6. Skutek w grze: po wypowiedzeniu wojny atak lub szturm, który przed nią silnik odrzucał z powodu braku wojny, jest dozwolony. Zapis i odczyt w trakcie tej wojny daje identyczne kolejne 5 tur.
K7. bridge_contract i typy frontu (bridgeTypes.ts, bridgeTypes.typetest.ts) zgodne z odpowiedzią mostu; tsc --noEmit i testy frontu zielone.
K8. Zmiany istniejących testów tylko wtedy, gdy przypinały odmowę declare_war albo brak kontaktów; lista z uzasadnieniem z webu. Zmianę wyników tury AI spowodowaną kontaktami zmierz i opisz.

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/** (poza render_frame.rs, view DTO i mapgen), rust-port/engine/tests/** (nowy p6_wojna_gracza.rs, wynik generatora: tests/suites/** i jego blok w rust-port/engine/Cargo.toml, bridge_contract.rs i testy przypinające lukę), src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts i commands.ts (tylko typ odpowiedzi), dyspozycje/autobot/runs/R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224/**.
Zakaz: gra/, okno i kliknięcia we froncie (D2), render, mapgen, gpu3d, pliki danych.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wgracza, gałąź claude-wip/d6-wojna-gracza, baza 30b9e64dffb2300c0adabc48d1b05678385ea092 (wip zawiera już D6-2 B4-A).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test na ręcznie wstawionych kontaktach albo na new_with_founded_start_city (bez rywali) nie dowodzi, że gracz może wypowiedzieć wojnę w prawdziwej grze. K1 musi przejść na nowej grze, w której kontakt powstał z widzenia. Zasad, których web nie ma, nie dodawaj.

## CO JEST WADĄ
Blokuje: skutek inny niż w webie, cicho pominięty krok, odmowa zmieniająca stan, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine `python3 tests/suites/generate.py` i zatwierdź wynik (inaczej test suite_guard jest czerwony). Plików tests/suites/* nie edytuj ręcznie.
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2; clippy --all-targets -D warnings, fmt --check, cargo check dla rust-port/client i src-tauri --lib, tsc i testy frontu z K7, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).

## DOPISEK, RUNDA 2 (to samo ID)

Uzupełnia listę NAPRAW z raportu Final Control r1; przy sprzeczności pierwszeństwo ma kod webu na pinie 07d2fbd72.

### A. Dwa zbiory kontaktów (uwaga orkiestratora i D3, sprawdzona na pinie)
Web trzyma per ludzki fotel DWA trwałe zbiory:
- `diplomaticallyDiscoveredOwners`: odkryci w bieżącym polu widzenia (`updateDiplomaticDiscovery`, main.ts:22528; `computeDiplomaticContacts`, gra/src/game/diplomacy-layers.ts:253);
- `diplomaticContactEstablished`: formalny kontakt (main.ts:10018, 10037). Dopisywany automatycznie przy pierwszym odkryciu (`checkNewDiplomaticContacts` → `establishDiplomaticContact`, main.ts:22597-22609, wołane z `refreshFog`, main.ts:13516), a także przy otwarciu audiencji (13301, 13325), prośbie AI o audiencję (23497) i wymuszonej wojnie epoki na graczu (42040).
Zapis obu: main.ts:37307 i 37311, odczyt: 46828 i dalej.

A1. Port zapisuje dziś tylko pierwszy zbiór. `human_contact_allows` (rust-port/engine/src/domain/ai_turn_core/overlays.rs) czyta drugi, a przy BRAKU klucza zakłada kontakt. Producent w porcie musi utrzymywać oba zbiory, w tych samych chwilach co web. Po zmianie „brak wpisu” ma znaczyć „brak kontaktu”, jak w webie (main.ts:10049).
A2. Zachowaj szczegół webu: `initDiplomaticContactSnapshot` (main.ts:22563) robi migawkę, więc państwa odkryte już w chwili migawki nie są „nowo widziane” i nie dostają formalnego kontaktu automatycznie. Sprawdź kolejność migawki i pierwszego refreshFog przy nowej grze i po wczytaniu, odwzoruj ją i opisz z plikiem i linią.
A3. Identyfikatory: overlays.rs czyta klucz w numeracji webu (gracz = 0), a nowy kod r1 zapisuje `diplomaticallyDiscoveredOwners` w numeracji Rust (gracz = 1). Oba klucze w sejwie mają mieć numerację webu; przeliczaj przez `web_owner_id` i `rust_owner_id` w jednym miejscu. Popraw piny z r1 (`[[1,[2]]]`) i czytelnika w turn_war_pipeline.rs. Czytaj też starszy, płaski kształt `[id, ..]` dla głównego fotela, jak web (46828-46866).
A4. TEST WYMAGANY: zapis kontaktów zmienia handel AI z graczem. Na produkcyjnej ścieżce tury pokaż, że bez kontaktu cel `human` jest dla AI niedostępny, a po odkryciu dostępny, oraz że mutacja producenta (brak zapisu drugiego zbioru) czerwieni test. Podaj zmierzoną różnicę wyników tury AI przed i po.
A5. Liczy się BIEŻĄCE pole widzenia (nie `explored`), bez barbarzyńców i bez wyeliminowanych; wpis jest trwały. Test na każdy z tych warunków.
A6. Sprawdzone na pinie, do odwzorowania: nowa gra: refreshFog, potem migawka (main.ts:11008-11009). Odczyt sejwu: gdy brak `diplomaticallyDiscoveredOwners`, web przepisuje do niego formalne kontakty, a potem dopisuje wszystkich odkrytych do formalnych (main.ts:46859-46867); po wczytaniu refreshFog i migawka (46152-46153). Eliminacja usuwa właściciela z obu zbiorów wszystkich foteli (35396-35397).
Zakres: tylko silnik. Pozostałą część kontaktów robi D3-55 po tym temacie; DTO i render poza zakresem.

### B. Rozstrzygnięcia pozycji „DO DECYZJI CZŁOWIEKA” z obrony r1 (rozstrzyga web, bez pytań)
- pkt 6: `PlayableState` ma obsługiwać każdy ludzki fotel; filtr wyeliminowanych jak main.ts:22530. Gdy eliminacja usuwa miasta i jednostki, wystarczy test równoważności, bez nowego pola w sejwie. Sprawdź też usuwanie wpisu przy eliminacji (main.ts:35396).
- pkt 10: kształt webu `[[humanId,[ownerIds]]]`, z numeracją z A3.
- pkt 13 i 14: ustal z pinu, kiedy web woła `refreshFog` po wczytaniu i przy zmianach stanu, i zrób tak samo. Odświeżenie należy do komend silnika zmieniających stan; zapytanie o klatkę nie może być jedynym miejscem, w którym kontakt powstaje. Jeżeli odświeżenie po wczytaniu łamie istniejący test identyczności sejwu, wskaż test i pokaż, czy web też zmienia wtedy zbiór.
- Litery z raportu Final Control r1:
  - A (scenariusz z ręcznie wstawioną jednostką AI): przyjęty jako wyjątek testowy, o ile sam kontakt i wypowiedzenie przechodzą przez produkcyjną turę i most; opisz to w raporcie.
  - B (para już w wojnie): ścieżka gracza w webie, `withPlayerWarConsent` (main.ts:13266-13270), nie wypowiada wojny drugi raz, więc komenda mostu wtedy nie zmienia stanu. Wywołanie z main.ts:20500-20502 (odrzucona propozycja z groźbą wojny) nie ma tego warunku, ale należy do negocjacji, nie do tej komendy. Test: powtórna komenda nie zmienia stanu ani kar.
  - C (pin p6_wire_war_pipeline): zmiana formatu dozwolona, opisana w raporcie.
  - D i E: patrz punkty 13 i 14 wyżej.
  - F (captureEvents poza porównaniem round-trip): ustal, czy web zapisuje to pole w sejwie. Jeśli nie, wyjątek zostaje z plikiem i linią; jeśli tak, wpisz je do raportu jako lukę poza zakresem.
  - G (hot-seat): stan i sejw per ludzki fotel jak w A; przełączanie foteli należy do D6-33.

### C. Pozycje otwarte z obrony r1
2 (miasta-państwa i ich rozpoznanie), 3 (odwet, zerwanie rozejmu, obowiązki sojusznika, asercje wartości N2), 5 (chwile odświeżenia), 6 (test wyeliminowanych), 11 (pomiar wpływu na tury AI), K7 (testy frontu, jeśli dotknięto TS).

### D. Baza i bramki
- Dołącz świeży wip przez merge (`git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220`, potem `git merge FETCH_HEAD`), bez przepisywania historii.
- Po zmianie zestawu `rust-port/engine/tests/*.rs`: `python3 tests/suites/generate.py` w `rust-port/engine` i zatwierdź wynik; konfliktów w `tests/suites/*` nie rozwiązuj ręcznie.
- MSRV 1.88.0: kompiluje się biblioteka silnika, bridge_contract, src-tauri, client, view-model, i18n.
- Pełny `cargo test --locked --no-fail-fast` PO ostatniej zmianie kodu; clippy `-D warnings`, fmt.
- Z katalogu głównego worktree: `node tools/bramki-przed-push.mjs`; podaj kod wyjścia i pozycje niesprawdzone.
- Raporty .md zatwierdź w commicie.

## REGUŁY STAŁE D6 (wklejane do każdego dispatchu)
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim jakakolwiek rola zapisze DECISION_REQUIRED, „do decyzji człowieka” albo pytanie, sprawdza kod webu na pinie (git show 07d2fbd72:..., git grep ... 07d2fbd72 -- gra/src). Jeśli web rozstrzyga, rób dokładnie jak web i zapisz to w raporcie z plikiem i linią. Pytanie wolno zadać tylko, gdy widać konflikt, nierozwiązany problem albo coś, czego web nie przedstawia, lub gdy dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko); wtedy raport podaje, czego szukano w webie i gdzie. Pytanie „czy zrobić jak w webie” jest zakazane.

- PROCESY: maszynę dzielą trzy tematy naraz. Zatrzymuj wyłącznie własne procesy, po PID zapisanym przy starcie. Zakaz `pkill`, `killall` i `kill` po nazwie programu lub wzorcu („cargo test”, „cargo clippy”, „bramki-przed-push”): 2026-12-24 takie polecenie przerwało testy innego tematu.

## DOPISEK: reguły od wip 25752064e (2026-12-24, wszystkie role od następnego etapu)
Przed końcem tej rundy dołącz wip: `git fetch -q --depth=400 origin rust-port-wip/civ3-claude-20261220`, potem `git merge FETCH_HEAD` w tym worktree.
- KOD PO ANGIELSKU (od wip 25752064e, CI code-language.yml blokuje): w nowych i zmienionych liniach kodu (rust-port, src-tauri, tools, .github) komentarze, nazwy testów i identyfikatory po angielsku, bez polskich słów i liter. Polskie dane gry w kodzie: dopisek `i18n-allow: <powód>` w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (wolno go dopisać, należy do allowlisty). Raporty, dispatch i opisy commitów zostają po polsku. Dotyczy wszystkich linii dodanych w commitach tematu, także w poprzednich rundach: przetłumacz je bez zmiany działania. Sprawdzenie (po dołączeniu wip z tą regułą): `node tools/bramki-przed-push.mjs`, krok i18n-kod-en ma być zielony, na zatwierdzonym commicie.
- TOOLCHAIN: wywołuj wersję jawnie (`cargo +1.100.1 ...`, jak CI); nie zmieniaj `rustup default`, bo maszynę dzielą trzy tematy.
- LAS JAKO NAKŁADKA (zapowiedź D4-7 TERENY-8): wariant `PlayableTerrain::Forest` zniknie, las będzie polem `forest` kafla. W nowym kodzie nie opieraj się na Forest jako terenie: teren i las czytaj przez istniejące funkcje przyjmujące kafel, a gdy takiej nie ma, zamknij odczyt w jednej małej funkcji. Istniejących użyć nie przerabiaj; po wejściu D4-7 na wip dział przebazuje temat.

## DOPISEK, RUNDA 3 (rozstrzygnięcia działu po Operatorze r2, to samo ID)
1. tests/p4_save_load_bridge.rs jest w allowliście tylko dla testu stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele. Web po wczytaniu woła refreshFog (main.ts:46152-46153), które dopisuje widocznych właścicieli (main.ts:22528-22533), więc test ma oczekiwać stanu sprzed zapisu z jawnie wymienionymi dopisanymi kontaktami; reszta stanu wojny równa co do pola. Nie osłabiaj porównania.
2. KOD-EN: przetłumacz wszystkie linie dodane w commitach tematu; bramka i18n-kod-en ma być zielona. Dane gry po polsku, które porównujesz z webem lub pokazujesz graczowi, zostają z dopiskiem `i18n-allow: <powód>`; decyzja należy do Operatora, nie do człowieka.
3. K2: dopisz test kary za zerwanie umów (zlamana_obietnica_ai) i obowiązków sojuszników w grze przez komendę declare_war, w kolejności webu.
4. K4: sporządź listę wywołań refreshFog z pinu, pogrupowaną według zdarzenia (ruch, założenie i zdobycie miasta, koniec tury, wczytanie, start, inne), z informacją, czy port ma to zdarzenie i czy wtedy aktualizuje kontakty. Rozbieżność (a): declare_war sprawdza kontakt na zbiorze sprzed odświeżenia, jak web; usuń odświeżenie przed sprawdzeniem. Rozbieżność (b): web nie dopisuje kontaktów przy samym rysowaniu; zapytanie o klatkę ma nie zmieniać kontaktów, jeśli chwile z listy je pokrywają. Jeśli nie pokrywają, wskaż brakującą chwilę i tam ją dodaj.
5. Wiele foteli: zapis jest per fotel; wystarczy test funkcji i sejwu z dwoma fotelami. Pełny hot-seat robi poz. 33.
6. K5: dopisz testy odmowy dla celu = gracz, barbarzyńca, nieistniejący właściciel i para już w wojnie.
7. K8: zmierz wpływ kontaktów na turę AI (te same ziarno i scenariusz, 10 tur, przed i po) i opisz różnice.
8. is_city_state przez start_plan zostaje; trwałą flagę startCityState robi poz. 61. Wpisz to do listy ograniczeń.
9. diplo_list_view.rs (D3) zostaje poza tematem: dział zgłosi zmianę kształtu listy kontaktów orkiestratorowi dla D3-55. Numeracja pozostałych kluczy (aggressorFlagUntilByOwner i inne) bez zmian: decyzja o migracji id jest wstrzymana do wydania.
10. Sprawdź mutacją, że test powstawania formalnego kontaktu czerwienieje po usunięciu producenta.
11. Numeracja w zapisie kontaktów (pytanie D3, rozstrzyga web): oba zbiory zapisują id webowe, `[[idFotela, [idWłaściciela, ...]]]` (main.ts:37305-37314), człowiek = 0. Przeliczanie na id portu (człowiek = 1) tylko przez web_owner_id / rust_owner_id w player_war_session.rs. Każdy czytelnik używa read_discovered / read_established, nigdy surowego JSON. turn_war_pipeline.rs już to robi (ok. 237-241): dopisz test przez advance_turn, że po turze kontakty zostają i że faza wojny widzi kontakt z zapisu zagnieżdżonego.
12. D3-55 opiera się na `read_discovered(opaque, human) -> Result<BTreeSet<i64>, String>`: nie zmieniaj nazwy, sygnatury ani numeracji wyniku (id portu).

## ROZSTRZYGNIĘCIA PO OBRONIE RUNDY 2 (dział; bez decyzji człowieka)
A. A4 / K8: w porcie nie ma na ścieżce tury handlu AI z graczem (propozycje i handel z graczem to pozycje 88, 91 i 99), więc A4 sprawdza się tam, gdzie kontakt dziś działa: w nakładkach obrony domowej i odbicia miasta, jak web aiHasContactWith (gra/src/game/ai.ts:3555-3598, 3682). Wystarczy test funkcji nakładki z kontaktem i bez oraz mutacja producenta kontaktów. Pomiar tury 1 (różnica zero) wystarcza; pomiar 10 tur nie jest wymagany.
B. K2, kolejność obowiązków sojuszników (b') przed zmianą relacji (c): kod ma kolejność webu, przypina ją test hak_b_prim_przed_relacja_c. Obowiązki nie czytają relacji pary wypowiadający–cel, więc kolejności nie widać w wyniku gry. Test gry nie jest wymagany.
C. Pole `war` w odpowiedzi ruchu, gdy powstał kontakt, jest zmianą addytywną i wynika z webu (main.ts:31657, 13475, 22528). Przyjęte.
D. Punkty 1-7, 10 i 11 dopisku RUNDA 3, które wykonała już Obrona rundy 2, oceniać na stanie kodu; nie wymagają osobnej rundy.

## ROZSTRZYGNIĘCIA DO RUNDY 3 PO FINAL CONTROL R2 (dział; bez decyzji człowieka)
E1. Allowlista rozszerzona o rust-port/client/tests/siege_battle_client.rs, tylko test odczyt_w_trakcie_bitwy (FC r2, punkt 2): po wczytaniu oczekiwany stan z dopisanymi widocznymi kontaktami, jak web (main.ts:46152-46153, 22528-22533) i jak w p4_save_load_bridge.rs. Porównanie reszty stanu bez osłabienia. Testy rust-port/client uruchom w całości przed końcem rundy.
E2. Para już w wojnie (FC r2, punkt 1): web nie dopuszcza powtórnego wypowiedzenia (main.ts:13266-13270), więc komenda odmawia własnym kodem maszynowym i nie zmienia niczego, w tej samej i w następnej turze.
E3. Skutek obowiązków sojuszników w grze (FC r2, punkt 3) jest wymagany: ofiara z pełnym sojuszem i trzecie państwo AI, przez komendę declare_war; oczekiwanie z kodu webu (applyAllianceObligationsOnWar, main.ts:23867). Punkt B poprzednich rozstrzygnięć dotyczył tylko kolejności kroków.
E4. Nazwy testów i identyfikatory w nowych liniach po angielsku (FC r2, punkt 4). Nazwy plików i identyfikator tematu zostają.
E5. Barbarzyńca (FC r2, punkt 5): wystarczy opis w raporcie, bo stan portu nie ma jeszcze barbarzyńców; robi to poz. 9.
E6. Zmiany sygnatur w istniejących testach (p6_eliminacja, p6_zdobycie_miasta_b, p6_tura_ai_db3, p6_cred_hak_kolejnosc) są przyjęte: wynikają z nowego typu zwracanego, bez zmiany asercji. Wystarczy lista w raporcie.
E7. Test klienta z E1, lista refreshFog według zdarzeń, test zagnieżdżonego zapisu przez advance_turn i dołączenie sojusznika w grze domyka Obrona tej samej rundy 3.

## WZNOWIENIE 2026-12-30 (po limicie użycia; to samo ID i ta sama runda)
Dołączony wip e5fad4d3f; to jest baza bramek: `node tools/bramki-przed-push.mjs --base e5fad4d3f`. Logów testów nie commituj (streszczenie w raporcie wystarcza).
E8. Odświeżenie kontaktów w środku tury (po walkach w fazie AI i po stratach w turze, web main.ts:34168, 38616, 39144): przyjęte jako jawne ograniczenie tego tematu, bo faza AI nie ma dostępu do sesji widzenia. Poprawkę robi poz. 100 KONTAKTY-RESZTA. Punkt 4 dopisku RUNDA 3 jest w tej części zdjęty; nie jest to powód do FAIL.
E9. Dołączenie sojusznika przed turą 40 blokuje web (main.ts:23739), więc test od tury 40 jest właściwy. Test progu honoru w grze nie jest wymagany; wystarczy test funkcji.
