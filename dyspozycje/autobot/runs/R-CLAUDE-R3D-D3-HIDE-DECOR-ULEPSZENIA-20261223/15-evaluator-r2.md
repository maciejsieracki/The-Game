STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: na wip z D1-22 zbiór ukrytych heksów (miasta, cuda, ulepszenia wg main.ts:16877-16946) liczy jedna funkcja i jest aktualny po `apply` oraz `set_map_object_rules`, w dowolnej kolejności
ZMIANY/COMMIT: oceniany 1f46d505cf31f06278bb6b0fcaaea0d7083ce06e (rodzic e20880bad); Evaluator nic nie zmienił w kodzie

## Zakres
10 plików, wszystkie z allowlisty rundy 2; przeczytany cały diff. `session_map/mod.rs`, `improvements/sync`, view-model, engine, `render_payload.rs`, gpu3d, `decor/placement` i gra/ nietknięte. `git diff --check` czysty.

## Kryteria
1. Przeniesienie na nową bazę: SPEŁNIONE. Chowanie wydm i oaz (DEKOR-PARYTET) oraz obiekty mapy z D1-22 zachowane. Wydmy biorą wspólny zbiór, zgodnie z `hideDecorAtHex` w scene.ts (duneMesh, oasis*).
2. Jedna funkcja: SPEŁNIONE. `solid_hidden_hexes` (view/decor_hide.rs:113) używają `FrameInputs`, `SessionObjects` i `map_hexes`. `covering_improvement` nie jest czytane; mutacja, która je dodaje, czerwieni 4 testy. Wyjątek poza allowlistą: `ForestPlacement::from_dto`.
3. Reguły `ExternalInputs`: NIE WPŁYWAJĄ, potwierdzone z kodu. Zbiór powstaje w frame.rs:469 z terenu, nakładki, ulepszeń i pozycji miast/cudów, a nakłada go tylko `apply` (frame.rs:578). `set_map_object_rules` woła `sync_map_objects`, które zmienia wyłącznie `map_objects`. Warunek reliefu liczony jest z warstw heksu. Test obu kolejności i zmiany reguł istnieje i czerwienieje po mutacji.
4. Silnik→DTO→renderer: SPEŁNIONE dla tarasów, farmy na lesie, sąsiadów i tartaku. Plac budowy: tylko pośrednio (nota 1).
5. Powrót brył, lasu i wydm po wypadnięciu ze zbioru: SPEŁNIONE, różnica wobec trwającej sesji weba opisana w decor_hide.rs.
6. Mutacje trzech gałęzi: SPEŁNIONE, wszystkie wykryte.

Pin 07d2fbd72, odczytany samodzielnie: wszystkie wywołania `hideDecorAtHex` w main.ts zgadzają się z tabelą w decor_hide.rs. Predykat `syncImprovementDecorForHex` i `keepsReliefUnderImprovement` odwzorowane, zbiory kluczy zgodne. Push do `wonderBuildSites` (5358) nie chowa dekoru, 5264 to ukończenie cudu.

TESTY (własny świeży worktree, zero FAIL):
- renderer bez gpu 820 (2 ign); `--features gpu` 937 (4 ign)
- client 110; src-tauri `--features gpu3d --lib` 133 (1 ign)
- clippy --all-targets -D warnings renderera bez gpu i z gpu: OK; clippy nowego testu client: 0 ostrzeżeń
- fmt renderera i nowego testu client: OK
- liczby zgodne z raportem Operatora; stanu PRZED nie mierzyłem ponownie, przyrost (+2 renderer, +6 client) odpowiada nowym testom w diffie

Mutacje własne (4 pliki testów renderera z gpu + test client; kontrola bez zmiany znaczenia zielona):
| mutacja | czerwone testy |
|---|---|
| gałąź tarasów wyłączona | 1 (`hide_predicate_matches_engine_rules`) |
| gałąź lasu wyłączona | 5 |
| gałąź wzniesień wyłączona | 3 |
| zachowany las pominięty | 1 |
| `covering_improvement` dodane do zbioru | 4 |
| miasta i cuda pominięte | 11 |
| wydmy nieodtwarzane | 1 |
| `MapScene::apply` nie nakłada zbioru | 8 |
| `set_map_object_rules` zeruje zbiór | 1 |

Nie uruchamiano: testów silnika i frontendu (brak zmian w engine/DTO, poza bramkami rundy 2), natywnej aplikacji. Efektu na ekranie nie sprawdzono.

## Noty (nie wymagają Obrony)
1. Plac budowy cudu nie istnieje w stanie silnika (`building_wonder_hexes: &[]`, render_frame.rs:1410). Test sprawdza heks podświetlony pod cud i ten sam heks po ukończeniu. Właściwy test należy do CUDA-PLAC-BUDOWY-DTO.
2. Przypadek brzegowy, decor_hide.rs, pominięcie heksów bez `ulepszenia`: komentarz mówi, że samo złoże zwierzęce nigdy nie chowa. Nie obejmuje to heksu z bydłem/owcami na wzniesieniu, który ma tylko stare pole `ulepszenie` (np. droga). Web zbuduje tam warstwy [droga, bydlo] i schowa bryłę, port nie. W silniku nie znalazłem miejsca, które tworzy taki stan, a web przy zmianach ulepszeń zapisuje oba pola razem. Do uwzględnienia, gdy złoża zwierzęce wejdą do DTO.
3. Długi poza allowlistą: `ForestPlacement::from_dto` nadal chowa las tylko pod miastami i cudami; komentarz renderer/src/terrain/mod.rs:724 wymienia tylko miasta i cuda.
4. Tarasy na wzgórzu chowa też gałąź wzniesień, więc samą gałąź tarasów pilnuje wyłącznie test predykatu.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
