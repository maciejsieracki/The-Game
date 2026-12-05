# Plan podziału portu Rust/Tauri między cztery czaty — P0–P11

> **Snapshot historyczny.** Zachowuje podział faz i zależności z 4 grudnia. Reguły operacyjne, aktualne role, cztery aktywne karty, kolejki 20+, komunikacja w czatach, cykl 15 minut i integracja przez CIV-0 są w [obowiązującym profilu portu](https://github.com/maciejsieracki/The-Game/blob/rust-port/parity-v2/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md); sprzeczne fragmenty niżej nie są bieżącą dyspozycją.

Data: 2026-12-04. Właściciel nadrzędny: CIV-0 (obecny czat). Cztery nowe, oddzielne czaty: CIV-1…CIV-4. Podstawa faz: `04-PLAN-PORT-P0-P11-STATUS.md`. Wykonawczy rejestr 32 napraw i bramek: `03-GOAL-NOC-RUST-SNAPSHOT.md`.

> **Stan operacyjny:** dalsze role strategiczne w tym historycznym podziale nie są bieżącymi dyspozycjami. Na 2026-12-04 aktywne są 20 zadań implementacyjnych zapisanych w `agents/CIV-1.md` … `agents/CIV-4.md`. Uniwersalna instrukcja i komendy 1–3 są w `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md`. CIV-0 koordynuje/ocenia; użytkownik końcowo integruje i publikuje produkt.

## Zasada podziału

Nie dzielimy po dużych domenach ani nie przydzielamy jednego czatu do P0, a innego do P11. Każda faza P0–P11 jest dzielona na cztery równoległe, współzależne produkty:

1. CIV-1 ustala prawdę źródłową: WEB pin, zachowanie, kontrakt, wejścia/wyjścia i oracle.
2. CIV-2 odpowiada za ograniczoną regułę/stany Rust core po zatwierdzeniu kontraktu.
3. CIV-3 odpowiada za produkcyjną ścieżkę caller/runtime/Tauri/UI/scene, która czyni regułę osiągalną.
4. CIV-4 buduje i uruchamia dowody: testy, niezależne kontrole, Cargo/scene/perf/package gates.

CIV-1 nie bierze całego P6 jako audytu: CIV-0 rozbija oracle na karty konkretnych funkcji. CIV-2 nie dostaje całej ekonomii: kontrakt #310, state rule, city tick i research są osobnymi kartami; zwykły `AdvanceTurn`, W7 producer/retry i atomic settlement idą jako osobne caller cards CIV-3. CIV-4 nie jest autorem produkcyjnych zmian, które certyfikuje.

Każda karta ma jednego operatora i osobną ocenę. Evaluator to jeden z trzech pozostałych czatów CIV-1/2/3, nigdy autor. CIV-4 robi Final Control po Evaluatorze. Dla kart, w których CIV-4 sam dodał harness/fixture, CIV-0 albo nieautor CIV-1/2/3 wykonuje osobny FC. Jeden kandydat = jeden pisarz, osobny worktree/allowlista, żadnego równoległego edytowania tej samej ścieżki.

## Macierz przydziału w każdej fazie

| Faza | CIV-1 — WEB/kontrakt/oracle | CIV-2 — Rust core | CIV-3 — caller/runtime/3D | CIV-4 — walidacja/bramki |
|---|---|---|---|---|
| **P0 Pinning i kalibracja** | WEB/source pin, exact inputs i lineage fixture | exact HEAD, Rust base/API i istniejące moduły | branch, Tauri/runtime entry points, zwykła ścieżka startu | dirty-state manifest, disk/Cargo preflight, baseline receipts |
| **P1 Audyt i reference pack** | WEB call graph, dane, kolejność i reguły | source→Rust map dla każdego małego zakresu | UI/commands/DTO→normalny caller path | macierz WEB→Rust→scenario, fixture freshness i uncovered cases |
| **P2 Kontrakt domeny i Tauri** | wejścia/wyjścia/defaults/errors/owner/lifetime z pina | domain types, invariants, validation, atomic state transition | DTO/commands/events do zwykłej sesji | contract tests, odmowy, atomicity i mutation negatives |
| **P3 Fundament, dane i assety** | data/asset provenance, hash i schema z WEB | typed loaders, catalog i data-driven core rules | runtime resource/asset load bez placeholderów | hash/schema/regression i reproducible build inputs |
| **P4 Model świata i renderer (3D)** | pełny WEB oracle terrain/map/river/viewport/LOD | CPU terrain/mapgen/river logic na małych kartach | Session→RenderClient→native frame, GTK/GPU/viewport | CPU/GPU/native scene, pixel/LOD controls, receipts |
| **P5 Frontend/UI 1:1** | bieżące WEB flow, screenshot/source behavior i drift | view-model/domain-state producer potrzebny widokowi | normalny UI/controller/bridge do komend | screenshot/interaction regressions na exact pinie |
| **P6 Gameplay core — największą fazę dzielimy na karty** | oracle dla pojedynczej reguły; osobne current-pin REPIN i fixture | pojedynczy Rust domain/state slice: #310 contract/adapter, unit/city/economy/culture/research/combat rule | oddzielny zwykły caller: #304 `AdvanceTurn`, W7 request/retry/settlement, AI/barbarian producer, movement/capture albo session/mapgen wiring | focused test/evidence, niezależny evaluator, Final Control i Cargo po slocie. P6 nigdy nie trafia w całości do jednego czatu |
| **P7 Rust↔Tauri↔frontend** | oracle dla zwykłej akcji, save/load i skutków | domain result, trwały owner state i atomic writeback | normalny Tauri request/event/session/map/render path | E2E bridge/session/save/load na exact SHA |
| **P8 Full parity pass** | aktualna seed/config/scenario matrix i klasyfikacja WEB findings | tylko potwierdzona Rust divergence, mały patch | wykazanie flow przez zwykły UI/runtime | regression matrix, negative controls, findings→fix→evidence→readback |
| **P9 Functional integration** | exact expectations i source refs dla kandydata | zamrożone engine patches, bez samodzielnego merge | wykazanie call chain na wskazanym SHA; CIV-0 ocenia kandydata i przygotowuje zalecenie, użytkownik integruje | re-run exact gates i independent Final Control |
| **P10 Wydajność** | workload i metryki odpowiadające WEB/use-case | CPU/RSS/core profiling i zachowawcze optymalizacje | Tauri startup/frame/input profiling | powtarzalny harness, baseline, variance i progi; dopiero po P9 |
| **P11 Packaging i dostarczenie** | source/data/assets/license manifest | engine/save/migration consistency w release build | Tauri/frontend package i clean runtime launch | clean install, platform receipts, package hashes; brak publikacji bez osobnej zgody |

## Karty wykonawcze z backlogu 1–32

| Zakres | Operator właściwego slice | Wkład pozostałych czatów | Aktualna granica |
|---|---|---|---|
| #1 W9 B / #2 #422 / #5 W7 adapter gate / #18 #410 | CIV-3 dla zwykłej ścieżki build/runtime; CIV-4 jako gate owner | CIV-1 source/inputs; CIV-2 engine/API boundary; CIV-4 exact SHA/ELF/full receipts | HOLD-space; W9/#422 wymagają ok. 8 GiB preflight |
| #3–4 DYSTANS C | CIV-1 wykazuje osiągalny WEB trigger; CIV-3 jest osobnym caller ownerem po zatwierdzonym triggerze | CIV-2 existing Rust domain semantics; CIV-4 test bez sztucznego triggera | #3 BLOCKED-contract; #4 DEP-3 |
| #6–8 W7 AI–AI | CIV-1 oracle ofert; CIV-2 valuation/atomic domain rule; CIV-3 ordinary-turn request/retry/settlement caller | CIV-4 exact current-tree gates i negatywne/retry cases | #6 OPEN-current-tree; #7 DEP-#310; #8 DEP-7/#304 |
| #9–14 #310/#304/P6.16/P6.17 | #310 owner contract CIV-1, Rust adapter/domain CIV-2, ordinary-turn consumer CIV-3 | CIV-4 API/targeted gates; CIV-1 osobne WEB snapshoty culture/research | #9 BLOCKED-owner; kolejne zadania DEP/HOLD zgodnie z board |
| #15 P6.19/#182 | CIV-1 source/capture/defeat contract; CIV-3 producer/caller po uzyskaniu owner contract | CIV-2 battle result/state rule; CIV-4 independent current-tree gate | Static FC PASS-WITH-NOTES, implementacja OPEN: brak Rust barbarian owner/producer i battle-result→defeat contract |
| #16–21 #403/RIVER-SCENE/#421 | CIV-3 non-scene wrapper lub native scene/session na rozdzielnych kartach | CIV-1 oracle; CIV-2 frame/map state; CIV-4 native/scene controls | #17–20 OPEN/DEP; #21 BLOCKED-register |
| #22–29 M18 mapgen i river-relief | CIV-1 exact WEB call/oracle; CIV-2 pojedynczy CPU helper; CIV-3 loop/caller/normal session wiring | CIV-4 fixture, independent 3D review, Cargo gate | tylko jedna karta 3D ACTIVE; Cargo HOLD-space |
| #30–31 placement + normal map/session/save/render | CIV-2 exact placement/data rule; CIV-3 normal session/renderer caller | CIV-1 source placement oracle; CIV-4 full scene/save evidence | DEP-29 i DEP-30 |
| #32 REPIN trade/corruption | CIV-1 aktualny pin/oracle/fixture; CIV-2 wyłącznie potwierdzony helper gap; CIV-3 ordinary-turn consumer zależny od #304 | CIV-4 brak regresji / FC | Audyt PASS-WITH-NOTES; helper mismatch 30/31 i consumer pozostają OPEN→#304 |

## Aktywne kolejki implementacyjne — każdy ma własny plik GitHub

Baza kodu przypisana do aktywnych kolejek: `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Ten dokument pozostaje referencją; wykonywalne pięć kroków, allowlisty i raporty są wyłącznie w indywidualnych plikach. Uniwersalny komunikat i komendy `1`/`2`/`3` są w `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md`.

| Czat | Nazwa / karta | Model | Zakres | Osobisty kanał |
|---|---|---|---|---|
| CIV-1 | Frontend produktu / P5.13 | GPT-6-Luna/Medium | frontend-v2: Tauri transport, start sesji, komendy/eventy, mapa/frame, save/load | `agents/CIV-1.md` |
| CIV-2 | Rust core / #15 P6.19 | GPT-6-Luna/Medium | barbarian producer, atak/capture, ordinary defeat writeback | `agents/CIV-2.md` |
| CIV-3 | Tauri i scena 3D / P4.10–P4.14 | **GPT-6.2-Sol/High** | normalny runtime `RenderClient`, mapa/rzeki i scena GPU/native | `agents/CIV-3.md` |
| CIV-4 | Tauri build i uruchomienie / P5.13 | GPT-6-Luna/Medium | frontend lifecycle, build scripts, assety i desktop package | `agents/CIV-4.md` |

CIV-0 analizuje raporty i przygotowuje zalecenia integracyjne. Użytkownik wykonuje końcową integrację produktu do gry i publikuje ją na GitHubie.

## Równoważenie obciążenia

- CIV-0 liczy ACTIVE/REVIEW, zależności i szacowany rozmiar S/M/L. Każda karta L jest dzielona na minimum dwie karty M/S; żadnemu agentowi nie przypisuje się całego P6, P7 ani całej ekonomii.
- Rozkład pracy jest przez fazy, nie przez „jeden agent = jedna domena”: każda z faz P0–P11 przydziela konkretny rezultat czterem czatom. W P6 owner rule i ordinary-turn caller są zawsze rozdzieleni między CIV-2 i CIV-3.
- Maksymalnie cztery czaty ownerów aktywne, jedna karta 3D aktywna naraz i jeden proces Cargo. Review czwartego czatu jest osobną rolą i nie edytuje kandydata.
- Jeżeli karta czeka na kontrakt, oracle, review lub miejsce, jej owner bierze następną niezależną kartę tylko po wpisie CIV-0; nie powiela tej samej pracy.
- Model przypisujemy do konkretnej karty, nie na stałe do nazwy czatu: 3D = GPT-6.2-Sol/High; poza 3D operator/preflight/test-authoring = GPT-6-Luna/Medium; evaluator/FC poza 3D = Luna/High. CIV-4 przełącza na High wyłącznie dla review, na Sol/High dla review 3D.
- Status PASS wymaga kompletu 11/11 dla dokładnie określonej karty. Static PASS, raport bez Cargo albo PASS-WITH-NOTES nie oznacza zintegrowanego systemu ani pełnego P0–P11.


## Raportowanie i integracja — kanały indywidualne

Każdy czat CIV-1…CIV-4 ma osobny plik `agents/CIV-x.md`, który jest jedynym kanałem raportów i dyspozycji między CIV-0 a tym konkretnym czatem. Nie ma wspólnego pliku wymiany. CIV-x raportuje własną sekcję; CIV-0 analizuje i zapisuje dalsze polecenie tylko w tym pliku. Godzinowy odczyt wykonuje się wyłącznie podczas aktywnego czatu — platforma nie budzi czatów w idle.

CIV-x może przygotować PR zawierający zmianę wyłącznie własnego pliku komunikacji. Brak uprawnień: wypisać raport, a CIV-0 publikuje go. Żaden CIV-x nie integruje produktu ani nie scala PR do `main`. CIV-0 odbiera exact base/candidate SHA lub patch/bundle z manifestem, sprawdza zakres i bramki, a następnie przekazuje użytkownikowi zalecenie integracji. Użytkownik wykonuje końcowe wdrożenie do gry i publikację na GitHubie.
