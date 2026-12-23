# DISPATCH R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223 (dział D3 SILNIK-DTO, pozycja 18)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 18); zwolnił się slot po D3-3.
BAZA: 3f9e5b8eb06bb3d42d340b7af49550dbb826ce94 (wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Port: zapis w engine/src/domain/save_load.rs (m.in. odkryta mgła foteli, zaplanowane marsze, oblężenia i cuda, `SavedPlayableSession`), komendy SaveGame/LoadGame w moście. Istniejące testy: p4_364_fog_save, p4_save_load_bridge, view_overlays_siege_wonder_save, save_load, client/tests/save_load_client.
- Web pin 07d2fbd72, gra/src/main.ts: `buildSaveGameSnapshot` :37171, `restoreGameFromSave` :46225, `applyRenderOptionsFromSave` :2077.
- Okno 3D dostaje stan z `RenderLayersDto` (GetRenderFrame) i mapę z `GetRenderMap`.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i tabela: każde pole najwyższego poziomu `MapViewDto` i `RenderLayersDto` -> z czego powstaje w silniku (linia) -> czy zapis je niesie (linia) -> co z nim robi web przy zapisie i wczytaniu (linia) -> wynik (wraca / nie wraca / nie powinno wracać jak w webie).

## GOAL
Wiadomo i pilnuje tego test, że po zapisie i wczytaniu gry okno 3D dostaje z silnika dokładnie to samo, co przed zapisem, a każdy wyjątek jest nazwany i porównany z webem.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” jest w raporcie i obejmuje wszystkie pola obu DTO (lista pól wzięta z typów, nie z pamięci).
2. Test round-trip przez most, na sesji, w której naprawdę coś się wydarzyło (kilka tur, ruch, odkryta mgła, założone miasto, zaplanowany marsz; oblężenie, cud i ulepszenia, jeśli da się je uzyskać komendami albo publicznym API stanu): GetRenderMap i GetRenderFrame przed SaveGame i po LoadGame porównane pole po polu, dla każdego fotela ludzkiego.
3. Lista wyjątków w teście jest jawna (nazwa pola + powód + linia weba); nowe pole DTO, które nie wraca z zapisu, czerwieni test bez zmiany listy.
4. Drugi zapis po wczytaniu daje taki sam stan (stabilność).
5. Mutacje: pominięcie w zapisie co najmniej trzech elementów (np. mgła, marsz, oblężenie/cud) czerwieni nowy test.
6. Braki portu wobec weba są opisane jako kandydaci (D6 lub D3) z miejscem i skutkiem na ekranie; w tym temacie ich NIE naprawiasz.

## ALLOWLISTA
Nowy plik testu rust-port/engine/tests/r3d_sejw_stan_3d.rs (i jego wektory pod tą samą nazwą); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223/.
NIE: wszystkie źródła (engine/src, view-model/src, renderer, client/src, src-tauri), istniejące testy, gra/. Trwają inne tematy na save_load.rs, playable.rs, render_frame.rs (D4-7), map_view.rs i render_payload.rs (D3-8), bridge.rs (D3-25).

## BRAMKI
engine: nowy test + p4_364_fog_save + p4_save_load_bridge + view_overlays_siege_wonder_save + bridge_contract; clippy nowego testu (znany dług: incompatible_msrv w engine/src/bridge.rs:34), rustfmt nowego pliku, git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip.
PLIKI POMOCNICZE: tylko nazwy `sejw-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz testu na pustej, świeżej sesji (przechodzi, bo nie ma czego zgubić): test ma najpierw sprawdzić, że porównywane pola są niepuste. Zakaz wpisania pola na listę wyjątków tylko dlatego, że test jest czerwony. Zakaz twierdzenia o webie bez linii.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
