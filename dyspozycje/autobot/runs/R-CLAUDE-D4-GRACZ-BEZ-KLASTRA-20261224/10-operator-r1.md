STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224
GOAL: Dla wysp z małym udziałem lądu i 0 miast-państw port daje graczowi dokładnie ten sam klaster albo jego brak i ten sam start co web, a strzeże tego test z wektorami z uruchomionego pinu.

## WYNIK

1. Zjawisko występuje na obecnym generatorze (CURRENT) i jest zachowaniem webu. Standardowy, wyspy, 0 miast-państw: web i port nie dają graczowi klastra w 9 z 9 map (20, 30 i 40% lądu, seedy 1-3).
2. Generator klastrów i plan startu portu są zgodne z webem na wszystkich 20 mapach, dla których web dał wynik. 15 z nich zmieściło się w limicie 10 minut, 5 go przekroczyło (tabela niżej). Kodu gry nie zmieniono.
3. Różnica leży tylko w sesji portu, w `rust-port/engine/src/domain/playable_map_gen.rs`. Ten plik jest poza allowlistą, a dispatch nakazuje w takim przypadku BLOCK. Stąd status.

## CO ROBI WEB, GDY GRACZ NIE MA KLASTRA (pin 07d2fbd72)

- `map/clusters.ts:1443`: na mapie o krótszym boku co najmniej 80 stolica musi mieć minimalną odległość od morza. Na tych wyspach nie spełnia jej żaden heks, więc `pickPlayerClusterCenter` (`:752`) zwraca null.
- `map/clusters.ts:3797`: klaster gracza zostaje pusty.
- `map/clusters.ts:3938`: pusty klaster wypełnia dopiero rozmieszczenie miast-państw. Przy domyślnych 6 gracz dostaje więc klaster, a przy 0 nie.
- `map/cluster-spawn.ts:234`: plan bez klastra to start (0,0) i zero slotów. Obce klastry są policzone (4 stolice), ale nie wchodzą do gry, więc nie ma żadnej cywilizacji AI. Wyboru zastępczego nie ma.
- `main.ts:10875`: sesja przyjmuje (0,0) bez sprawdzenia.
- Komunikatu o braku klastra nie ma. Jest tylko ostrzeżenie w konsoli („Klaster 'rzymianie'… tylko 0/1 miast”) i zwykła podpowiedź „Załóż pierwsze miasto w oświetlonym obszarze” (`main.ts:16425`).
- Gracz utyka. (0,0) to morze, a w kręgu startu (promień 8, 45 heksów) jest 0 heksów, na których wolno założyć miasto; to policzono funkcjami webu na każdej z 9 map. Tury też nie zakończy: `main.ts:37972` ją blokuje do założenia miasta (odczyt z kodu, interfejsu webu nie uruchamiano).

## CO ROBI SESJA PORTU

- Z klastrem gracza: start, właściciele AI, miasta do założenia i oczekujące miasta-państwa są takie same jak w webie (11 z 11 map).
- Bez klastra: `playable_map_gen.rs:485-492` odrzuca plan, a gałąź `None` od `:656` wybiera start z punktacji (`find_best_player_start_hex`). Przykład, 20% i seed 1: port (102,40), web (0,0). Gracz zakłada miasto i gra sam na mapie.
- Pierwsza różniąca się faza: przyjęcie planu przez sesję (`build_session_cluster_start_plan`). Wspólne z webem są brak AI, miast i jednostek przed pierwszym miastem.
- Potrzebna zmiana, żeby było jak w webie: przyjąć plan z (0,0) i pustymi slotami zamiast zwracać `None` (`:491`). Skutek: port odtworzy też utknięcie gracza. Należy do pozycji 7 (właściciel plików `playable*`).

## POMIAR

Wejście: jeden zestaw ustawień kreatora dla obu stron, rzymianie, epoka kamienia, trudność normalna, gęstości średnie. `genOpts` złożone przez kod webu i przez sesję portu są równe w każdym przypadku; liczba typów cywilizacji 5 (Mały: 4). „0” to ustawienie „Wyłączone” w kreatorze.

Porównano: skróty mapy (teren, las, rzeki z krawędziami, złoża z epoką, wioski), typ, środek i miasta każdego klastra, indeks klastra gracza, start planu, nazwę stolicy, sloty obcych, liczbę rywali tego samego typu, plan sesji, liczbę heksów pod pierwsze miasto.

| Konfiguracja | Miasta w klastrach (gracz pierwszy) | Start web = plan portu | Start sesji portu | Czas mapy webu wobec 10 min |
| --- | --- | --- | --- | --- |
| Std wyspy 20%, seed 1, 0 | 0/1/1/1/1 | (0,0) | (102,40) RÓŻNICA | w limicie |
| Std wyspy 20%, seed 2, 0 | 0/1/1/1/1 | (0,0) | (107,74) RÓŻNICA | w limicie |
| Std wyspy 20%, seed 3, 0 | 0/1/1/1/1 | (0,0) | (99,45) RÓŻNICA | w limicie |
| Std wyspy 30%, seed 1, 0 | 0/1/1/1/1 | (0,0) | (73,74) RÓŻNICA | w limicie |
| Std wyspy 30%, seed 2, 0 | 0/1/1/1/1 | (0,0) | (106,74) RÓŻNICA | w limicie |
| Std wyspy 30%, seed 3, 0 | 0/1/1/1/1 | (0,0) | (144,75) RÓŻNICA | w limicie |
| Std wyspy 40%, seed 1, 0 | 0/1/1/1/1 | (0,0) | (73,74) RÓŻNICA | NIE_ZMIERZONO w limicie (697 s) |
| Std wyspy 40%, seed 2, 0 | 0/1/1/1/1 | (0,0) | (24,76) RÓŻNICA | NIE_ZMIERZONO w limicie (738 s) |
| Std wyspy 40%, seed 3, 0 | 0/1/1/1/1 | (0,0) | (102,102) RÓŻNICA | NIE_ZMIERZONO w limicie (656 s) |
| Std wyspy 20%, seed 1, domyślne 6 | 7/7/7/7/7 | (132,28) | jak web | w limicie |
| Std wyspy 20%, seed 2, domyślne 6 | 7/7/7/7/7 | (120,61) | jak web | w limicie |
| Std wyspy 20%, seed 3, domyślne 6 | 7/7/7/7/7 | (50,63) | jak web | w limicie |
| Std wyspy 30%, seed 1, domyślne 6 | 7/7/7/7/7 | (110,38) | jak web | NIE_ZMIERZONO w limicie (609 s) |
| Std wyspy 30%, seed 2, domyślne 6 | 7/7/7/7/7 | (97,72) | jak web | w limicie |
| Std wyspy 30%, seed 3, domyślne 6 | 7/7/7/7/7 | (135,42) | jak web | w limicie |
| Std wyspy 40%, seed 1, domyślne 6 | 7/7/7/7/7 | (96,64) | jak web | w limicie |
| Std wyspy 40%, seed 2, domyślne 6 | 7/7/7/7/7 | (67,58) | jak web | NIE_ZMIERZONO w limicie (889 s) |
| Std wyspy 40%, seed 3, domyślne 6 | 7/7/7/7/7 | (96,25) | jak web | w limicie |
| Mały wyspy 20%, seed 1, 0 | 1/1/1/1 | (18,26) | jak web | w limicie |
| Std kontynenty 20%, seed 1, 0 | 1/1/1/1/1 | (82,64) | jak web | w limicie |

Pięć wierszy z przekroczonym limitem: pierwsza próba przerwana po 600 s, potem bieg do końca z limitem 30 min. Według dispatchu mają status NIE_ZMIERZONO; ich wyniki są tylko informacją dodatkową. Maszyna była obciążona innymi tematami (load 5-10 na 4 rdzeniach).

Skutek dla kryterium 1: przy 40% i 0 miast-państw żaden seed nie zmieścił się w limicie, przy 40% domyślnie zmieściły się 2 z 3, a przy 30% domyślnie 2 z 3.

Stan PRZED i PO jest ten sam, bo kod gry się nie zmienił.

ZMIANY/COMMIT: f1dd9bcf98bcfd93cae3a283cf7629a87d4fd717 (test i wektory; raport w osobnym, następnym commicie)
- `rust-port/engine/tests/p6_d4_player_cluster.rs`: nowy test.
- `rust-port/engine/tests/p6_d4_player_cluster_vectors/gen_player_cluster.mjs` i `web-player-cluster.json`: generator i 20 wektorów z uruchomionego pinu (źródła webu bez zmian).
- `rust-port/engine/tests/suites/` (README.md, g04-g12): wynik `generate.py`. `Cargo.toml` bez zmian.

TESTY:
- Nowy test: 4 konfiguracje w każdym biegu, 2 bez klastra gracza i 2 z klastrem. Razem 108 s po kolei, bez `#[ignore]`.
- Pozostałe 16 wektorów trwa ok. 16 min, więc uruchamia je tylko zmienna `P6_D4_PLAYER_CLUSTER=<nazwy>`. Wykonano dla wszystkich 16: zielone. Bez zmiennej test `cases_named_in_the_environment` niczego nie sprawdza i nie liczy się jako dowód.
- Test nie sprawdza startu sesji bez klastra gracza. To różnica opisana wyżej; komentarz w nagłówku testu ją nazywa.
- Mutacje, każda czerwona, cofnięte z kopii pliku (`cmp` zgodny):
  - M1, `cluster_compute.rs`: pusty klaster gracza nie kończy planu. Czerwony przypadek 20% bez miast-państw (4 sloty zamiast 0).
  - M2, `cluster_mass.rs`, `pick_player_cluster_center`: bez bramki odległości od morza. Czerwone oba przypadki 20%.
  - M3, `cluster_compute.rs`: miasta-państwa nie wypełniają klastra gracza. Czerwony przypadek 20% z domyślną liczbą.
- `suite_g04 p6_d4_`: 45 z 45 zielone, w tym `p6_d4_start_hex`, `p6_d4_genopts_session` i `p6_d4_golden_maps`. `suite_guard`: 7 z 7.
- `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings`, `git diff --check`: czyste. Diff wobec bazy mieści się w allowliście.
- Istniejących asercji nie zmieniono.
- NIE_ZMIERZONO: pełny zestaw testów silnika, inne cywilizacje, epoki, trudności i ręcznie wybrani przeciwnicy.

BLOKADY: różnica startu sesji bez klastra gracza leży w `playable_map_gen.rs:485-492` i w gałęzi `None` od `:656`, czyli poza allowlistą. GOAL w części „ten sam start co web” nie jest osiągnięty dla sesji.

UWAGI:
- Kod webu rozstrzyga, więc zgodnie z dispatchem port powinien przyjąć (0,0). Raport R-CLAUDE-D4-START-HEX-20261223 zostawił tę samą sprawę właścicielowi: skopiować utknięcie z webu czy zachować start z punktacji jako świadome odstępstwo.
- Sonda sesji (usunięta przed commitem): silnik przyjmuje pierwsze miasto poza kręgiem startu (114 heksów od startu) i pozwala skończyć turę bez miasta. Krąg sprawdza dopiero `found_city` w `src-tauri/src/gpu3d/map_click.rs`, a blokada tury jest w `mapWindowKeys.ts:114`. Web sprawdza oba warunki w samych funkcjach zakładania miasta i kończenia tury. Ewentualna zmiana też dotyczy plików `playable`.
- Limit dwóch ciężkich procesów przekroczyłem raz, przez ok. 90 s, przy profilowaniu generatora webu obok dwóch pomiarów.
- Trzy własne kolejki pomiarów zatrzymałem po zapisanym PID. Ich procesy potomne wskazał `pgrep -P` (po rodzicu, nie po wzorcu nazwy).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator; równolegle orkiestrator przekazuje poprawkę `playable_map_gen.rs` do pozycji 7 albo rozszerza allowlistę.
DEPLOY/PUSH: NIE WYKONANO
