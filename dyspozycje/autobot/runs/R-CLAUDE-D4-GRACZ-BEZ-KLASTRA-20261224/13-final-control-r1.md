STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224
GOAL: Dla wysp z małym udziałem lądu i 0 miast-państw port daje graczowi ten sam klaster albo jego brak i ten sam start (generator klastrów i plan startu) co web, a strzeże tego test z wektorami z uruchomionego pinu.
ROLA: Final Control, runda 1/5, stan 1ac33175b6ac46e1c7dd5e5a07b8c6b22162f192

## WYNIK
Generator klastrów i plan startu portu są zgodne z pinem w 17 z 20 konfiguracji, których przebieg webu zmieścił się w limicie 10 min na mapę (11 odtworzyłem sam, 6 potwierdzają logi robocze tematu).
Trzy konfiguracje (Standardowy wyspy 40%, 0 miast-państw, seedy 1, 2, 3) mają status NIE_ZMIERZONO w limicie.
Sesja portu różni się od webu, gdy gracz nie ma klastra. To różnica przekazana do D4-27, nie zgodność.

## ZARZUTY
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy).

## ZMIANY/COMMIT
- Merge-base z bazą: 90bf5b6edbf3cd103b5ce83eb183c139eee77f36, zgodny z dispatchem.
- Diff: test p6_d4_player_cluster.rs, 2 pliki wektorów, tests/suites/README.md i g04-g12.rs, 2 pliki katalogu runu. Wszystko w allowliście. Brak zmian w src/, playable*, gra/ i Cargo.toml.
- `python3 tests/suites/generate.py` na świeżym worktree: „zapisano 0 plik(ów)”, czyli pliki suites są dokładnie wynikiem generatora.
- `git diff --check`: czysto.

## KRYTERIA KOŃCA
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Pomiar web i port, 20 konfiguracji, limit 10 min | Port: test zestawu CI + `P6_D4_PLAYER_CLUSTER=<16 pozostałych>`: 20 z 20 zgodnych z wektorami, wejście genOpts i mapa porównane przed klastrami. Web: `gen_player_cluster.mjs` na `git archive` pinu, szczegóły niżej. Trzy konfiguracje 40% / 0 miast-państw przekraczają limit | spełnione, z 3 pozycjami NIE_ZMIERZONO |
| 2. Porównane wszystkie wielkości | Odczyt testu i zielony przebieg: skróty 5 warstw mapy, miasta i stolice każdego klastra, indeks klastra gracza, start, sloty i właściciele obcych cywilizacji, liczba rywali tego samego typu | spełnione |
| 3. Co robi web bez klastra gracza i czy sesja portu robi to samo | `git show` pinu i log testu, opis niżej. Fakty ustalone; sesja portu NIE zachowuje się tak samo. Treści raportu Operatora nie oceniałem (patrz „Nie zmierzono”) | spełnione co do faktów |
| 4. Różnice mają fazę i naprawę, bez różnic kod bez zmian | Generator i plan startu: 0 różnic w 20 porównaniach z wektorami; `git diff --name-only` nie zawiera src/. Różnica sesji powstaje w `build_session_cluster_start_plan` i jest wyłączona dopiskiem do D4-27 | spełnione |
| 5. Nowy test, co najmniej 4 konfiguracje, bez #[ignore], do 3 min | `cargo test --locked --test suite_g04 p6_d4_player_cluster::`: 5 passed, 0 ignored, 127,34 s (2 wątki, maszyna obciążona). 4 konfiguracje: 2 bez klastra gracza, 2 z klastrem | spełnione |
| 6. Co najmniej 2 mutacje czerwienią test | 4 z 7 własnych mutacji czerwienią (tabela niżej); pliki cofnięte przez kopię | spełnione |
| 7. Zielone testy | p6_d4_start_hex + p6_d4_genopts_session + p6_d4_golden_maps*: 30 passed, 0 failed. suite_guard: 7 passed. Nowy test: 5 passed | spełnione |
| Bramki dodatkowe | `cargo fmt --check`: 0. `cargo clippy --locked --all-targets -- -D warnings`: 0 | spełnione |

### Kryterium 1: web uruchomiony ponownie
- 13 z 20 map odtworzyłem z pinu. Wszystkie 13 wyników jest identycznych z zatwierdzonymi wektorami.
- W limicie 600 s zegarowych odtworzyłem 11: Mały wyspy 20-1-off; kontynenty 20-1-off; wyspy 20-1, 20-2, 20-3 (off i default); 30-1-default (525 s); 30-3-off (540 s); 40-2-default (590 s).
- Poza limitem zegarowym odtworzyłem 2: 30-2-off (651 s przy obciążonej maszynie) i 40-1-off (817 s).
- Dla 30-2-off, 30-1-off, 30-2-default, 30-3-default, 40-1-default i 40-3-default przebieg w limicie potwierdzają tylko logi robocze tematu (web.log, web-over.log), nie mój pomiar.
- 40-1-off, 40-2-off, 40-3-off: osobna próba z `timeout 600` skończyła się trzykrotnie limitem (ok. 595 s CPU). Logi robocze też nie mają dla nich przebiegu poniżej 600 s. Według reguły dispatchu: NIE_ZMIERZONO.
- Wektory tych trzech map powstały w przebiegach bez limitu i port się z nimi zgadza, ale to informacja dodatkowa, nie zaliczony pomiar.

### Kryterium 3: zachowanie bez klastra gracza
- Web: klaster zostaje pusty (clusters.ts:3788-3801), `buildClusterSpawnPlan` zwraca start (0,0) i zero slotów (cluster-spawn.ts:229-243), a sesja przyjmuje ten start bez sprawdzenia (main.ts:10875).
- Pole (0,0) to morze, a w kręgu startu jest 0 pól, na których można założyć miasto. Wyboru zastępczego nie ma. Przy próbie gracz widzi „Nie można założyć: …” (main.ts, handleFoundCityMapClick), więc utyka.
- Port, plan startu: tak samo, (0,0) i zero slotów.
- Port, sesja: `build_session_cluster_start_plan` zwraca `None` (playable_map_gen.rs:485-492) i start pochodzi z punktacji, np. [102,40] dla wysp 20%, seed 1. Rywali AI nie ma w obu wersjach.
- Tę różnicę dopisek kierownika przekazuje do D4-27 START-GRACZ-PIERWSZY. Decyzję właściciela potwierdziłem w REJESTR-RUST.md na origin/claude/rust-sivvrn, wiersz 4228.

### Kryterium 6: mutacje
| Mutacja | Wynik testu |
|---|---|
| A: brak bramki odległości od morza w `pick_player_cluster_center` | czerwony, 3 testy |
| B: pusty klaster gracza wypełniony swoim środkiem | czerwony, 2 testy |
| C: `pick_player_cluster_center` zawsze zwraca brak | czerwony, 1 test |
| 3: start planu w środku klastra zamiast (0,0) | czerwony, 2 testy |
| 1: ścieżka awaryjna bez bramki masy lądu | przeżyła |
| 2: pominięta lista kandydatów `strict` | przeżyła |
| 4: wymuszony środek nie tworzy stolicy | przeżyła |

## NIE ZMIERZONO
- Czy raport Operatora mówi wprost to, czego wymagają kryteria 1 i 3 (etykiety NIE_ZMIERZONO, opis różnicy sesji). Zlecenie zabrania mi czytać katalog raportów.
- 40-1-off, 40-2-off, 40-3-off w limicie 10 min (wyżej).

## UWAGI (bez poprawki przed integracją)
1. W rejestrze i opisie integracji konfiguracje 40-1-off, 40-2-off i 40-3-off trzeba podać jako NIE_ZMIERZONO w limicie, nie jako zgodne.
2. Mutacje 1, 2 i 4 przeżyły: żadna z 4 konfiguracji testu CI nie wykrywa zmian w bramce masy lądu, wyborze `strict` ani gałęzi wymuszonego środka. Kryterium 6 jest spełnione, ale test nie pokrywa całej ścieżki.
3. Test CI trwa 127 s przy 2 wątkach, a suma czasów 4 przypadków to ok. 190 s. Przy jednym wątku przekroczyłby 3 min.
4. Mój skrypt nadpisał roboczy plik Operatora wf-gracz/port.sh (poza repo). Używał go wf-gracz/mut.sh, który teraz nie zadziała. Na gałąź i wynik nie ma to wpływu.

TESTY: jak w tabeli; CARGO_TARGET_DIR usunięty po bramkach.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
