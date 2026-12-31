STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT: stan końcowy 3dac6dc8ac (gałąź claude-wip/d3-karta-budynku). Kontrola na świeżym worktree --detach 3dac6dc8ac (usunięty po raporcie). Baza tematu: fcd22e8bea. Zakres: 28 plików poza runs/ (allowlista w 00-dispatch.md). Poza literą allowlisty (decyzja FC, zarzut 4): rust-port/engine/Cargo.toml (+[[test]] building_card_web_vectors), src-tauri/frontend-v2/tools/dom-harness/{i18n-panels-entry.ts, mutate-i18n-panels.mjs, mutate-c4.mjs, run-c4.mjs, run-repin-ui2d.mjs}, tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.test.mjs. gra/ nietknięte, lib.rs nietknięty, bridge_contract.cjs nietknięty (zgodnie z rozstrzygnięciem r3 pkt 2). Nie ma commita kontrolnego.
TESTY: pomiary na 3dac6dc8ac (szczegóły w tabeli K1).
 - tsc --noEmit: kod 0
 - npm run check: kod 0 (verify-repin-r4-exclusions: wyłączeń=2360, niezgodnych=0)
 - node --test (frontend-v2, wszystkie *.test.mjs z repo): 869 testów, 863 pass, 0 fail, 6 skipped
 - harness:i18n: PASS, kod 0
 - harness:i18n:mutate: nie uruchomiono
 - cargo +1.100.1 test (rust-port/view-model): kod 0
 - cargo +1.100.1 test --test bridge_contract --test building_card_web_vectors (engine): kod 0, bridge_contract 67 passed, building_card_web_vectors 1 passed (building_card_rules_match_pinned_web_vectors)
 - cargo +1.100.1 test --no-fail-fast (engine): przerwane przez kontrolę po 41 plikach testowych: 2292 passed, 0 failed (pełny przebieg nie dokończony)
 - bramki-przed-push.mjs: KOD 1, WYNIK CZERWONA. Jedyna czerwona bramka: i18n-kod-en (15 błędów, nowy kod po polsku w liniach tego tematu, patrz ustalenie 1 w FINDINGS)
 - git diff --check fcd22e8bea 3dac6dc8ac: kod 0
 - mutacja w buildingAdapter.ts (const happiness = rules.yieldAtDisplayLevel.zadowolenie ?? null): node --test buildingCardRules.test.mjs -> pass 5, fail 2; plik przywrócony (git status czysty)
 - Nie uruchomiono w tej kontroli: fmt --check, clippy -D warnings (view-model, engine), cargo +1.88.0 check --locked (engine; bramki-przed-push z cargo-locked dało ZIELONA), pełny cargo test (src-tauri --lib, client, renderer), harness:repin-ui2d, harness:c4 i mutacje, npm ci w wt-karta (kontrola używała własnego npm ci w worktree kontroli).
BLOKADY: (1) bramki-przed-push czerwona: i18n-kod-en. Zdanie Operatora "bramki-przed-push kod 0" nie potwierdza się na 3dac6dc8ac. (2) Kryterium 5 niespełnione do czasu zielonych bramek. (3) Zmiany poza allowlistą i przyrost ledgera do decyzji FC. (4) Civ bonusy: luka nazwana, do decyzji FC.
RUNDY: 3/10 (raport kontroli dla rundy 3; wynik FAIL, wymagana kolejna runda Operatora)
NASTĘPNY KROK: runda 4 Operatora (ten sam TEMAT): przetłumaczyć na angielski komentarze, nazwy testów i literały wskazane w ustaleniu 1; powtórzyć bramki-przed-push do kodu 0; dokończyć pełny cargo test engine, fmt, clippy, cargo +1.88.0 check --locked oraz src-tauri/client/renderer; zapisać pomiary. Decyzje FC w ustaleniach 3, 4, 7, 8, 9.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty (rozstrzygnięcie per numer)

1. NAPRAW — zarzut potwierdzony w poprzedniej wersji, poprawka działa: w tools/dom-harness/i18n-panels-entry.ts nie ma importu MOCK_BUILDING_CARD_RULES (jedyne wystąpienie to komentarz w linii 39), jest lokalny HARNESS_BUILDING_CARD_RULES (linia 40), provider po destroy to `() => null` (linia 596). harness:i18n: PASS, kod 0. Wada z tej samej rundy: nowy komentarz (linia 39) i literał mutate-i18n-panels.mjs:191 są po polsku — patrz ustalenie 1.

2. NAPRAW — zarzut potwierdzony, poprawka działa: buildingAdapter.ts:286-296 czyta rules.zadowolenieAtDisplayLevel (null -> wiersz pominięty, zgodnie z webem 07d2fbd72 buildingAdapter.ts:370-377: `if (!buildingGivesHappiness) continue`) i rules.zadowolenieScale. Silnik: building_card_view.rs:307-318 liczy happiness z bazy/przyrostu i dajeSzczescie. Test: buildingCardRules.test.mjs:93-105 (dwa przypadki), mutacja czerwieni 2 testy (zmierzone). Parytet c4 z pinem edb8fb56 (213 różnic wg rozliczenia Operatora) nie został zmierzony ponownie: DO DECYZJI CZŁOWIEKA (FC), patrz ustalenie 3.

3. DO DECYZJI CZŁOWIEKA (FC) — ledger buildingAdapter zmierzony względem bazy fcd22e8bea: 83 wpisy -> 147 (+64), suma wyłączeń verifiera 2296 -> 2360 (+64). Rozkład klas: komentarze 7->15 (+8), struktura_nawiasy 2->13 (+11), kod_portu_lokalny 19->68 (+49), odczyt_pola_dto 10->7 (-3), zapytanie_silnika 1->0 (-1), pozostałe bez zmian. Rozliczenie Operatora "124 -> 147" dotyczy tylko rundy 4 (+23). Przyrost +49 kodu portu to lokalne formatery Szczęścia, których pin 86d510c6 nie ma; wzrost wyłączeń zmniejsza siłę weryfikatora parytetu. Verifier: npm run check kod 0, test verifiera 54/54. Decyzja FC: akceptacja przyrostu z uzasadnieniem albo przeniesienie formaterów do wspólnej, weryfikowanej funkcji.

4. DO DECYZJI CZŁOWIEKA (FC) — zakres. Potwierdzone: rust-port/engine/Cargo.toml +4 linie ([[test]] building_card_web_vectors) i pięć plików dom-harness oraz repin-r4-exclusions.json / verify-repin-r4-exclusions.test.mjs są poza literalną allowlistą 00-dispatch.md (allowlista: src-tauri/frontend-v2/src, testy silnika, bridge.rs, domain/*_view.rs, view-model/src, lib.rs, bridge_contract.cjs, runs/). Każdy z nich jest wymagany przez bramkę (test wektorów, harness i18n, verifier). lib.rs nietknięty — zgodne. Akceptacja zakresu: decyzja FC.

5. NAPRAW — zarzut potwierdzony w części: po poprawkach rundy 4 nie wszystkie bramki są zielone. bramki-przed-push.mjs: kod 1 (i18n-kod-en). Pozostałe zmierzone bramki zielone (patrz TESTY). Rozliczenie Operatora "bramki-przed-push kod 0" jest nieprawdziwe na tym stanie. Nie zmierzone: fmt, clippy, cargo +1.88.0 check --locked (bramka cargo-locked z bramki-przed-push zielona), pełny cargo test engine (częściowo: 2292 passed, 0 failed), src-tauri --lib, client, renderer.

6. NAPRAW — zarzut potwierdzony, poprawka działa: buildingCardRules.test.mjs ma przypadki Szczęścia (ENGINE_RULES z zadowolenieAtDisplayLevel != yieldAtDisplayLevel.zadowolenie) i mutacja czerwieni (zmierzone). Nazwy tych testów (linia 93, 104) są po polsku i wpadają w bramkę i18n-kod-en — patrz ustalenie 1.

7. DO DECYZJI CZŁOWIEKA (FC) — prefetch: zmierzono w kodzie, nie w runtime. cityPanelMount.ts:239-260: primeBuildingCards buduje zapytania dla każdego budynku katalogu: poziomy 1..maksPoziom z hasCity=true plus podgląd bez miasta (sumarycznie 107 zapytań wg Operatora, nie zmierzone). Zapytania idą Promise.all, cache jest czyszczony w end() (linia 265), przed każdym show (linia 322) i ustawiany po odpowiedzi (329). Odświeżenie (refresh -> show) i zmiana sesji (sessionGeneration) kończą się czyszczeniem; wartości w czasie ładowania to "—". Ustalenie dodatkowe (nie było w zarzucie): karta budynku otwierana poza panelem miasta (renderer.ts buildEntityCardData('building') przez linkTo z technologyAdapter.ts:188, 292) nie ma primowanego cache, więc wiersze Plonów pokazują "—". Dispatch r3 pkt 1 zaakceptował model "cache tylko z panelu", ale cel tematu mówi o wartościach karty: decyzja FC, czy to jest akceptowalna luka i czy ją nazwać.

8. DO DECYZJI CZŁOWIEKA (FC) — repin-ui2d nie był uruchomiony w tej kontroli (nie jest bramką kryterium 5). Parytet c4 (213) i repin-ui2d (390 wg Operatora, bazowe 318) wymagają decyzji FC o przyroście 72 różnic grupy building, które Operator przypisuje wierszowi Szczęścia względem pinu 86d510c6.

9. DO DECYZJI CZŁOWIEKA (FC) — civBonusy. Stan kodu: rust-port/view-model/src/building_card.rs:19-23 definiuje GAP_CIV_BONUSY i KNOWN_BUILDING_CARD_GAPS; DTO gaps (view-model:113) i walidacja (view-model:188-190) przenoszą nazwę; building_card_view.rs:15 i :337 dokumentują lukę. Silnik ma helper civ_bonusy_for_civ_key (rust-port/engine/src/domain/economy_city_fns.rs:249), ale nieużywany w karcie; BuildingCardQuery (building_card_view.rs:61-70) niesie tylko owner_id, bez klucza cywilizacji. Dispatch r3 pkt 3 warunkowo nakazuje dodać markery, jeśli stan sesji niesie cywilizację właściciela i silnik ma markery. Operator stwierdził spełnienie warunków, ale nie zaimplementował — to rozbieżność z dispatchem, nie tylko decyzja o zakresie. Kryterium 1 jest spełnione literalnie (luka nazwana w DTO), ale karta nie pokazuje nazwanej luki w UI.

## Ustalenia do naprawy (numerowane)

1. NAPRAW (ważne, blokuje PASS): bramki-przed-push kod 1 — i18n-kod-en, 15 błędów w liniach dodanych przez ten temat. Do przetłumaczenia na angielski (komentarze, nazwy testów, literały, komunikat):
   - src-tauri/frontend-v2/src/controller/buildingCardRules.test.mjs:101 (literał 'Szczęście scale ...'), :104 (nazwa testu)
   - src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:164, 165, 170, 288, 290 (komentarze)
   - src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:39 (komentarz)
   - src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs:191 (literał title komunikatu)
   - src-tauri/frontend-v2/tools/dom-harness/run-c4.mjs:173 (komentarz)
   - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2d.mjs:471 (komentarz)
   - src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs:53 (komentarz)
   Ostrzeżenia rust-port/engine/src/domain/building_card_view.rs (miast, Miast) nie blokują; przy okazji wyrównać. Dopuszczenie i18n-allow nie dotyczy komentarzy i nazw testów.
   Po poprawce: node tools/bramki-przed-push.mjs -> kod 0; zapisać wynik.
2. NAPRAW: uzupełnić pomiary niewykonane (fmt --check i clippy -D warnings dla view-model/engine, cargo +1.88.0 check --locked, pełny cargo test engine, src-tauri --lib, client, renderer) i zapisać wyniki w raporcie Operatora.
3. DO DECYZJI CZŁOWIEKA (FC): przyrost ledgera buildingAdapter 83 -> 147 (+64), verifier 2296 -> 2360.
4. DO DECYZJI CZŁOWIEKA (FC): akceptacja zakresu poza allowlistą (Cargo.toml, pliki dom-harness, repin-r4-exclusions.json, verify-repin-r4-exclusions.test.mjs).
5. DO DECYZJI CZŁOWIEKA (FC): pomiar prefetchu (107 zapytań) i czy "—" poza panelem miasta jest akceptowalną luką.
6. DO DECYZJI CZŁOWIEKA (FC): parytet c4 (213) i repin-ui2d (390, bazowe 318) — akceptacja przyrostu o 72 albo naprawa.
7. DO DECYZJI CZŁOWIEKA (FC): civBonusy — zaakceptować nazwaną lukę albo zlecić implementację (silnik ma civ_bonusy_for_civ_key; brak klucza cywilizacji w BuildingCardQuery). Operator musi wyjaśnić, dlaczego warunek z dispatchu r3 pkt 3 uznał za spełniony, a nie wykonał.
8. NOTA (pre-existing, nie z tej rundy): harness:repin-ui2d exit 1 wg Operatora (318 różnic) — nie zweryfikowano w tej kontroli.

## Tabela kryteriów końca (K1)

Źródła kryteriów: 00-dispatch.md (kryteria 1-5, PRAWDA/FAŁSZ) oraz rozstrzygnięcia r3 w 30-dispatch-r3.md (pkt 1 prefetch i unieważnianie cache, pkt 2 bridge_contract.rs wystarcza, pkt 3 civBonusy) oraz zdanie r3 "test frontu dowodzi, że panel pokazuje liczby z odpowiedzi mostu, a mutacja podłączenia czerwieni".

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1.1 Każde pole karty z silnika albo jawnie nazwana luka | Czytanie buildingAdapter.ts (rules.* z silnika), building_card_view.rs:307-318, view-model/src/building_card.rs:19-23 (GAP_CIV_BONUSY w DTO gaps). Karta nie pokazuje luki civBonusy. | Spełnione literalnie (nazwana w DTO); civBonusy do decyzji FC (ustalenie 7) |
| K1.2 Wartości równe webowi (wektory); mutacja czerwieni | cargo +1.100.1 test --test building_card_web_vectors: ok (1 passed). Front: node --test src/controller/buildingCardRules.test.mjs z mutacją happiness -> pass 5, fail 2, plik przywrócony. | Spełnione dla wektorów silnika i Szczęścia; parytet c4 (213) nie zmierzony ponownie (ustalenie 6) |
| K1.3 MOCK_BUILDING_CARD_RULES nie w ścieżce produkcyjnej | grep -rn MOCK_BUILDING_CARD_RULES src tools: jedyne trafienie to komentarz w tools/dom-harness/i18n-panels-entry.ts:39 | Spełnione |
| K1.4 Nowa komenda w tests/bridge_contract.rs (r3 pkt 2: .cjs nie zmieniać) | cargo +1.100.1 test --test bridge_contract: 67 passed, w tym get_building_card_rules_dispatch_is_read_only_and_answers_the_rules; grep: get_building_card_rules w rust-port/engine/tests/bridge_contract.rs:69,110,229,2280; tests/bridge_contract.cjs bez zmian | Spełnione wg rozstrzygnięcia r3 pkt 2 |
| K1.5 Bramki zielone (lista z kryterium 5) | patrz tabela K5 | Niespełnione (bramki-przed-push kod 1) |
| K1.6 r3 pkt 1: prefetch w panelu miasta, cache czyszczony przy zmianie stanu (tura, inne miasto, nowa gra, wczytanie) | Czytanie cityPanelMount.ts:239-265, 322-329, refresh 357-370, end 262-266. Czyszczenie przy każdym show, end, zmianie sessionGeneration. | Spełnione wg czytania kodu; nie zmierzone w runtime (zakaz natywnej aplikacji); prefetch 107 zapytań nie zmierzony (ustalenie 5) |
| K1.7 r3: test frontu dowodzi, że panel pokazuje liczby z odpowiedzi mostu; mutacja podłączenia czerwieni | Test przypadków cache i Szczęścia istnieje; nie wykonano mutacji podłączenia panelu (cityPanelMount) | Nie zmierzone (brak mutacji panelu w tej kontroli) |

Kryteria niezmierzalne w tej kontroli, z powodem: test wizualny w natywnej aplikacji (zakaz w dispatchu), pomiar czasu prefetchu (wymaga uruchomienia aplikacji), harness:c4 i harness:repin-ui2d (czas i zakres kontroli; repin-ui2d poza kryterium 5).

## Tabela bramek (K5)

| bramka | pomiar | wynik |
|---|---|---|
| npm ci (frontend-v2, worktree kontroli) | kod 0 | zielona |
| tsc --noEmit | kod 0 | zielona |
| npm run check | kod 0 | zielona |
| node --test *.test.mjs | 869 / 863 pass / 0 fail / 6 skipped | zielona |
| harness:i18n | PASS, kod 0 | zielona |
| cargo test view-model | kod 0 | zielona |
| cargo test engine (bridge_contract + building_card_web_vectors) | kod 0 | zielona |
| cargo test engine pełny | 41 plików testowych: 2292 passed, 0 failed, przerwane przez kontrolę | niedokończona, bez błędów |
| bramki-przed-push.mjs | kod 1: i18n-kod-en | czerwona |
| git diff --check fcd22e8bea 3dac6dc8ac | kod 0 | zielona |
| fmt --check, clippy -D warnings, cargo +1.88.0 check --locked | nie uruchomiono w tej kontroli (bramki-przed-push: cargo-locked, engine-inputs-clippy, view-model-testy zielone) | nie zmierzone |
| src-tauri --lib, client, renderer | nie uruchomiono | nie zmierzone |

## Werdykt

FAIL. Powód: kryterium 5 (bramki zielone) niespełnione. bramki-przed-push kończy się kodem 1 przez nowe polskie komentarze, nazwy testów i literały w liniach tego tematu (ustalenie 1). Wada jest mechaniczna i naprawialna. Pozostałe wyniki (wektory, mock usunięty z produkcji, test mostu, mutacja Szczęścia, harness i18n, node test) są zgodne z odpowiedziami Operatora. Decyzje FC (ledger +64, zakres poza allowlistą, prefetch 107 i "—" poza panelem, c4/repin-ui2d, civBonusy) wymagają rozstrzygnięcia przed integracją; nie blokują samej naprawy ustalenia 1.

Stan kontroli: worktree kontroli usunięty po zapisaniu raportu; procesy cargo zakończone; katalog celu kontroli usunięty.
