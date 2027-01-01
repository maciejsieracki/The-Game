# Final Control — runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D2-PPM-W-MARSZU-20270101

GOAL: prawy klik w trakcie marszu w oknie 3D czyści zaznaczenie jak web, a figurka dochodzi do celu i dźwięk trwa do końca animacji.

## ZMIANY/COMMIT

Oceniany stan: `43e0cc75882c9b7156b4e065b8d7b63464575028` (gałąź `claude-wip/d2-ppm-marsz`). Merge-base z bazą `933bf617874d3ae01c2499b5687447ad1f58a60e` to sama baza. Final Control nie zmieniał kodu i nie commitował; ten plik jest jedynym dopisanym.

Zakres: 10 plików, wszystkie w allowliście — `src-tauri/src/gpu3d/` (`arrival.rs`, `march_audio_tests.rs`, `pacing.rs`, `runtime.rs`, `testdata/next-army.json`) i katalog runu. `siege_tests.rs`, `scene.rs`, `rust-port/`, `.github/`, `gra/` bez zmian.

## Orzeczenia o zarzutach

### 1. NAPRAW (zarzut zasadny, naprawa już wykonana, nic więcej do zrobienia)

- Web `main.ts:7104-7105` (pin 07d2fbd72) to `setArmyListSelectedId(null); refreshD1bHud();` w `clearPlayerUnitSelectionStateOnly`. Wywołanie idzie od razu przy kliknięciu; `mouseup` button 2 (`:32353-32357`) nie ma strażnika `isAnimating`.
- Port `runtime.rs:1010-1013`: przy PPM i czekającym marszu (`arrival.waits_for`) nie ma wywołania `arrival.order`. `main` słyszy dopiero zdarzenie marszu z `Arrival::release`. Sonda: `state-changed` wychodzi tylko w klatce 14, razem z końcem glide.
- Baza: PPM szedł przez `World::click` → `Changed` → przeładowanie; Escape wołał `arrival.order`, więc w trakcie glide czekał na dojście. Opis „Port przed” jest zgodny z kodem bazy.
- `tabela.md:8` zawężony do `:7096-7103`, nowy `tabela.md:9` z oceną RÓŻNICA, jedno zdanie w uwagach `10-operator-r1.md` (sprawdzone w diffie `de3a7f7c27`). Odnośniki `cameraFocusPanels.ts:335` i `:352` to faktycznie wywołania `setArmyListSelectedId`.
- `de3a7f7c27` i `43e0cc7588` zmieniają tylko pliki `.md` katalogu runu.
- Nie trafia do decyzji człowieka: web rozstrzyga zachowanie, a różnica wynika z kryterium 2 tego tematu i z D2-48. Jest jawnie zapisana.

### 2. NAPRAW (zarzut zasadny, naprawa już wykonana, nic więcej do zrobienia)

- Web: `:7091` → `clearPlannedMarch` (`:31050-31056`; `:31052` zostawia plan z `attackUnitId`); plan powstaje w `:31285`, przed `executeMarchSegmentForUnit` (`:31295`).
- Port: `playable.rs:2551-2558` woła `clear_planned_march_for_unit(id, false)` (od `:1758`), która zostawia tylko plan z celem ataku.
- Własna sonda (nie powtórzenie cudzej): marsz z `(128,60)` na `(134,60)`, odcinek tej tury kończy się na `(130,60)`. Bez PPM po animacji 1 plan i zaznaczona jednostka 2. Z PPM w trakcie glide 0 planów, brak zaznaczenia, ta sama pozycja i te same zdarzenia (`march-audio`, `state-changed`, `unit-arrived`). Przypadku marszu z celem ataku nie mierzyłem; wynika z kodu.
- Nowy `tabela.md:10` z oceną ZROBIONE i dopiskiem o celu odcinka — zgodny z pomiarem.

## Kryteria końca

Dispatch ma trzy kryteria; dopisków rund z dodatkowymi kryteriami nie ma.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| 1. `tabela.md`: web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA / BRAK | `awk` po wierszach: 16 wierszy, każdy 4 kolumny; 12 ZROBIONE, 3 RÓŻNICA, 1 NIE_ZMIERZONO (natywne okno i Windows, zgodnie z dispatchem). Odnośniki web sprawdzone `git show 07d2fbd72:gra/src/main.ts`. Wiersze 16 (kanał tylko w porcie) i 19 (`hudPanelDismiss.ts` bez numeru linii, nasłuch jest w `:27`) nie mają `:linia` | spełnione (uwaga 1) |
| 2a. Test przez prawdziwą trasę okna: rozkaz, PPM w połowie, dalsze tick | `cargo test --locked --features gpu3d --lib` (w całości): 506 passed, 0 failed, 14 ignored. `a_right_click_on_the_way_drops_the_selection_and_keeps_the_march` idzie przez `parse_input` → `handle_cmd` → `tick_frame` → reload | spełnione |
| 2b. Zaznaczenie puste, animacja trwa, pozycja końcowa i zdarzenia jak bez kliknięcia | ten sam test: `selected_unit_id == None`, 0 nakładek zaznaczenia, jednostka na `B`, pozycje żetonów, glide i zdarzenia równe klatka po klatce (3 warianty, w tym PPM przed załadowaniem klatki marszu) | spełnione |
| 2c. Brak Stop przed końcem, Stop na końcu | tymczasowa sonda `fc_probe_tmp`: 20 klatek, glide w 0-13; `stop` tylko w klatce 14 (pierwsza bez glide) — bez kliknięcia, z PPM w klatce 5 i w klatce 0. Sonda usunięta, `git status` czysty | spełnione |
| 2d. Czerwienieje po cofnięciu | `runtime.rs` z `933bf61787`, `cargo test … --lib -- march_audio march_tests`: EXIT 101, 7 passed, 3 failed (PPM: 13 zamiast 20 klatek; Escape: brak zdarzeń dźwięku; `a_finished_march_names_its_unit_once`: przypadek `the right button on the way`). Plik odtworzony z kopii | spełnione |
| 3a. Testy nieusunięte i nieosłabione | `git diff 933bf61787 HEAD -- src-tauri`: 0 usuniętych `#[test]`, 0 nowych `#[ignore]`; 5 usuniętych linii w testach to importy i przeniesienie ciała `frame()` do `events()`; `next-army.json` tylko +1 przypadek, czytany w pętli przez `main.nextArmy.test.mjs` (8/8) | spełnione |
| 3b. Bramki zielone | sekcja TESTY | spełnione |

Polecenia „spisz contextmenu, Escape i lewy klik” oraz „wypisz próbne scalenia” są wykonane: `tabela.md` wiersze 15, 17, 18 i pomiar scaleń niżej.

Czego nie da się tu zmierzyć: natywne okno i Windows (dispatch zakazuje uruchamiania aplikacji, w kontenerze nie ma Windows) — NIE_ZMIERZONO.

## TESTY

Świeży worktree na `43e0cc7588`, toolchain 1.100.1, cargo pod wspólną blokadą.

- `cargo test --locked --features gpu3d --lib`: 506 passed, 0 failed, 14 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`, z `gpu3d` i domyślnie: EXIT 0.
- `cargo fmt --check`, `git diff --check 933bf61787 HEAD`: EXIT 0.
- frontend-v2: `tsc --noEmit`, `typecheck:harness`, `npm run check`, `harness:i18n`, `harness:i18n:mutate`: EXIT 0.
- `node --test` (jawna lista 115 plików): 1108 testów, 1101 pass, 0 fail, 7 skipped.
- `node --test tools/testdata-gen.test.mjs`: 11 pass, 0 fail, 5 skipped.
- `check-new-code-en.mjs --base 933bf617… --head HEAD`: 0 trafień, EXIT 0.
- `node tools/bramki-przed-push.mjs`: kod 0, szybkie bramki zielone; długie i tylko-CI nieuruchomione przez to narzędzie.
- `bridge_contract`: nie dotyczy (`lib.rs` bez zmian).
- Próbne scalenia (`git merge-tree`): `rust-port-wip/civ3-claude-20261220` `017eafde09` — czysto; D2-72 `805e49b968` — czysto; D2-85 `5fdb373e22` — konflikty w `bridge.rs`, `bridge_contract.rs`, `bridgeTypes.typetest.ts`, te same daje sama baza `933bf617`. Kompilacja po scaleniu: NIE_ZMIERZONO.

Worktree Final Control i `d2-102/.target` usunięte.

## Uwagi (nie wymagają poprawki przed integracją)

1. `tabela.md:19` podaje plik weba bez numeru linii (`gra/src/ui/hudPanelDismiss.ts:27`). Wiersz opisuje zachowanie, którego temat nie zmienia.
2. Kandydat na temat z `tabela.md:9` (zdarzenie „tylko zaznaczenie” dla `main`) powinien trafić do rejestru orkiestratora, żeby nie zginął; Final Control nie sprawdzał, czy już tam jest.
3. Temat stoi na D2-96, który według dispatchu czeka na integrację; integracja tego tematu zależy od niej.

BLOKADY: brak

RUNDY: 1/10

NASTĘPNY KROK: integracja orkiestratora (po D2-96).

DEPLOY/PUSH: NIE WYKONANO
