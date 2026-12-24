STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: dekor chowany pod ulepszeniami tak jak web hideDecorAtHex, dane z DTO, jedna funkcja zbioru
ZMIANY/COMMIT: oceniany 988c6a09bf4cd921eb754345acae463523c1b8f3 (baza 017eafde0); evaluator nic nie zmienił

## Zakres
10 plików: renderer/src/view/{decor_hide,frame,terrain}.rs, view.rs, session_map/objects.rs, testy renderera, nowy test w rust-port/client/tests (kategoria "testy"; tylko ten crate łączy silnik i renderer). Zakazane ścieżki (src-tauri/src/gpu3d, decor/placement) nietknięte. diff --check czysty.

## Kryteria
- Web, pin 07d2fbd72: przejrzano wszystkie 11 wywołań hideDecorAtHex w main.ts. Tabela Operatora zgodna. Predykat syncImprovementDecorForHex (tarasy / las+farma|bydlo / wzniesienie bez zachowanego reliefu i lasu) odwzorowany 1:1; zbiory kluczy zgodne z webem i porównane testem z regułami silnika.
- Plac budowy cudu: POTWIERDZONE, web nie chowa tam dekoru. push do wonderBuildSites (5358) nie woła hideDecorAtHex, a 5264 to completeWonderOnHex (cud ukończony). Teza dispatchu jest błędna; przy "tylko warunki z weba" brak tego warunku jest poprawny. Dowodu "plac budowy -> 0 brył" nie ma i być nie powinno.
- Brak nowego pola DTO: terenBazowy, nakladka, ulepszenia, ulepszenie są już w hexState; compact 168x120 przechodzi test bezstratności.
- Jedna funkcja zbioru: solid_hidden_hexes używana w FrameInputs/MapScene, SessionObjects i map_hexes. Wyjątek: ForestPlacement::from_dto (poza allowlistą).

## TESTY (własny worktree, po zmianie; liczb PRZED nie mierzono, przyrost zgodny z diffem: +1 renderer, +2 client)
- client 96/0; engine bridge_contract + p4_1b_map_view + p4_364_render_frame 94/0
- renderer 807/0 (1 ign); --features gpu 917/0 (2 ign)
- src-tauri --lib 21/0; --features gpu3d (filtr gpu3d) 74/0 (1 ign)
- DTO 168x120 seed 13732: 323868 B, limit 500000
- clippy --all-targets -D warnings renderer bez gpu i z gpu: 0; fmt renderer OK
- mutacje predykatu/zbioru: 4/4 wykryte (tarasy, zachowany las, brak insertu, farma)
- frontend nie uruchamiany (format drutu bez zmian); natywnej aplikacji nie uruchamiano, efektu na ekranie nie sprawdzono

## Noty (nie wymagają Obrony)
1. Dispatch wymaga korekty przez orkiestratora: plac budowy nie jest warunkiem weba (dotyczy też późniejszego tematu CUDA-PLAC-BUDOWY-DTO).
2. Las pod farmą: od stanu silnika sprawdzony jest zbiór ukrytych heksów, a samo zniknięcie kępy na fixture sesji, nie jednym ciągiem.
3. Zbiór liczony ze stanu, nie ze zdarzeń: po wycince lub usunięciu ulepszenia bryła wraca, a web w trwającej sesji zostawia goły heks do wczytania zapisu. Opisane w decor_hide.rs.
4. Dług po DEKOR-PARYTET: ForestPlacement::from_dto ma dostać solid_hidden_hexes.
5. Dopóki okno 3D nie rysuje ulepszeń (wg raportu Operatora), heks z tarasami/drogą na wzgórzu będzie tam pusty.
6. Kosmetyka: komentarz view/frame.rs:617 mówi nadal tylko "city / wonder hexes".
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
