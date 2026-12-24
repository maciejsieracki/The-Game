STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: dekor chowany pod ulepszeniami tak jak web hideDecorAtHex, dane z DTO, jedna funkcja zbioru
ZMIANY/COMMIT: sprawdzony 988c6a09bf4cd921eb754345acae463523c1b8f3; Final Control nic nie zmienił

## Zakres
- merge-base z bazą = 017eafde0, jeden commit; diff --check czysty.
- 10 plików: renderer/src/view*, session_map/objects.rs, testy renderera, nowy test w rust-port/client/tests. gra/, src-tauri/src/gpu3d i decor/placement nietknięte.
- Test w client/tests mieści się w pozycji "testy" allowlisty; tylko ten crate łączy silnik z rendererem.

## Kryteria (pin 07d2fbd72, odczytany ponownie)
- Lista wywołań hideDecorAtHex w main.ts zgodna z tabelą Operatora (11 wywołań). Predykat syncImprovementDecorForHex odwzorowany, zbiory kluczy zgodne z webem.
- Plac budowy cudu: web nie chowa tam dekoru (5358 bez hideDecorAtHex; 5264 to ukończenie cudu). Brak warunku w porcie jest poprawny, teza dispatchu błędna.
- Format drutu bez zmian: teren, nakładka i ulepszenia są już w hexState.
- Jedna funkcja zbioru w MapScene, SessionObjects i map_hexes. Wyjątek: ForestPlacement::from_dto (poza allowlistą).

TESTY (świeży worktree, wszystkie zielone):
- renderer 807/0 (1 ign); --features gpu 917/0 (2 ign); clippy -D warnings w obu wariantach i fmt: OK
- client 96/0; engine bridge_contract + p4_1b_map_view + p4_364_render_frame 94/0
- src-tauri --lib 21/0 (DTO 168x120 seed 13732: 323868 B, limit 500000); gpu3d 74/0 (1 ign)
- mutacja (gałąź wzniesień wyłączona): oba nowe testy client padają
- stanu PRZED nie mierzono; frontendu i natywnej aplikacji nie uruchamiano, efektu na ekranie nie sprawdzono

## Noty (bez Obrony)
1. Orkiestrator: poprawić dispatch w sprawie placu budowy, także dla CUDA-PLAC-BUDOWY-DTO.
2. Zbiór jest liczony ze stanu: po wycince lub usunięciu ulepszenia bryła wraca, web zostawia goły heks do wczytania zapisu.
3. Do czasu modeli ulepszeń w oknie 3D heks wzgórza z tarasami lub drogą traci bryłę bez zamiennika (za raportem Operatora).
4. Po DEKOR-PARYTET: podać solid_hidden_hexes do ForestPlacement::from_dto.
5. Zniknięcie kępy lasu pod farmą sprawdza fixture sesji; ze stanu silnika sprawdzony jest tylko zbiór ukrytych heksów.
6. Kosmetyka: komentarz view/frame.rs:617 wymienia tylko miasta i cuda.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
