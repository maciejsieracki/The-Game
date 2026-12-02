# R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1 — tryb ręczny gracza w ciele bitwy, część A: stan i wykonanie rozkazów (zadanie #417A, krok H4/T5)

STATUS: dispatch orkiestratora. **Modele (decyzja właściciela 2026-11-27): Operator = Sonnet 5.5, Obrona = Sonnet 5.5 (zawsze ten sam model co Operator), Evaluator = Sonnet 5.5, Final Control = Sonnet 5.5** — to praca programistyczna wokół 3D (silnik), nie grafika. Skrypt `r-rustport-generic-sonnet-wf.js`. Praca w dwóch częściach: to jest część A; część B (#422) = wektory bitew z rozkazem gracza + wołający produkcyjny, startuje po integracji A.
BAZA: `origin/rust-port/parity-v2` po integracji #416 = `617185ba8` (`git fetch origin && git checkout -B <gałąź> origin/rust-port/parity-v2`; sprawdź faktyczny SHA).

## STAN ZWERYFIKOWANY NA BAZIE (orkiestrator, 2026-11-27; zasada „najpierw sprawdź, czy dług istnieje")
Dług ISTNIEJE na `617185ba8`:
- `ProdOps` (`rust-port/engine/src/domain/siege_tactics_loop.rs`, ok. :1616 i :6030) trzyma `player_order: PlayerOrder::None` na stałe; `ProdOps::perform_player_order` (:1630) zwraca tylko `perform_player_order_returns(self.player_order)`, bez wykonania treści rozkazu. Ciało odcina tryb ręczny jawnym tagiem `tryb-reczny` PRZED maszyną (:5898); `manual_mode: false` jest wpisane na sztywno w `siege_battle_session.rs:1117` i `siege_battle_adapter_body.rs:454`.
- Gotowe klocki (zintegrowane, mają wektory z pinu): `player_order_move.rs` (`perform_player_order`: `hold`/`none`/`move`, #404), `player_order_attack.rs` (`attack`/`attackMove`, #415), `player_order_siege_manual.rs` (`_performSiegeManualOrder`, #416), `player_order_move_gate.rs`, `player_order_queue.rs` (`execute_units_immediate`, trait `PlayerOrderExec`, #266), `siege_tactics_turnseq.rs` (`activation_done`, `queued_order_ids`, `player_unit_idle`), `siege_tactics_activate.rs` (:238 gałąź `scene.manual_mode && scene.is_player_side` → `perform_player_order`).
- Dług przeniesiony z #416 (Evaluator N1/N2, wiążące dla H4): wyniki `_rangedTargetInRange`, `_targetInRange`, `_siegeSafeApproach` były w wektorach #416 brane z pinu (`PinTargets`), nie z portów Rust — porty: `siege_tactics_doctrine_target.rs:330/368`, `siege_tactics_approach.rs:231`.

## GOAL (część A)
NAJPIERW web (pin `07d2fbd72`, `gra/src/battle/battleScene.ts`, `git show`/`git grep`): `_isUnitDoctrineAuto` :17621-17640, `_activateUnit` :6024-6110 (wejście do `_performPlayerOrder` :6068, reset rozkazu :6093), `_performPlayerOrder` :18280-18428, `_executeUnitsImmediate` :18578-18614, `_ensureGroupMeta` :17586, ustawianie `ru.playerOrder` (`git grep -n "playerOrder ="`).
Zadanie: w ciele bitwy (`ProdBody`/`ProdOps`) dodaj **stan trybu ręcznego i wykonanie rozkazów gracza**: (1) stan per jednostka `player_order` (typ `PlayerOrder` z #404/#415) zamiast stałego `None` oraz flaga `manual_mode`/`is_player_side` sterowalna przez API ciała (domyślnie wyłączona — dotychczasowe zachowanie i WSZYSTKIE istniejące wektory bez zmian); (2) `ProdOps::perform_player_order` liczy prawdziwy wynik przez `perform_player_order` (T3/T4/H3) z **prawdziwymi predykatami** (porty Rust zamiast wartości z pinu: warunek wpięcia z #416 N1) i aplikuje skutki (ruch/atak/oblężenie ręczne) w ciele; (3) ciało implementuje `PlayerOrderExec` dla kolejki `execute_units_immediate` (busy-gate, `mark_acted`, odświeżenie wizualiów kolejki); (4) tag `tryb-reczny` zostaje wyłącznie dla przypadków jawnie niepokrytych — wymień je w raporcie.

## DECYZJE TECHNICZNE (orkiestrator, wiążące; D-417A-1..4)
- D-417A-1: zakres = stan + wykonanie + kolejka w ciele. Poza zakresem (część B, #422): wektory bitew w czasie rzeczywistym z rozkazem gracza, wołający produkcyjny (API sesji dla UI), decyzja o ścieżce atomowej `move_order_exec && !march_incremental`.
- D-417A-2: wzorzec = kod pinu; rozbieżność = jawny raport, nie „poprawka". Nowy kod w NOWYM module (np. `siege_prod_manual.rs`) + minimalne, uzasadnione dopiski w `siege_tactics_loop.rs` (plik ma >10 tys. linii — nie przebudowuj).
- D-417A-3: **dowód = wektory KROKU z wykonania tekstu pinu na czystych funkcjach** (jak `attack_order_step_vectors.json`), bez bitew w czasie rzeczywistym (30–80 s każda; pin :6093 zeruje `playerOrder` w AUTO, a doktryna emituje tylko `move`, więc bitwy z rozkazem gracza to część B). Strażnik SHA-256 generatora `3eeeb760…` ma pozostać bez zmian; nowe tryby za flagą środowiska.
- D-417A-4: **mutanty zawsze na pliku produkcyjnym, nie na kopii funkcji w teście** (zasada z Przebiegu #416). Bramki engine fmt/clippy/pełny test.
- Budżet: cały temat (4 role) ≈ 3 h; przekroczenie = raport z tym, co jest.

## ALLOWLISTA
nowy `rust-port/engine/src/domain/siege_prod_manual.rs` (lub zbliżona nazwa) + wpis w `mod.rs`; uzasadnione dopiski w `siege_tactics_loop.rs` (`ProdOps.player_order`, `ProdBody` — tylko to, co konieczne), ewentualnie `siege_battle_adapter_body.rs`/`siege_battle_session.rs` TYLKO dla przekazania flagi (domyślnie wyłączona); nowy `rust-port/engine/tests/p4_417a_manual_mode_state.rs`; `rust-port/engine/tests/p6_k5loop_wiring_a_gen.mjs` (dopiski za flagą, strażnik SHA-256 bez zmian); nowe pliki wektorów w `rust-port/engine/tests/p6_k5loop_wiring_a_pin_vectors/`; raporty w katalogu runu. Istniejące pliki wektorów bez zmian treści. Plik spoza listy: uzasadnij w raporcie.

## KRYTERIA KOŃCA
1. Z `manual_mode` wyłączonym zachowanie ciała i wszystkie istniejące wektory (45 `vectors.json`, 288 `speed_vectors`, 40+14 `speed_change`, 74 `tower_due_order`, `move_order`, `attack_order`, `siege_manual_order`) bez regresji; pełny `cargo test` engine zielony.
2. Z `manual_mode` włączonym `ProdOps::perform_player_order` zgodny z pinem na wektorach kroku dla rozkazów `hold`/`none`/`move`/`attack`/`attackMove`/oblężenie ręczne, z predykatami liczonymi portami Rust; porównanie `fx` dla `_siegeSafeApproach` nie jest tautologią.
3. Kolejka `execute_units_immediate` wykonuje rozkazy na ciele (busy-gate, `acted`, odświeżenie wizualiów) zgodnie z pinem na wektorach kroku.
4. Progi pokrycia rozbite na podprzyczyny (`dead`, `fadingOut`, `routed`, cel = pozycja także dla `attack`) — warunek z Obrony #416.
5. Mutanty ≥ 10 na pliku produkcyjnym zabite lub jawnie równoważne z uzasadnieniem.
6. Raport z liczbami, jawną listą NIE_ZMIERZONO i mapą kroków części B (#422) z numerami linii pinu.

## BRAMKI (EXIT 0)
engine: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, pełny `cargo test --all-targets --no-fail-fast`. Wymagane ≥ 8 GB wolnego, jeden build na raz. Własny `CARGO_TARGET_DIR` w scratchpadzie tematu, usuń po bramce; env `CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`. Nie zostawiaj procesów cargo/node w tle po zakończeniu rundy.

## ZAKAZY
Brak push na `parity-v2`/deploy/integracji, brak `git add -A`, brak `#[ignore]`, brak osłabiania asercji, brak zmian w `gra/`, kontrakcie mostu, kliencie i rendererze, brak linii z nazwą modelu w commitach (dozwolona `Claude-Session:`). Commituj WIP wcześnie. Raporty: `01-operator-r1.md`, `02-evaluator.md`, `02a-obrona.md`, `03-final-control.md`; kontrakt raportu z CLAUDE.md (STATUS/DOMAIN/TEMAT/GOAL/ZMIANY-COMMIT/TESTY/BLOKADY/RUNDY/NASTĘPNY KROK/DEPLOY-PUSH).

---

## DODATEK r2 (orkiestrator, 2026-11-27 ~12:25) — po FAIL Evaluatora `1cf5ebca3` i FAIL FC `707654e47` (runda 1/5)
**BAZA r2: `707654e47`** (= `5583106a3` obrona r1 + raport FC; dostępne jako `refs/heads/rust-port-wip/417a-k5exec-h4-manual-mode-state-q1-fc`; kod produkcyjny = `72aa1f21d`; `git fetch origin rust-port-wip/417a-k5exec-h4-manual-mode-state-q1-fc && git checkout -B <gałąź> FETCH_HEAD`). Bazą kodu jest ta gałąź, NIE `parity-v2`; `parity-v2` = `617185ba8` jest jej przodkiem.
Modele r2 bez zmian: Operator/Obrona/Evaluator/FC = Sonnet 5.5 (powód braku eskalacji: FAIL wynika z niewykonanej pracy Operatora — brak wektorów — a nie z płytkiej oceny).

### Rozstrzygnięcie FC r1 (wiążące dla r2)
NAPRAW (1): brak wektorów KROKU z wykonania pinu dla ciała (kryteria 2, 3, 4): fx `_siegeSafeApproach` z pinu, kolejka `_executeUnitsImmediate` na wektorach, podprzyczyny `removed` i progi pokrycia na podprzyczyny, ciała ram_tower / tower_climb / infantry_to_tower w trybie ręcznym. ODDANE (nie ruszać): mutanty (kryterium 5 spełnione: 22 + 12 + M4/M8/M11/M12/M13–M16 zabite), blokada generała D-417A-7 (część B), `SiegeLoop` E2E z trybem ręcznym (część B #422), marsz krokowy i strona obrońcy (pokryte testami obrony).

### ZAKRES r2 (decyzja właściciela 2026-11-27: praca zawsze w dwóch częściach — r2 = pierwsza połowa pozostałej pracy; druga połowa = r3 tego samego ID)
r2 obejmuje WYŁĄCZNIE rodzaje rozkazów **hold / none / move / attack / attackMove** (bez oblężenia ręcznego i bez kolejki):
1. Nowy tryb generatora `p6_k5loop_wiring_a_gen.mjs` za flagą środowiska (np. `WIRING_A_MANUAL_BODY_STEPS=1`; strażnik SHA-256 `3eeeb760…` BEZ ZMIAN, brak zmian istniejących trybów), który wykonuje z TEKSTU pinu `_activateUnit` (ścieżka `manualMode && isPlayerSide` → `_performPlayerOrder`, `:6048-6112`, `:18280-18428`) na przygotowanych scenach i zapisuje: stan jednostek przed, rozkaz gracza, decyzję/skutki (ruch o jedno pole, atak, zdjęcie rozkazu, wartość zwracana), stan po. Sceny z różnymi: strona gracza/obrońcy, cel żywy/`dead`/`fadingOut`/`routed`/`removed`, cel = pozycja, sąsiad (atak), zajęte pole (obejście), blokada generała nieaktywna.
2. Nowy plik wektorów w `p6_k5loop_wiring_a_pin_vectors/` (np. `manual_body_step_vectors.json`) + konsument Rust w `tests/p4_417a_manual_mode_state.rs` (lub osobnym pliku `tests/p4_417a_manual_body_vectors.rs`) budujący `ProdBody` z migawki sceny pinu, wywołujący produkcyjne `plan_manual_order`/`decide_manual` (przez API ciała), porównujący z pinem bajt w bajt. Wektory minimum 600 przypadków, wszystkie wymienione rodzaje i podprzyczyny `dead`/`fadingOut`/`routed`/`removed`/cel = pozycja także dla `attack`.
3. Porównanie `fx` dla `_siegeSafeApproach` — w r2 tylko dla `attack`/`attackMove` poza murem, jeśli to w ogóle występuje; wariant przy murze = r3.
4. Mutanty na pliku produkcyjnym: co najmniej 8 NOWYCH (innych niż M1–M22 i M4/M8/M11–M16) dla gałęzi hold/none/move/attack/attackMove w konsumencie wektorów; zabite lub jawnie równoważne.
5. Bez regresji: wszystkie istniejące wektory i pełny `cargo test` engine zielony; istniejące 41 testów bez osłabienia.

**r3 (osobna runda tego samego ID, po integracji lub PASS r2):** oblężenie ręczne (`_performSiegeManualOrder` na ciele: ram_tower, tower_climb, infantry_to_tower, `_siegeSafeApproach` przy murze), kolejka `execute_units_immediate` na wektorach z `_executeUnitsImmediate` (busy-gate, `acted`, odświeżenie wizualiów).

### Kryteria końca r2
(a) tryb generatora + wektory z WYKONANIA tekstu pinu, 0 rozbieżności; (b) ≥ 8 nowych mutantów zabitych/równoważnych; (c) pełny `cargo test` engine EXIT 0 bez regresji; (d) strażnik generatora bez zmian (MD5/SHA w raporcie); (e) raport z listą NIE_ZMIERZONO i mapą r3.
Budżet r2 ≈ 2,5 h (4 role). Zakazy i bramki jak w dispatchu głównym (fmt/clippy/pełny test; ≥ 8 GB; jeden build; sprzątanie targetu).

## Uzupełnienie zakresu Final Control r2 (2026-12-02)

- **Wyzwalacz** — wznowienie na polecenie właściciela. `28f3680c9` ma Final Control r2 dla `f6cde9a26`. Kandydat `ab7071b61ba2f110390791aaad2afa29ad69e6a5` łączy ten raport, Obronę `ee919d28c` i dwa wzmocnienia asercji. Zapis `04-resume-codex.md` (`28a33c157`, zdalny czubek `c15cd7246`) podaje niezależny PASS testów celowanych dla kandydata. Szczegółowy werdykt dla dodatku do drzewa ocenianego w `03-final-control.md` wymaga utrwalenia.
- **GOAL** — przypisać niezależny wynik kontroli dodatku do dokładnego SHA `ab7071b61`. Porównać efekt Obrony i wzmocnienia asercji z uwagami 1–2 i 5 w raporcie r2. Zakres rozkazów produkcyjnych r2 wynika z DODATKU r2. Ręczne oblężenie i pełne wektory kolejki pozostają w r3.
- **Kryterium** — `rust-port/engine/src` identyczne z `28f3680c9`. Różnice względem tej bazy w czterech plikach: `02a-obrona.md`, konsument `p4_417a_manual_body_vectors.rs`, generator `p6_k5loop_wiring_a_gen.mjs`, fixtura `manual_body_step_vectors.json`. Żaden ze starych 1410 przypadków nie ubył. Kandydat porównuje także liczność i pozycje pozostałych jednostek, stan zajętości i cel `removed` na polu aktora. Zachować strażnik pinu `07d2fbd72`. Zbadać granice wyjątku utraty zajętości po ciosie. Zarejestrować ustalenia i status dla dokładnego SHA, z odczytem wyników bramki oraz własnym uruchomieniem testów celowanych.
- **Bramka i izolacja** — jedno aktywne uruchomienie Cargo na `ab7071b61` w osobnym worktree, z wolnym miejscem sprawdzonym przed startem i Rust 1.97.0. `fmt --all -- --check`, `clippy --all-targets -- -D warnings`, `test --all-targets --no-fail-fast`. Niezależna kontrola może odtworzyć testy z tej samej kompilacji, po sprawdzeniu SHA. Bramka integracji obejmuje wyłącznie drzewo, dla którego istnieje wynik tej kontroli.
- **Rola** — niezależna weryfikacja uzupełniająca po zapisanych etapach Evaluator i Obrona r2, w tym samym ID i rundzie 2/5, bez zmian kodu. Routing kontroli bez grafiki zgodnie z `04-resume-codex.md`. Raport do `03a-final-control-r2-candidate.md`. Push wyłącznie przez orkiestratora po odczycie statusu i pełnej bramki.

## DODATEK r3 — wznowienie pozostałych wektorów ręcznych i kolejki (2026-12-02)

**Wyzwalacz** — polecenie właściciela o dokończeniu #417A i integracja r2. Baza po r2: `ab7071b61ba2f110390791aaad2afa29ad69e6a5`. Wznów istniejący WIP `c15cd72463920217331c371e31c18f6800d36e6e` na `codex/rust-417a-r3-queue`, którego przodkiem jest baza. Dokumenty WIP to `04-resume-codex.md` i `05-operator-r3-wip.md`. Rundy zużyte: 2/5, start pozostałej pracy w r3 tego samego ID. Programowanie bez tworzenia grafiki zgodnie z routingiem właściciela w `04-resume-codex.md`. Role osobno i sekwencyjnie: Operator → Evaluator → warunkowa Obrona (ten sam model co Operator) → niezależny Final Control.

**GOAL** — zgodność faktycznego kroku zamówień oblężniczych w ProdBody i wykonania kolejki ProdBody z pinem WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, przy zachowaniu zachowania AUTO.

**Stan zweryfikowany** — WIP zachowuje 12 scen wejścia na mur, scenę marszu wieży oraz regresję 39/40 ms. Uwagi 1/2/5 poprzedniego werdyktu są zamknięte przez r2, więc zachowaj ich pokrycie. `p6_player_order_queue_gen.mjs` i jego wektory dowodzą kolejki w odseparowaniu. Docelowy konsument r3 ma podać kolejce prawdziwe ProdBody i porównać jej obserwowalny wynik z pinem.

**Kryteria binarne**

1. Z pinu `gra/src/battle/battleScene.ts` wykonaj `_performSiegeManualOrder` i właściwe ścieżki ciała, w szczególności ram_tower (:8022), tower_climb (:8056), infantry_to_tower (:8087) i `_siegeSafeApproach` (:8107). Zachowaj istniejące wektory wspinania i marszu wieży. Dla nowego pokrycia pokaż przypadki skutku oraz odrzuconego lub niewykonalnego ruchu, o ile dana gałąź pinu je dopuszcza. Konsument uruchamia produkcyjny port w ProdBody i porównuje skutek, stan, pozycję i zajętość w zakresie tego kroku. Wektory liczą oczekiwane efekty z pinu, bez dostarczania ich do decyzji Rust.
2. Przypadki bezpiecznego podejścia przy murze sprawdzają faktyczny proponowany cel i wynik użycia predykatów Rust na wejściach z pinu. Gdy API ciała w r3 umyślnie kończy się na decyzji, dowód zakresu kończy się na wyniku decyzji i jej argumentach. Wykonanie przez produkcyjną ścieżkę UI→sesja→SiegeLoop oraz blokada generała należą do #422. Jeśli brak produkcyjnego wykonania kroku samego ciała uniemożliwia porównanie celu z efektem pinu, opisz dokładnie granicę i sprawdź kontrakt pierwotnego dispatchu.
3. Dla `_executeUnitsImmediate` (:18578–18614) porównaj z wykonaniem pinu co najmniej stan przed i po wejściu, busy-gate z odroczeniem do 40 ms, obsługę zakończenia aktywacji, `acted` i odświeżenie kolejki. Rust po stronie testu używa autentycznego `ProdBody` oraz istniejącego sterownika kolejki. Odtwórz fixtury z pinu i zapisz hashe.
4. Zero rozbieżności dla zadeklarowanego zakresu, mutacje na produkcyjnym konsumencie, zachowana asercja SHA-256 tekstu pinu, brak osłabienia dotychczasowego pokrycia. Bramki engine `fmt --all -- --check`, `clippy --all-targets -- -D warnings`, `test --all-targets --no-fail-fast`. Wymagania dysku i jeden build jak powyżej.
5. Raport Operatora z dokładnym SHA, plikami, licznikami, pozostałymi odchyleniami i mapą dla #422. Sprawdź każdy efekt portu na bazie przed zmianą. Zmiany produkcyjne ogranicz do udowodnionej luki z tego dispatchu.

**Allowlista** — pierwotna dla #417A i dozwolona w dodatku r2. W r3 także `rust-port/engine/tests/p6_player_order_queue_gen.mjs`, nowa fixtura tych kroków i celowany konsument `rust-port/engine/tests/p4_417a_manual_queue_vectors.rs`, jeżeli użycie istniejącego konsumenta wymagałoby mieszania odrębnych kontraktów. Istniejące fixtury i tryby generatorów zachowują sygnatury oraz wyniki. Zakres zmian ograniczony do `rust-port/engine` i raportu runu. Przed przekazaniem kolejnej roli odczyt raportu i SHA.

## DODATEK r4 — kwalifikacja zakresu r3 po wyniku kompilacji (2026-12-02)

**Wyzwalacz** — po przywróceniu zasobów zdalny kandydat `d013ce101673db788d3c6ae63d5b0135213d1d6c`, drzewo engine `0a42f32778ef7e6dc06a28d049354e6629a0aeec`, ma format i pobranie zależności EXIT 0. Uruchomienie `cargo +1.97.0 test --offline --test p4_417a_manual_body_vectors --test p4_417a_manual_mode_state --no-fail-fast` zakończyło się EXIT 101, `E0271` w `p4_417a_manual_mode_state.rs:1231`. Indeksowanie `queue[idx]` w wywołaniu `unit_ref` wymaga jednoznacznego typu indeksu i konwersji do `&str`. Bramka wystartowała przy 14 837 751 808 B wolnych.

**BAZA i licznik** — wznów istniejącą gałąź tematu na `d013ce10`. Zakończono r3/5 bez kwalifikacji, więc korekta Operatora liczy się jako r4/5. Merytoryczny zakres r3 i jego allowlista pozostają wiążące. Użyj sekwencji Operator → Evaluator → warunkowa Obrona → niezależny Final Control.

**GOAL i kryterium** — doprowadzić dokładnie ten zakres do kompilacji i zielonych zestawów, zachowując istniejące wektory i zachowanie AUTO. Potwierdź E0271 i popraw typowanie testu. Jeżeli po kompilacji wystąpią inne realne rozbieżności, napraw je według wykonania pinu i dowodu produkcyjnego. Nie osłabiaj asercji. Domknij fmt, testy celowane, Clippy, pełny test i mutacje wymienione w raporcie Operatora. Zachowuj wyniki, dokładne SHA i jawny opis rozbieżności. Produkcyjne UI, sesja, SiegeLoop i marsz bezpiecznego podejścia należą do #422. Jeden build, minimum 8 GB przed startem Cargo.
