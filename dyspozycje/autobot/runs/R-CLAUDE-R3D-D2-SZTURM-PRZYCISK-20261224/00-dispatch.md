# DISPATCH R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224 (dział D2 OKNO, pozycja D2-44)
TEMAT: R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Pozycja 44 rejestru D2, przydzielona przez orkiestratora po Final Control D2-8: okno 3D umie już poprowadzić szturm, ale nikt nie wysyła StartSiegeStorm, więc gracz nie ma jak go zacząć.

## KONTEKST
- Silnik: StartSiegeStorm { city_id, unit_id } (rust-port/engine/src/bridge.rs:155-159), odpowiedź State + siegeBattle. Bitwę otwiera i prowadzi okno 3D (gpu3d/siege_lead.rs, D2-8), po Finish wysyła do main map3d://state-changed.
- Front ma przeniesione, lecz niezamontowane: ui/cityAttackChoice.ts, ui/siegeMapPanel.ts (podpięte tylko w ui/portLevel1a.ts) i ui/preBattle.ts (ui/portCycles.ts). Konstruktor startSiegeStorm jest w controller/bridgeTypes.ts i commands.ts.
- Klik obcego miasta w oknie 3D: gpu3d/map_click.rs foreign_city i attacks_city (dziś brak rozkazu i brak zdarzenia). Wzór kanału okno 3D → main: city_pick.rs + controller/cityPick.ts (D2-43, D2-46), state_event.rs + mapStateEvents.ts (D2-30), mapPress.ts (D2-47).
- Silnik NIE ma komend „oblegaj” i „odstąp” (pozycja D6-35, w toku u innego działu) ani budowy machin z mapy.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Web, pin 07d2fbd72 (tylko git show): gra/src/main.ts launchSiegeStormFromMap (36799-37019), offerCityAttackChoice (18154), siegePanelActions (17950), klik miasta wroga (32395-32604); resolveEnemyCityClick (map-attack-city.ts), classifyCityAttack (mapSiegeDetect.ts), ui/cityAttackChoice.ts, ui/siegeMapPanel.ts, ui/preBattle.ts. Silnik: warunki i kody odmowy StartSiegeStorm (domain/siege_battle_apply.rs).

## GOAL
Gracz, który ma zaznaczoną jednostkę przy obcym mieście z murem, klika to miasto w oknie 3D, dostaje w main ten sam wybór co w web i przyciskiem szturmu zaczyna bitwę, którą okno 3D odtwarza do końca.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-szturm.md: każda droga do szturmu w web (klik wroga z zaznaczoną jednostką, panel trwającego oblężenia, wybór ataku; dalej preBattle: pole bitwy, auto, anuluj) oraz każdy warunek i komunikat odmowy → web (plik:linia) → silnik (co przyjmuje) → port (plik:linia) → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Klik obcego miasta w oknie 3D otwiera w main wybór w tych samych warunkach co web (sąsiedztwo, wojna, mur, rodzaj jednostki, mgła); w pozostałych zachowanie bez zmian. Klik sam nie zaczyna bitwy i nie zmienia stanu.
3. Szturm idzie dokładnie tą drogą co w web: jeśli web pokazuje preBattle, pokazuje je i port, z danymi z silnika. Danych, których silnik nie podaje, nie wyliczaj we froncie i nie zmyślaj: BRAK ŹRÓDŁA w tabeli, a brakujące pole wskaż dokładnie jako kandydata na zadanie silnika. Jeżeli przez to preBattle nie da się pokazać uczciwie, szturm rusza z okna wyboru i jest to zapisana RÓŻNICA.
4. Przed StartSiegeStorm front sprawdza, że okno 3D działa i jest widokiem w użyciu (get_map_view: available i view = 3d). Bez niego bitwy nikt nie prowadzi, a silnik blokuje koniec tury: wtedy komenda NIE jest wysyłana, a gracz widzi powód. Jeśli stan okna nie daje się ustalić, też nie wysyłaj.
5. Komenda idzie raz (podwójny klik, Enter i klik naraz), z właściwym city_id i unit_id oraz bieżącą sesją; zmiana sesji, końca tury albo stanu między otwarciem okna a kliknięciem nie wysyła nieaktualnego rozkazu. Odmowa silnika pokazuje komunikat i nie zostawia okna ani bitwy w zawieszeniu.
6. Po przyjęciu szturmu okno wyboru znika, okno 3D dostaje fokus tak, by działały V, H i P, o ile pozwala na to istniejąca komenda focus_map3d; po bitwie main odświeża się zdarzeniem z D2-8 (bez drugiego odświeżenia).
7. „Oblegaj”, „Odstąp” i machiny: przyciski nie udają działania. Bez komendy silnika są nieaktywne z wyjaśnieniem albo ich panel się nie otwiera; opisz wybór i różnicę wobec web, wskaż D6-35 jako źródło.
8. Zachowanie Escape, klawiszy i kliku poza oknem jak w web; okno wyboru nie psuje D2-43, D2-46 i D2-47 (testy zielone, żaden nie usunięty ani osłabiony).
9. Test całej drogi od wejścia okna 3D (WindowInput, prawdziwy silnik, sesja z miastem z murem) przez zdarzenie (wspólny fixture w testdata) i prawdziwy main.ts do komendy StartSiegeStorm, którą prawdziwy silnik przyjmuje i okno 3D otwiera. Podział na dwie połowy ze wspólnym fixture jest dozwolony, ale komenda z połowy frontu ma być tą samą, którą dostaje silnik w teście Rust. Testy czerwienieją po cofnięciu poprawki. Wygląd okna: zrzut z Chromium na prawdziwym main.ts, obejrzany. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{map_click.rs,state_event.rs,city_pick.rs,siege_tests.rs}, jeden nowy plik w src-tauri/src/gpu3d/ i src-tauri/src/gpu3d/testdata/**, src-tauri/src/gpu3d/runtime.rs (tylko World::click, obsługa jego wyniku i testy), src-tauri/src/gpu3d/mod.rs (najwyżej deklaracja modułu), src-tauri/frontend-v2/src/controller/{cameraFocusPanels.ts,cityPick.ts,commands.ts,mapView.ts,sessionEvents.ts} oraz nowe pliki controller/ dla tego tematu, ich testy, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, src-tauri/frontend-v2/src/i18n/** (tylko nowe klucze, jeśli są potrzebne), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224/**.
frontend-v2/src/ui/**: bez zmian (1:1 z web); niezgodność z web zgłoś.
NIE: siege_lead.rs, battle.rs, camera.rs, scene.rs, renderer, lib.rs, rust-port/, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-szturm-przycisk, baza 8c94da3f27cd1a378ad96685ff724420341e0a15 (scalenie lokalne: wip 36aa09dee, -fc D2-8 f09c07a62 i D2-47 f8020368b0 wraz z D2-46; konflikt D2-8 z D2-47 w World::click rozwiązany z zachowaniem obu stron). Zakres liczony względem tej bazy; temat wejdzie na wip po tamtych. Równolegle D2-6 (runtime.rs pod cfg(test), mod.rs) i D2-47: wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-wyciek-resize i claude-wip/d2-armia-lista. Zmiana w runtime.rs ma być jak najmniejsza.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam woła startSiegeStorm albo sam wstrzykuje kontekst oblężenia, nie dowodzi, że gracz dojdzie do szturmu z mapy. Komponent wyglądający jak w web, zasilony zmyślonymi liczbami, jest gorszy niż jego brak.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-szturm-przycisk-fc → integracja orkiestratora.
