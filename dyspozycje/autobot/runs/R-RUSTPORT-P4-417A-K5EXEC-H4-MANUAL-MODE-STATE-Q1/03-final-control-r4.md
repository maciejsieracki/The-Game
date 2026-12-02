# #417A r4 — Final Control

**STATUS** — PASS w zakresie ręcznego oblężenia i kolejki ProdBody z r3.

**DOMAIN** — GAME

**TEMAT I RUNDA** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`, r4/5. Dispatch i dopisek r4 w `00-dispatch.md` na `5ac464f7ec290434a8613e93dfc8f0c253bc06b5`. Zachowano ID i pierwotny zakres merytoryczny r3. R3 zakończyło się bez kwalifikacji po wyniku INFRA i stwierdzonym E0271.

**KANDYDAT** — zdalny `1991154b8c6f78b2e7980e62bda5e1e8173db5bd` i lokalny `acb0961e8e6fba1eafcab41b4eeb15652afd890b` mają identyczne drzewo `2320fb53d9c09e8a5d73eee6d9be55b47f545811`. Drzewo `rust-port/engine` to `10be131e015213a8ad131983015aec0613f91ff1`, zgodne z przebiegiem na `3a8451ff` i zdalnym kodem `c0af50d3`. `git ls-remote` potwierdził bazę `rust-port/parity-v2` na `ab7071b61`. `git merge-base --is-ancestor ab7071b61 HEAD` i `git diff --check ab7071b61..HEAD` dały EXIT 0. Zmiany obejmują silnik, jego testy, generatory, fixtury i raporty tego runu. Korekta względem `d013ce10` zmienia wyłącznie warstwę testów i raporty. `Cargo.lock` ma status niewersjonowanego pliku roboczego.

## Dowody sprawdzone niezależnie

Z katalogu `the-game/rust-port/engine` uruchomiłem czyste binarki zachowane przed próbkami mutacyjnymi. SHA-256 binarek to `8ff517ff24e20b1c5d63b49e70941ae3a38db5ded6b9ac74c48c53e9ae9c1733` dla wektorów ciała i `8f3780e8498000f315c3eb7541d5bb4a156c74bc63e9894ceae4c59c6ad32845` dla kolejki. Wyniki bezpośrednio odczytane:

```text
tryb_reczny_marsz_wiezy_zgodny_z_pinem ... ok
tryb_reczny_wejscie_na_mur_po_wiezy_zgodne_z_pinem ... ok
tryb_reczny_efekty_oblezenia_r3_zgodne_z_pinem ... ok
test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 2 filtered out; finished in 10.30s
prod_body_queue::kolejka_prod_body_odtwarza_slad_pinu ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 41 filtered out; finished in 0.00s
```

W zapisie pełnej bramki na tym samym drzewie potwierdziłem markery EXIT 0 dla testów celowanych, `fmt --all -- --check`, `clippy --all-targets -- -D warnings` i `test --all-targets --no-fail-fast`. Niezależne zliczenie za markerem Clippy dało 563 zestawy, 4436 zaliczonych, 0 błędów i 1 istniejący ignored. SHA-256 wycinka logu `3a8451ff-clean-gate.log` to `c9928c87cdd6321fb132a0e1ae8d86f9c4240b2bd1c706081e1c74fbf8a056da`. W odrębnym uruchomieniu oceny czyste binarki uzyskały 5/5 i 42/42, a pięć fixtur odtworzono bajtowo. Final Control odtworzył wskazane cztery testy przy użyciu czystych binarek bez ponownej kompilacji.

Sprawdziłem źródło pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. `_isWallCrownShooter` czyta `ru.onWallWalkway`, a `_siegeShooterThreats` aktualizuje zasięg przez `_applyTerrainRange`. Generator zapisuje tę flagę w wejściu migawki, a Rust odtwarza ją przed liczeniem zagrożeń. W fixturze jest 27 scen i 405 nowych flag wejścia. Po usunięciu wyłącznie tego klucza z kopii w pamięci porównanie całego JSON z `d013ce10` dało równość. W trzech scenach z ostrzałem żądany cel `[36,24]` i wybrany `[33,24]` są rozróżniane. `ManualRecord` obserwuje cel rzeczywiście wyliczony przez Rust. `prod_body_queue` używa rzeczywistego ProdBody i sprawdza skutki odroczenia i zakończenia kolejki przypięte do pinu.

Pięć logów mutantów zawiera wykonane testy zakończone konkretnymi asercjami. Zmiana celu bezpiecznego podejścia, pominięcie marszu piechoty i uszkodzenia bramy zostały wykryte przez test skutków oblężenia. Zmiana 40 ms na 41 ms i zapis `acted` przed `done` zostały wykryte przez test śladu kolejki. Końcowy log ma `mutations exit=0`, stan śledzonych źródeł jest czysty.

## Rozstrzygnięcie §16b

1. `00-dispatch.md`, ID, GOAL i kryteria zakresu r3 są zachowane po korekcie E0271 i uzupełnieniu migawki.
2. Zapis oceny `02-evaluator-r4.md` dokumentuje wszystkie 10 punktów §16a. Lista zarzutów jest jawnie pusta. Obrona była zbędna.
3. Licznik pozostał na r4/5. Rejestr Rust odczytany na `f5b72e672` prawidłowo zachowuje bazę, kwalifikację Operatora i kolejność ról. Kolejny wpis ma zapisać ten werdykt przed integracją.
4. Węzłem ograniczającym gotowość było #417A. Aktualny wynik jest PASS dla tego węzła. Ścieżka produkcyjna UI → sesja → SiegeLoop i wykonanie bezpiecznego marszu z tagu `reczny-oblezenie-bezpieczne-podejscie` pozostają w #422 zgodnie z dispatchem. Akceptacja dotyczy decyzji ProdBody, rzeczywistych skutków objętych fixturami i kolejki.

**WERDYKT** — PASS. Kandydat może przejść do integracji orkiestratora zgodnie z R-PROC po sprawdzeniu aktualnej bazy i odczycie docelowej gałęzi Rust. Granica jest jawnie #417A, z osobnym zakresem #422.

**DEPLOY/PUSH** — etapy orkiestratora.
