# FINAL CONTROL, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.
ZMIANY/COMMIT: oceniony stan 15a8f77803c62690c084ed46f7949320f59fc67b; Final Control nie zmienił kodu i nic nie zatwierdził.

## Orzeczenie per zarzut

1. ODDAL (zarzut był słuszny i został naprawiony, nic nie zostało do poprawy). Potwierdzone samodzielnie:
   - Scalenia: af9417a1af ma rodziców 191e9a36b6 i 9eef965b3d, d1415fd4e0 ma rodziców af9417a1af i a9e1479653. Commity rundy 1 stoją bez zmian w historii pierwszego rodzica.
   - `MarchPoint` i `focus_march_start`: `git grep` w src-tauri i rust-port, 0 trafień. siege_lead.rs bez różnic względem wip.
   - Panel miasta w pinie: `openCityPanelForPlayer` woła `clearPlayerUnitSelection` (main.ts:7211), a `isWorldMapUnitMode` zwraca `false` przy otwartym panelu (:6734). Przejście nie następuje. Port tak samo.
   - Tryb budowy w pinie: `isWorldMapUnitMode` (:6733-6750) nie pyta o `buildModeOpen`, `selectPlayerUnit` (:7233-7271) go nie wyłącza. Przejście następuje, tryb zostaje. Port tak samo. Dispatch kazał blokować tylko „jeśli web tak robi”, więc to jest zgodne z dispatchem.
   - Zniknięcie testu `only_a_march_of_the_same_unit_and_turn_focuses`: sprawdzał wyłącznie funkcję, którą dopisek rundy 2 kazał usunąć. Jego sytuacje (odświeżenie bez rozkazu, inna tura, inna sesja, inna jednostka, brak zaznaczenia, właściwy marsz) są w `the_camera_follows_the_number_of_the_march`, na prawdziwym silniku. Nie jest to osłabienie.

## Tabela kryteriów (stan 15a8f77803)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Tabela sytuacji | odczyt tabela-kamera-armia.md: są wszystkie sytuacje z dispatchu oraz 3 wiersze rundy 2; odnośniki :6733-6750, :7211, :7233-7271, :7308-7324, :7108-7112, :44200-44203, :26703 sprawdzone przez `git show 07d2fbd72:gra/src/main.ts` | spełnione |
| K2. Dojście bez ruchu: następna armia, kamera, zoom, raz, po animacji; bez następnej armii odznaczenie | `cargo test --features gpu3d --lib`: `a_finished_march_names_its_unit_once` zielony (cisza w drodze i po dojściu, kamera na następnej armii, `dist` bez zmian); `main.nextArmy.test.mjs` test 2 zielony, w tym `clear` | spełnione |
| K3. Bez skoku po odświeżeniu, wczytaniu, nowej grze i marszu niezaznaczonej | te same testy i `the_camera_follows_the_number_of_the_march`; `listenUnitArrived` odrzuca zdarzenie innej sesji. Mutacja: skok bez warunku na `seen_move_seq` (runtime.rs:1112), 2 testy czerwone | spełnione |
| K4. Nowa jednostka po turze | `showNewUnit` podłączone w `present` końca tury; testy frontu zielone; BRAK ŹRÓDŁA dla D6 zapisany z nazwami pól (`followGeneral`, `generalTargetId`, ukończona rekrutacja gracza) | spełnione (część silnikowa: BRAK ŹRÓDŁA, dozwolone przez kryterium) |
| K5. Front nie liczy reguł | odczyt cameraFocusPanels.ts: ta sama funkcja `nextArmy` co Spacja; warunki z `get_state` (`selectedUnitId`, `movement`, `plannedMarches`) | spełnione |
| K6. Test na prawdziwej grze, wspólny fixture, co najmniej 3 armie, w tym bez ruchu, czerwienieje | next-army.json: 4 armie, jednostka 102 z ruchem 0; czytają go arrival.rs i prawdziwy main.ts. Mutacja: wyłączone `send_arrived`, test czerwony (arrival.rs:520) | spełnione |
| K6/R2. Żaden test nie usunięty ani nie osłabiony | porównanie nazw testów z 191e9a36b6, 9eef965b3d i a9e1479653: względem wip brakuje tylko testu usuniętej funkcji (zarzut 1). Siedem nazw testów frontu spoza tematu różni się względem starszych rodziców, bo zmienił je sam wip | spełnione |
| K7/R2. Rust | cargo 1.100.1: gpu3d --lib 322 zielone, 0 czerwonych, 11 pominiętych; clippy `--all-targets -D warnings` z gpu3d i bez: kod 0; `cargo fmt --check`: kod 0 | spełnione |
| K7/R2. Front | node --test: 782 testy, 781 zielonych, 0 czerwonych, 1 pominięty; `tsc --noEmit`, `npm run check`, harness:i18n, typecheck:harness, harness:i18n:mutate: kod 0 | spełnione |
| K7/R2. Bramki wspólne | `node tools/bramki-przed-push.mjs`: kod 0, 5 zielonych, 0 czerwonych; `git diff --check`: kod 0 | spełnione |
| R2. Scalenie --no-ff 9eef965b3d i wip, obie strony | `git merge-base --is-ancestor 9eef965b3d`: tak; importy i kod obu stron obecne w main.ts i runtime.rs; testy D2-35+56 (map_ui_tests, main.cityPanel) zielone | spełnione |
| R2. merge-tree z wip bez konfliktu | `git merge-tree --write-tree` z bieżącym wip a1fc9f5024: kod 0, drzewo 8f585af918. W src-tauri, client i renderer to drzewo jest identyczne z ocenianym stanem | spełnione |
| R2. Usunięcie MarchPoint i focus_march_start, siege_lead.rs bez zmian | `git grep`: 0 trafień; `git diff a9e1479653 -- siege_lead.rs`: pusty | spełnione |
| R2. Panel miasta i tryb budowy pokryte testem | dwa wpisy w next-army.json, sprawdzone w Rust i we froncie. Mutacja „blokada w trybie budowy”: test 2 czerwony. Mutacja „bez blokady panelu”: test 4 czerwony | spełnione |
| R2. KOD-EN | `check-new-code-en.mjs --head HEAD` z bazą 479f0269ed, 9eef965b3d i a9e1479653: kod 0, 0 trafień, 2 ostrzeżenia (ID tematu w komentarzu) | spełnione |
| Zakres = allowlista | merge-base z 479f0269ed = 479f0269ed. Pliki własnych commitów (bez scaleń): wszystkie na allowliście, camera.rs dopisany w rundzie 2 | spełnione |
| Stopki i historia | stopki commitów rundy 2 bez nazwy modelu; istniejące commity nieprzepisane | spełnione |

Niezmierzone:
- Zachowanie w uruchomionej aplikacji Tauri: zakaz natywnego uruchamiania w dispatchu (NIE_ZMIERZONO).
- Kroki tylko CI (tauri-gpu3d, Windows, MSRV, harnessy w Chromium): brak środowiska, wykona je CI.

## Uwaga bez poprawki

- Gdy powstanie panel budowy (D2-9), jego otwarcie musi odznaczyć jednostkę (main.ts:26703). Zapisane w tabeli tematu jako BRAK ŹRÓDŁA.

TESTY: jak w tabeli; mutacje własne 4 z 4 czerwone, cofnięte przez kopię pliku.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-nastepna-armia-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
