# #310 D4 — Evaluator r3

**Zarzuty: `[]`.** Dowód Operatora r3 spełnia zapisane kryterium uzupełnienia statycznego katalogu ulepszeń terenu. Pozostawiamy ograniczenie, które dispatch sam wymaga zachować: testy są WEB-only, a istnienie Rust parsera/konsumentów nie potwierdza jeszcze podpięcia do zwykłego `AdvanceTurn`.

## Piny i zakres

Sprawdziłem dispatch r3 `afb1ef5cd1b4b5274e3e5fd34c786b456d3cd061`, raport/artefakty w kandydacie `3657f09b4b019e8ac352de2064000863daea6b37`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` i Rust base `dc287e5411a1547a474e63bb9e00416fd304275d`. Diff kandydata dodaje tylko `01-operator-r3.md` i sześć plików pod `r3/` w run katalogu; wszystko mieści się w allowliście. Nie zmieniono produktu ani ścieżek poza runem.

## Niezależne odtworzenie i kompletność

Na świeżym Node `v24.22.3` odtworzyłem artefakty Operatora z dokładnymi pinami. Czysta sonda zakończyła się kodem 0; mutant kodem 1 z oczekiwaną asercją `D4-CATALOG-CAP-PARITY-FAIL`; parity siedmiu katalogów zakończył się kodem 0. Czysty i parity log są bajtowo identyczne względem zapisanych logów Operatora. Archiwum TypeScript 5.9.3 ma SHA-512 zgodny z lockiem WEB i przekazanym `runtime-integrity.txt`.

Lista artefaktów r3 jest kompletna względem raportu: sonda WEB, log clean, log mutant, skrypt parity siedmiu katalogów, log parity, run status i runtime integrity. Sonda dynamicznie ładuje przypięty `terrain-improvements.ts` i wywołuje `applyImprovementBonuses`; wynik łodzi rybackich na WEB to `żywność/praca/handel = 6/6/6`. Kontrola źródeł potwierdza też, że `economy.ts` importuje helper i `tileYield()` stosuje go do kluczy ulepszeń.

## Katalog, łodzie i Rust

`terrain-improvements.json` jest osobnym plikiem, importowanym przez `gra/src/game/terrain-improvements.ts`, poza `GameData` z `loader.ts`. Zmiany odróżniają ten katalog od budynków: `upgradeFrom` dla budynków pozostaje w `buildings.json`. Skrypt porównuje siedem żądanych plików i zapisuje po obu stronach rozmiar i SHA-256; trzy pliki są bajtowo identyczne, cztery różnią się.

Nowy semantyczny przykład jest potwierdzony bezpośrednio na obu JSON-ach: `lodzie_rybackie.bonus` ma w WEB 6/6/6, a w Rust 2/3/3. WEB probe pokazuje wykonanie helpera na wartościach WEB; parity skrypt potwierdza wartości źródłowe Rust. To dowodzi rozbieżności katalogów, nie runtime efektu w Rust. Po stronie Rust sprawdziłem `include_str!`, typowane pole loadera, parser `improvement_catalog()` oraz konsumpcję w funkcjach domeny. Nie znalazłem dowodu, że ten kontekst/ścieżka jest podpięta do zwykłej tury; raport Operatora poprawnie utrzymuje to ograniczenie.

## Save/restore i licznik

WEB snapshot serializuje klucze ulepszeń heksów jako indeksy w słowniku i przywraca te klucze ze snapshotu. `SaveGame` zachowuje stan mapy i ID/instancje, a definicje/bonusy pochodzą z osobnego statycznego katalogu. Operator opisuje tę granicę jako statyczny readback i wyraźnie nie twierdzi, że wykonał odtworzenie istniejącego zapisu ani roundtrip.

Licznik jest spójny: historia przed r3 zawiera jedną próbę z blokadą infrastruktury (`fa66c063`) i drugą faktyczną próbę Operatora/Evaluatora (`87fb137`, `18d1be3`). Dispatch r3 mówi, że przed rozpoczęciem trzeciej rundy wykorzystano 2 z limitu 5 prób; kolejna runda zachowuje ID i mieści się w limicie.

## Świeże logi Evaluatora

`r3-evaluator/logs/` zawiera reruny clean/mutant/parity, runtime integrity, kontrolę zakresu kandydata, historię prób, readback pinów i sumy SHA. Kompilacji Rust/Cargo nie uruchamiałem.
