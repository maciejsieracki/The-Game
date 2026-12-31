STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230
GOAL: Gracz zawsze dostaje miejsce startu jako pierwszy; pozostałe cywilizacje potem. Gdy któraś się nie mieści, po założeniu pierwszego miasta gracz dostaje komunikat z ich liczbą (Fluent pl i en).
ZMIANY/COMMIT: stan oceniany 6974b8bca88d9287a40b7beed695adabc84c6b64; merge-base z bazą = ed6a27a963de3040f25331df7a191a5c63daa177. Zakres mieści się w allowliście (z rozszerzeniami z dopisków rund 2 i 4). Kodu nie poprawiałem i nie commitowałem.
RUNDY: 4/10
BLOKADY: brak
NASTĘPNY KROK: push -fc przez kierownika, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów i brak odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. defenseNeeded=false.

## Kryteria końca
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Na mapach z poz. 26, gdzie gracz nie ma klastra lub ktoś wypada, gracz ma prawidłowy start | Własna sonda (poza repo) na wierszach z CSV `p6_d4_civ_capacity_data`. 105 wierszy BRAK_KLASTRA_GRACZA (Standardowy, wyspy, ląd 20-40, seedy 1-5) i 256 wierszy z wypadającą cywilizacją (Malenki i Mały). Funkcja planu sesji `build_session_cluster_start_plan`: 361/361 ma plan, start przejezdny, przejezdnego sąsiada i nazwę stolicy. W 105 wierszach BRAK web daje start (0,0), port daje prawidłowy start i komplet stolic rywali (najbliższa 19 heksów). Pełne `PlayableGame` z założeniem miasta: 35 wierszy, wszystkie założyły miasto | spełnione |
| K2. Gdzie dziś wszyscy się mieszczą, wynik bit w bit bez zmian, z testem na istniejących wektorach | `build_cluster_spawn_plan == build_cluster_spawn_plan_player_first` w 256/256 wierszach z klastrem gracza. W kodzie jedyna nowa gałąź wymaga pustego klastra gracza i nie losuje. Pole licznika przy 0 nie trafia do JSON. `maps_where_the_web_has_a_player_cluster_are_unchanged` i cały zestaw silnika zielone | spełnione |
| K3a. Liczba w kontrakcie, liczona po pierwszym mieście | `startPlan.unplacedCivilizations`. Test silnika zielony. Sonda: pole zgadza się z definicją "zamówione cywilizacje bez stolicy na mapie" | spełnione |
| K3b. Komunikat dokładnie raz, tylko gdy > 0; zapis i wczytanie go nie powtarzają | `node --test unplacedCivsNotice.test.mjs main.mapState.test.mjs`: 27/27. Mutacje F1-F5 czerwone | spełnione |
| K3c. Klucze Fluent pl i en; komunikat widoczny | `session-unplaced-civs` w `locales/{pl,en}/session.ftl`, mutacje F6 i F7 czerwone. Prawdziwy Chromium (Playwright, komponenty obserwatora i toastu): pl "...na mapie: 2." i en "...on the map: 1." widoczne, przy 0 brak elementu; mutacja `display='none'` daje isVisible=false | spełnione |
| K4. Nowy test `p6_d4_player_first_start.rs`; mutacja każdego kryterium 1-3 go czerwieni | Bazowo 3/3 (ok. 15-20 s, bez `#[ignore]`). Tabela mutacji niżej | spełnione |
| K5. Zielone p6_d4_player_cluster, p6_d4_start_hex, p6_d4_rival_distance (jeśli jest), bridge_contract | `cargo test --locked --all-targets --no-fail-fast` rc=0: 5832 passed, 0 failed, 8 ignored (g04 381/0, g06 372/0, bridge_contract 66/0, suite_guard 7/0). `p6_d4_rival_distance` nie istnieje w tym stanie | spełnione |
| Dopisek r2: commit po każdym etapie | `git log ed6a27a963..6974b8bca8`: osobne commity etapów | spełnione |
| Dopisek r4: test D4-29 zmieniony tylko pod odstępstwo | Diff: dla map z klastrem porównania wszystkich kluczy bez zmian; dla map bez klastra pozostałe klucze nadal porównywane z webem, a nowe asercje sprawdzają start, liczbę rywali, właścicieli i stolice | spełnione |
| Dopisek r4: implementacji nie przerabiać bez powodu | `git diff be259402ff..6974b8bca8 -- rust-port/engine/src src-tauri locales`: pusty | spełnione |

Kryteria, których nie dało się zmierzyć: brak. Granice pomiaru:
- K1 nie obejmuje wierszy LIMIT_CZASU ani danych Standardowego z generatora 1. Dla Standardowego użyłem pliku kontrolnego generatora 2.
- K2 nie porównywałem przez osobne zbudowanie bazy. Opiera się na równości planów, przeglądzie kodu i istniejących wektorach.
- Treści diffu z raportu 18-operator-r3 nie czytałem (zakaz czytania raportów). Porównałem z opisem z dopisku.

## Mutacje (moje)
| Mutacja | Wynik |
|---|---|
| M1: sesja używa planu webowego | czerwony |
| M2c: wariant "gracz pierwszy" przesuwa stolicę także na mapach z klastrem | czerwony (2 testy) |
| M3a: licznik nie jest zapisywany w stanie | czerwony |
| M3b: gracz liczony jak obca cywilizacja | czerwony (3 testy) |
| M3c: zero serializowane | czerwony (3 testy) |
| M3d: licznik nie jest odczytywany z zapisu | czerwony |
| F1-F7 (zero pokazywane, powtórzenia, usunięte wywołania w main.ts, brak klucza pl lub en) | wszystkie czerwone |
| M2: podmiana układu gracza także przy klastrze (ta sama stolica) | zielony |
| M2b: dodatkowe losowanie po ułożeniu gracza | zielony |

M2 i M2b nie zmieniły wyniku na trzech przypadkach testu. Przy M2 późniejszy przepak miast-państw gracza (`cluster_compute.rs`, "FALA 185") odtwarza listę miast. K4 jest spełnione przez M2c, a kod nie zawiera dodatkowego losowania. Nie wymaga poprawki.

## TESTY (bramki)
- `generate.py --check` rc=0; unittest zestawów: 7 OK.
- `cargo fmt --all -- --check` i `clippy --all-targets -- -D warnings` (silnik): rc=0. Pierwszy przebieg fmt był czerwony wyłącznie przez moją tymczasową sondę w `examples/`; po jej usunięciu rc=0.
- `civ-client`: fmt, testy 293/0, clippy rc=0. `view-model`: fmt, testy 160/0, clippy rc=0. `rust-port/i18n`: 6/0.
- Frontend: `npm ci`, `check`, `typecheck` rc=0. `node --test` (src i tools): 823, 818 pass, 0 fail, 5 skipped. `harness:i18n`, `harness:i18n:mutate`, `test:i18n` rc=0. `harness:newgame-rust-path`: 24 przypadki, 0 niespełnionych.
- KOD-EN: 0 trafień, 5 ostrzeżeń nieblokujących.
- `git diff --check` czysty.
- Nie uruchamiałem natywnej aplikacji Tauri ani `node tests/bridge_contract.cjs`.

## Uwagi (bez poprawki przed integracją)
1. Licznik obejmuje cywilizacje bez stolicy. W 10 z 11 pełnych sesji kontrolnych z licznikiem większym od 0 wszystkie cywilizacje policzone jako niezmieszczone miały jednak na mapie miasta-państwa swojego typu. Jest to zgodne z definicją pomiaru poz. 26 (liczy stolice). Gracz może mimo to widzieć miasta tej nacji. Do wiadomości właściciela, jeśli chciałby inne brzmienie komunikatu.
2. Po założeniu miasta kliknięciem w oknie 3D komunikat pojawia się w oknie głównym. Tak samo działają inne komunikaty w tym porcie.
3. Weryfikacja w przeglądarce dotyczyła komponentów (obserwator, toast, teksty Fluent). Podpięcie w `main.ts` pokrywają testy node z mutacjami F4 i F5.
4. W worktree tematu leży nieśledzony `23-evaluator-r4.md`. Nie czytałem go i nie ruszałem.
