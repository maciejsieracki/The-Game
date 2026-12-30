# FINAL CONTROL, runda 3/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.
ZMIANY/COMMIT: oceniony stan c598ba6e6a7209e110de8f12329c452b74377975; Final Control nic nie zmienił ani nie zatwierdził (dodany tylko ten plik, niezatwierdzony).

## Orzeczenie o zarzutach

1. ODDAL (zadanie wykonane, nic do naprawy). Tezy odpowiedzi sprawdzone:
   - 078d5f6e65 ma rodziców 6634ddb48a i 2f253ff38f, historia nieprzepisana (6634ddb48a i baza 479f0269ed są przodkami).
   - `git show --remerge-diff 078d5f6e65`: konflikt tylko w `runtime.rs`, w importach i przy `send_arrived`/`panels_event`. `canvas_of` jest, `MarchPoint` i `focus_march_start`: 0 trafień w `src-tauri`, `send_arrived` jest.
   - `panels_event` nie istnieje też na wip 2f253ff38f; tam panele wysyła `tick_frame` (w. 1294-1296) i ten sam blok jest po scaleniu.
   - Kolejność w kodzie: panele, stan (`release`), na końcu `send_arrived` po `send_to_main`. Otwarta bitwa zeruje jednostkę w marszu, więc dojścia nie ma.
   - Nowy test `a_storm_over_a_march_keeps_the_minimap_and_tells_no_arrival` jest zielony i czerwienieje po moich dwóch mutacjach (niżej).
   - `bridge_contract` jest zielony (66/0); test wymienia 6 komend `save_slots`, a gałąź nie zmienia `rust-port/` względem wip. Znana czerwień z dopisku już nie występuje.

## Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| R1.1 tabela sytuacji | odczyt `tabela-kamera-armia.md`: są wszystkie sytuacje z dispatchu, z wierszami weba, stanem przed i po oraz wynikiem; wyrywkowo porównane z pinem :44197-44204, :7308-7324, :7108-7112, :6733-6750, :14979-15020, :31541 | spełnione |
| R1.2 dojście bez ruchu i planu: następna armia, kamera, zoom, raz, po animacji; bez następnej odznaczenie | `a_finished_march_names_its_unit_once` (prawdziwy silnik i pętla okna) ok; `main.nextArmy.test.mjs` „every march of the fixture” ok, w tym powtórzone zdarzenia bez skutku i `clear` | spełnione |
| R1.3 brak skoku po odświeżeniu, wczytaniu, nowej grze, marszu niezaznaczonej | `the_camera_follows_the_number_of_the_march` ok; w teście frontu odświeżenie bez marszu, `cut` load/escape/select/endTurn oraz „the units of a loaded and of a new game are not new” ok | spełnione |
| R1.4 nowa jednostka po turze, z wyjątkami albo BRAK ŹRÓDŁA | test frontu „a unit finished with the turn” (7 przypadków) ok; tabela podaje BRAK ŹRÓDŁA z nazwami: rekrutacja gracza, `followGeneral`, `generalTargetId` (D6), łączenie (D6-76) | spełnione (część z silnika niemierzalna, niżej) |
| R1.5 front nie liczy reguł, źródła jak Spacja | przegląd `cameraFocusPanels.ts`: wartości z `get_state`, ta sama `nextArmy`, wspólne `stackCanMove`; `npm run check` (strażnik importów logiki) kod 0 | spełnione |
| R1.6 test na prawdziwej grze i prawdziwym `main.ts`, wspólny fixture, co najmniej 3 armie, czerwony po cofnięciu | `testdata/next-army.json` czytają oba testy; asercja `armies.len() > 3`; jest armia bez ruchu; mutacja M1 czerwieni test Rust. Testów frontu nie mutowałem w tej rundzie | spełnione |
| R1.7 bramki | zestawienie w TESTY | spełnione |
| R2.1 obie strony scalenia zachowane | `git merge-base --is-ancestor` i porównanie z 6634ddb48a oraz 2f253ff38f | spełnione |
| R2.2 usunięte `MarchPoint`, `focus_march_start`; `siege_lead.rs` bez zmian | `git grep`: 0 trafień; `siege_lead.rs` nie ma w diffie względem wip | spełnione |
| R2.3 panel miasta blokuje przejście, tryb budowy jak w web | web `isWorldMapUnitMode` (:6733-6750) pyta o panel miasta, o tryb budowy nie; przypadki `cityPanel` i `buildMode` w fixture zielone po obu stronach | spełnione |
| R3.1 scalenie `--no-ff` z wip, zgodnie z opisem konfliktów | rodzice 078d5f6e65 i remerge-diff | spełnione |
| R3.2 kolejność zdarzeń, bitwa w marszu bez dojścia, minimapa bez zmian, test dopisany | nowy test ok; M1 (usunięte `set_marching(None)` przy bitwie): czerwony, zdarzenie `map3d://unit-arrived` pod bitwą; M2 (panele po `release`): czerwony, odwrócona kolejność | spełnione |
| R3.3 `bridge_contract` najwyżej czerwony przez `save_slots` | `cargo test --test bridge_contract`: 66 zielonych, 0 czerwonych | spełnione |
| R2/R3 żaden test nie usunięty ani nie osłabiony | porównanie nazw testów Rust: względem 6634ddb48a 0 zniknęło; względem wip i bazy zniknął tylko `only_a_march_of_the_same_unit_and_turn_focuses`, test funkcji usuniętej na polecenie rundy 2, jego sytuacje przejął `the_camera_follows_the_number_of_the_march`. Front: brak usuniętych plików testów i brak usuniętych wierszy `test(`/`assert`. Nowych `#[ignore]`: 0 | spełnione |
| R2/R3 merge-tree z wip bez konfliktu | `git merge-tree --write-tree` z obecnym lokalnym wip 819244c75f (nowszym niż scalony 2f253ff38f): czyste drzewo 614380e8e2 | spełnione |
| R2/R3 KOD-EN kod 0 | `check-new-code-en.mjs` z bazą 2f253ff38f i z bazą 479f0269ed: 0 trafień, kod 0 (2 ostrzeżenia o ID tematu, nieblokujące) | spełnione |
| R2/R3 stopka i nieprzepisane commity | trzy nowe commity: stopka bez nazwy modelu; 6634ddb48a jest przodkiem | spełnione |

Kryteria niezmierzone:
- Zachowanie w natywnym oknie aplikacji: NIE_ZMIERZONO, dispatch zabrania uruchamiania.
- Nowa jednostka gracza z prawdziwego silnika: silnik jej nie tworzy (BRAK ŹRÓDŁA, D6); sprawdzono front na atrapie.

## Zakres

`git merge-base 2f253ff38f HEAD` = 2f253ff38f. Diff względem niego: 20 plików, brak `gra/`, `rust-port/`, `.github/`. Wszystkie na allowliście, poza dwoma dopuszczonymi osobno: `camera.rs` (dopisek rundy 2) i `siege_tests.rs` (sam test; dopisek rundy 3: „Brakujący test dopisz”).

TESTY (świeży worktree na c598ba6e6a, RUSTUP_TOOLCHAIN=1.100.1):
- `cargo test --features gpu3d --lib`: 366 zielonych, 0 czerwonych, 11 pominiętych (temat nie dodaje pominięć)
- clippy `--all-targets -D warnings` z `gpu3d` i bez: kod 0; `cargo fmt --check`: kod 0
- `cargo test --test bridge_contract`: 66 zielonych, 0 czerwonych
- front `node --test`: 804 testy, 803 zielone, 0 czerwonych, 1 pominięty (pomiar na żądanie)
- `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0
- `git diff --check`: kod 0
- `bramki-przed-push.mjs --base 2f253ff38f`: kod 0; długie i tylko-CI części narzędzie zostawia CI (m.in. Windows, MSRV, harnessy przeglądarkowe)
- mutacje M1 i M2 na `runtime.rs`: obie czerwone, cofnięte z kopii

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora. Wip poszedł dalej do 819244c75f (D4-33, zmiany poza `src-tauri`); scala się bez konfliktu, a bramki mierzono na c598ba6e6a, nie na tym połączeniu.
DEPLOY/PUSH: NIE WYKONANO
