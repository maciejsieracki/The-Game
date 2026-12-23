# FINAL CONTROL r1: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223
GOAL: Najechanie i klik na plakietkę miasta w oknie 3D trafia w to samo miasto i wywołuje ten sam skutek co w webie.

Temat może iść do integracji. Uwagi dotyczą scalania i osobnego tematu dla D1, nie wymagają kolejnej rundy.

ZMIANY/COMMIT: oceniony stan e9271335831f3c326b90364fffd48aac5cd913e4, merge-base z wip 6815c016642de860f6056550546bfaa4778560e0 (zgodny z dispatchem). Zmienione: src-tauri/src/gpu3d/{mod,runtime,scene}.rs, nowy plate_pick.rs i katalog runu, wszystko w allowliście. object_batches_with_units bez zmian. Final Control nie zmieniał kodu.

## Orzeczenia

1. ODDAL. Zarzut stwierdza tylko brak blokad; potwierdzam, nie ma czego naprawiać.
2. ODDAL jako poprawka w gałęzi, zostaje instrukcja dla integracji. Konflikt jest prawdziwy: jeden blok w World::hover_at (runtime.rs), zarówno z be1bb4e2bf, jak i z obecnym czubkiem wip d2dfefdb9b. Rozwiązanie:
   `if scene.selected_unit().is_some() && self.move_anim.is_none() { map_target(scene, &camera, &rig.client_rect(), cx, cy)? } else { None }`
   Sprawdzone przeze mnie na scaleniu z be1bb4e2bf: 119 zielonych, 0 czerwonych, 1 pominięty, fmt czysty. Liczba 118 w zarzucie dotyczy stanu sprzed dodania jednego testu.
3. ODDAL, bo tabela jest już poprawiona, a reszta leży poza allowlistą. Kod potwierdza oba nowe wiersze: w webie pickUnitIdAt trafia wszystkie dzieci żetonu (units.ts:5936), w tym tabliczkę (unitStatPlate.ts:862), znaczek „×N” (units.ts:6302) i ikony (units.ts:6368). Port rysuje tabliczkę (scene.rs:807), ale jej nie trafia (map_units/mod.rs:630); „×N” i ikon nie rysuje, trzyma tylko dane (map_units/mod.rs:467). Kandydat dla D1. Dotyczy jednostek, nie plakietek miast.
4. ODDAL, bo wykonane. Test hover_textures_are_kept_until_the_next_sync_frees_them istnieje i czerwienieje przy obu mutacjach: „nigdy nie zwalniaj” („sync frees it”) i „zawsze zwalniaj” („expanded canvas added”).

## Kryteria końca

1. PRAWDA: tabela-plakietki.md jest, wyrywkowo sprawdzone odwołania do webu zgadzają się z pinem 07d2fbd72.
2. PRAWDA: najechanie, zejście, wyjście kursora, bitwa i pierwszeństwo modelu jednostki poprawione i testowane przez WindowInput.
3. PRAWDA: środek, 0,7 px po obu stronach każdej krawędzi, plakietka poza heksem, nakładanie się, dwa zoomy (7 i 26), skale 1,0 i 1,5. Położenie testy biorą z rysowanych partii, a jeden test z pikseli klatki (11549 pikseli plakietki, GPU dostępne), więc nie są tautologią.
4. PRAWDA: po wyłączeniu najechania 8 z 9 nowych testów czerwonych; po powrocie do samego terenu czerwony dziewiąty (unit_model_wins_over_the_hex_behind_it).
5. PRAWDA: w webie klik nie pyta o plakietkę (main.ts:32384, 2184-2191), dlatego nowej funkcji kliku nie dodano. Samego kliku w mapę okno 3D jeszcze nie ma, tabela opisuje to jako brak źródła.
6. PRAWDA: patrz TESTY.

TESTY (świeży worktree):
- cargo test --features gpu3d --lib: 108 zielonych, 0 czerwonych, 1 pominięty.
- clippy --features gpu3d --all-targets: tylko znane incompatible_msrv (engine/bridge.rs:34).
- cargo fmt --check i git diff --check: czyste.
- 4 mutacje: wszystkie wykryte.
- Natywne okno Tauri: NIE_ZMIERZONO (zakaz w dispatchu).

Ograniczenie: silnik podaje production = None, więc w prawdziwej sesji plakietka po najechaniu wygląda na razie tak samo. Zmiana wyglądu jest sprawdzona tylko na danych testowych. Tabela mówi o tym wprost.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora z rozwiązaniem konfliktu z punktu 2 i ponownym gpu3d --lib; kandydat dla D1 z punktu 3.
DEPLOY/PUSH: NIE WYKONANO
