# FINAL CONTROL r1: R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225
GOAL: obiekty przy mgle oraz jednostki po ruchu stosu, zaokrętowaniu i wejściu do miasta wyglądają w porcie tak jak w webie, i pilnują tego stałe sceny.
ZMIANY/COMMIT: oceniany stan 5f7b4e61ed83ed61cfb6d38314c509f292e849ca; merge-base z bazą = df08a153c383bab0d3462b27216648cfa38b5b94. 29 plików, wszystkie na allowliście. Final Control nie zmieniał kodu i nie commitował.

Trzy zarzuty zasadne, wszystkie trzy naprawione na ocenianym stanie. Kryteria 1-5 spełnione. Jedna uwaga: lokalna bramka `web-compare-high-testy` jest czerwona, ale tak samo na bazie; plik jest poza allowlistą tematu.

## Zarzuty

Orzeczenie NAPRAW oznacza: zarzut był zasadny. Przy każdym podaję, czy poprawka jest już w stanie końcowym.

1. **NAPRAW, wykonane.** Miasto Ostia stoi na 6,7, na narysowanym, przyciemnionym gruncie (obejrzane w klatkach obu stron). W `fogless` high `shadow:city@6,7:hidden` ma SSIM 0,5332, cień web 0 px / port 353 px, FAIL. Czerwone są wszystkie ROI `:hidden` (20 w high). Miasto 6,10 na heksie nieznanym nie ma ROI cienia, jego stan sprawdza `shadow_casters_in_every_fog_state`. README opisuje heksy odkryte tylko z trasy (7,8 i 8,4) i podaje poprawne liczby. Treści raportów 10 i 12 nie sprawdzałem (katalogu raportów nie czytam).
2. **NAPRAW, wykonane.** `shadow:wonder@13,5`: 0,9961, cień 309 / 305 px; w `no-cast` 0,2641 FAIL. `shadow:wonder@5,8:hidden`: 1,0000; w `fogless` 0,1496, cień 0 / 1026 px, FAIL. Własna mutacja „`wonder:` nie rzuca cienia": test danych czerwony, `fog_object_states.rs:315`.
3. **NAPRAW, wykonane.** Wiersz tabeli dopisany i zgodny z webem (`scene.ts:1884`, `:1896`, `:3307-3329`). ROI cienia, zielony / `no-cast`: 14,7 0,9881 / 0,7862; 15,4 0,9852 / 0,5428; 6,5 0,9839 / 0,6260; 7,4 0,9850 / 0,5571; wszystkie cztery negatywy FAIL. Własna mutacja „`las:` i `djungla:` bez cienia": test danych czerwony, `fog_object_states.rs:312`.

Do decyzji człowieka: brak.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Najwyżej 4 nowe sceny, medium i high, rc 0, progi bez zmian, dane z reguł gry | `run.sh` z `WEB_COMPARE_SCENES=all`: medium rc 0, 70/70 PASS; high rc 0, 70/70 PASS. Nowe: `fog_sight`, `stack_moved`, `unit_embarked`, `city_entered`. `compare.mjs` bez zmian w diffie. `scene.json` niesie stan przed rozkazem; port liczy przez civ-engine, strona przez moduły pinu, a różnica wyników kończy scenę błędem | spełnione |
| 2. ROI na obiekt i negatywy czerwone w obu jakościach | 83 przebiegi negatywów, wszystkie rc 1, z oczekiwanej przyczyny (tabela niżej) | spełnione |
| 3. Każdy wiersz tabeli (a) ma ROI albo test danych | Wiersze README porównane z kodem weba w pinie i z ROI oraz `fog_object_states.rs`; test zielony, dwie mutacje cienia czerwone | spełnione |
| 4. Różnice portu naprawione, pomiar przed i po; reszta opisana | Cofnięcie poprawek w osobnym worktree, `city_entered`. Bez poprawki głębi: medium `ring_on_badge@11,7` 0,8755 FAIL (po poprawce scena PASS), high 0,9383 PASS, a w high łapie to test `no_depth_test_writes_no_depth` (czerwony po cofnięciu). Bez obu poprawek: 25 złych par `drawOrder` w medium i high. Różnica plakietki świeżo odkrytego obcego miasta opisana w README z miejscem w webie (`main.ts:13502-13503`, `cities.ts:643-656`) | spełnione |
| 5. Dotychczasowe 66 scen bajtowo jak na bazie | SHA-256 `rust.png` bazy df08a153c i stanu końcowego: 66/66 identycznych w medium, 66/66 w high | spełnione |

Niezmierzone: punkt (c) z NAJPIERW („czego nie łapie dziś żadna scena") jest treścią raportu, a katalogu raportów nie czytam. Nie jest kryterium końca.

Wyniki nowych scen (MAE / BAD% / SSIM całej klatki, najgorsze ROI), zgodne z tabelą README:

| Scena | ROI medium / high | Medium | High |
|---|---|---|---|
| fog_sight | 41 / 50 | 0,12 / 0,07 / 0,9943; 0,9619 `unit@11,6` | 0,16 / 0,02 / 0,9960; 0,9703 `unit@12,7` |
| stack_moved | 17 / 19 | 0,28 / 0,25 / 0,9852; 0,9185 `plate@12,7` | 0,30 / 0,11 / 0,9882; 0,9449 `stack@12,7` |
| unit_embarked | 8 / 8 | 0,35 / 0,18 / 0,9926; 0,9542 `stack@13,7` | 0,28 / 0,07 / 0,9937; 0,9459 `stack@13,7` |
| city_entered | 19 / 21 | 0,57 / 0,28 / 0,9863; 0,9325 `stack@11,7` | 0,46 / 0,15 / 0,9871; 0,9295 `stack@11,7` |

Negatywy (SSIM medium / high):

| Wada | Co czerwienieje |
|---|---|
| brak przyciemnienia (`undimmed`) | las 6,5 0,7445 / 0,7530; dżungla 7,4 0,7190 / 0,7201 i 8,4 0,7329 / 0,7277 |
| obiekt mimo mgły (`fogless`) | ROI `:hidden` lasu, cudu, miasta, obrysu, plakietki, jednostki; high 20 z 20 |
| brak obiektu | 34 obiekty czterech scen pojedynczo, każdy w obu jakościach: własne ROI, najwyżej 0,8889 (`city@11,7`); trzy obrysy przez `drawOrder` (`webOnly` 2) |
| brak łódki (`no-boat`) | `unit@13,7` 0,4210 / 0,4381 |
| stos bez ×N | `stack@…` 0,3694-0,4595 |
| żeton za miastem (`behind`) | `unit@11,7` 0,4352 / 0,4501; `city@11,7` 0,3091 / 0,3176 |
| `mover`, `forest-kept` | `unit@12,7` 0,5848 / 0,6015; 0,7824 / 0,7587 |
| `flat-order` | `drawOrder`: 25 złych par w obu |

Klatki `fog_sight` i `city_entered` (medium) obejrzane po obu stronach: ten sam zestaw obiektów, przyciemnienie i kolejność rysowania; bez widocznych różnic poza krawędziami i krojem cyfr.

TESTY:
- renderer: fmt 0; clippy 1.100.1 bez cech i z `gpu` 0; `cargo test` bez cech i z `gpu` (`--test-threads=1`) rc 0, razem 1858 zaliczonych, 0 błędów, 0 pominięć z braku adaptera; `cargo +1.88.0 check` z `gpu` 0.
- client `cargo test` 0; src-tauri `gpu3d`: clippy 0, `test --lib` 310 zaliczonych, 0 błędów, 10 ignorowanych.
- actionlint 0; `check-web-compare-high.mjs` 0; `git diff --check` czysty.
- `bramki-przed-push.mjs` (szybkie, baza df08a153c): 11 zielonych, 1 czerwona (`web-compare-high-testy`), wynik rc 1.

## Uwagi (nie wymagają kolejnej rundy)

1. `tools/check-web-compare-high.test.mjs:183` wymaga, by `owner_colors` kończyło listę high. Nie kończy jej już na bazie df08a153c: ten sam test jest tam czerwony (20 zaliczonych, 1 błąd). Ten temat tego nie wprowadził, a plik jest poza allowlistą. Na `origin/rust-port-wip/civ3-claude-20261220` (0f72be75e) test ma nadal tę samą postać, więc po integracji scen bramka lokalna będzie czerwona. Do naprawy osobno (np. usuwanie ostatniej sceny listy zamiast stałej nazwy). Żaden workflow tego testu nie uruchamia.
2. Poprawka zapisu głębi ma w high tylko test danych, nie ROI (0,9383 bez niej). README mówi o tym wprost, a dispatch to dopuszcza.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; uwaga 1 jako osobna poprawka testu strażnika.
DEPLOY/PUSH: NIE WYKONANO
