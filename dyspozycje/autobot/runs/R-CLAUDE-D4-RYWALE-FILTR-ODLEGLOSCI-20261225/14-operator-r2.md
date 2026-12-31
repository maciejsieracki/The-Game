STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225
GOAL: Po założeniu pierwszego miasta gracza sesja portu ma te same miasta-państwa typu gracza i te same miasta obcych cywilizacji co web (pin 07d2fbd72); strzeże tego test z wektorami z uruchomionego pinu.

GOAL osiągnięty na zmierzonym zakresie: 63 z 63 map i 252 z 252 założeń bez różnic (przed poprawką 25 z 63 map).

## 1. Poprawki w `playable/first_city.rs` (punkty 1 i 2 rundy 2)

- A: `check_can_found` bierze próg miasta-państwa z `start_position::min_city_distance_start_city_state()` = 3 (web `cities.ts:1119`, `:1303-1305`). Przedtem brał 5, czyli odstęp w klastrze.
- B: właściciel miasta-państwa typu gracza trafia do `start_city_state_owners` zaraz po założeniu miasta, jak `c.startCityState = true` w webie (`main.ts:11162-11164`). `push_city` bez zmian.

Wszystkie wywołania `check_can_found` sprawdzone w pinie (linie portu po poprawce):

| Port | Wywołanie | Web | Zgodne |
|---|---|---|---|
| `:123` | stolica gracza (brak innych miast) | `canFoundCity`, `cities.ts:1262` | tak |
| `:396` | miasta-państwa typu gracza, `founding_city_state = true` | `foundCityAt(..., true)`, `main.ts:11162` | tak, po A |
| `:464` | obce klastry, `is_city_state` | `foundCityAt(..., isCS)`, `spawnPendingForeignClusters`, `main.ts:11304-11400` | tak, po A i B |
| `:570` | miasto bonusowe, bez kontroli odległości | `foundCityAt(..., false, true)`, `grantDifficultyStartBonusesForMajorCapital` | tak |
| `:622` | wybór pola miasta bonusowego | `canFoundCity(c.q, c.r, cities, map)`, `pickBonusCityHex` w `ai-difficulty-bonus.ts` | tak, po A i B |

Sprostowanie raportu r1: zwykły próg (`MIN_CITY_DISTANCE`) wynosi 4, nie 5 (`miasto-params.json`, pin i port). Bez poprawki B obca stolica obok miasta-państwa gracza była sprawdzana progiem 4 zamiast 3.

## 2. Porównanie na 63 mapach z rundy 1 (punkt 4)

| Stan portu | Mapy bez różnic | Założenia z różną listą miast |
|---|---|---|
| przed poprawką (r1) | 25 z 63 | 108 z 252 |
| po poprawkach A i B (dziś, kod z worktree) | 63 z 63 | 0 z 252 |

Porównane: plan, pozycje, właściciele, nazwy, kolejność, liczba miast i lista odrzuconych. Dane webu to te same 63 mapy co w r1. Nadal NIE_ZMIERZONO: 9 map Mały z 9 miastami-państwami (pangea, wyspy, ziemia), większe rozmiary map, drugi fotel.

## 3. Test `p6_d4_rival_distance` (punkt 3)

`KNOWN_GAPS` i jego obsługa są usunięte. Wszystkie 19 założeń na 8 mapach musi być równe webowi. Usunięta została też asercja pomocnicza, która liczyła tylko założenia spoza `KNOWN_GAPS`; bez listy powtarzała asercję o odrzuceniach.

Mutacje, każda czerwieni test z różną listą miast; cofnięte przez kopię pliku (porównanie bajtowe zgodne):

| Mutacja | Założenia z różnicą |
|---|---|
| cofnięcie A (próg 3 → 5) | 7 |
| cofnięcie B | 2 |
| własna 1: obce klastry bez kontroli odległości | 14 |
| własna 2: zwykły próg 4 → 3 | 9 |

## 4. Istniejące testy (punkt 5)

Żadna istniejąca asercja nie wymagała zmiany: w pełnym silniku i kliencie nie padł żaden test.

## 5. `p6_d4_civ_capacity.rs` (punkt 6)

- Kopia reguły ma parametr `FoundingRule`. `StoredData` to reguła sprzed poprawki (próg 5, rywale gracza nie liczeni jako miasta-państwa). `Session` to reguła obecnej sesji (próg 3, rywale są miastami-państwami).
- Test kontrolny zapisanych danych liczy regułą `StoredData` i jest zielony. Pomiar wybiera regułę zmienną `D4_RULE`; domyślna `stored` pasuje do zapisanych CSV.
- Walidacja sesji przedtem tylko wypisywała liczby. Teraz wymaga równości z kopią reguły.
- Ta równość wykryła drugą różnicę kopii: gdy plan odrzuca stolicę klastra, awansuje na stolicę pierwsze przyjęte miasto (`cluster-start.ts:300-312`), a kopia liczyła je jako miasto-państwo. Sesja robi to jak web. Poprawione tylko dla `Session`; łączna liczba miast ani kolumna `fits` w próbce od tego nie zależą.
- Walidacja uruchomiona jako ignored: 26 sesji w 7 konfiguracjach (Malenki i Mały, oba typy, trudność Normalny, czyli bez miast bonusowych), wszystkie zgodne.

CSV i limity nie były przeliczane.

### Materiał do osobnej decyzji: o ile rośnie pojemność

9 komórek, po 5 seedów, 36 kombinacji liczby cywilizacji i miast-państw (180 wierszy na komórkę). „Wszystko się mieści” = kolumna `fits`. Kolumna „przed” zgadza się z zapisanymi CSV w 1620 z 1620 wierszy.

| Komórka | Miasta przed → po | Wiersze, w których wszystko się mieści |
|---|---|---|
| Malenki kontynenty 20% | 2704 → 2859 (+5,7%) | 113 → 129 |
| Malenki kontynenty 30% | 2956 → 3001 (+1,5%) | 151 → 165 |
| Malenki kontynenty 50% | 3012 → 3023 (+0,4%) | 170 → 178 |
| Malenki wyspy 20% | 2896 → 2950 (+1,9%) | 131 → 137 |
| Malenki wyspy 30% | 2948 → 3006 (+2,0%) | 143 → 162 |
| Malenki wyspy 40% | 2950 → 3014 (+2,2%) | 143 → 171 |
| Mały kontynenty 20% | 3788 → 3802 (+0,4%) | 164 → 170 |
| Mały wyspy 20% | 3695 → 3744 (+1,3%) | 144 → 152 |
| Mały wyspy 30% | 3806 → 3814 (+0,2%) | 172 → 179 |
| Razem | 28755 → 29213 (+1,6%) | 1331 → 1443 z 1620 |

W żadnym wierszu miast nie ubyło. Pary z menu kreatora, które dziś mają limit, a w próbce przeszły na 5 z 5 seedów:

- Malenki kontynenty 50%, 5 cywilizacji i 5 miast-państw: 3 → 5
- Malenki wyspy 40%, 3 cywilizacje i 5 miast-państw: 3 → 5
- Mały wyspy 30%, 6 cywilizacji i 6 miast-państw: 4 → 5

Najciaśniejsze pary nadal się nie mieszczą. Malenki kontynenty 20%, 5 cywilizacji: 1 → 2 z 5 przy 3 miastach-państwach, 0 → 1 przy 4 i 5. Malenki wyspy 20%, 5 cywilizacji i 5 miast-państw: 0 → 0.

Wniosek: część limitów w `new-game-limits.json` (gałąź D4-28, jeszcze poza bazą tego tematu) jest po poprawce prawdopodobnie ostrzejsza, niż trzeba. Pięć seedów nie wystarcza do ustalenia nowych wartości; do tego potrzebny jest pełny pomiar po 20 seedów.

## 6. Kandydat do osobnego tematu

`render_frame.rs`, `econ_cities_of` (`:1292`): podświetlenie zakładania miasta nie przekazuje `startCityState`, więc przy miastach-państwach używa zwykłego progu zamiast 3, i wskazuje mniej pól niż web. Tamtejsze opisy podają odstęp 5; zwykły próg w danych to 4. Nie zmieniałem. `playable.rs` nie ma własnej reguły odległości przy zakładaniu.

ZMIANY/COMMIT: `rust-port/engine/src/domain/playable/first_city.rs`, `rust-port/engine/tests/p6_d4_rival_distance.rs`, `rust-port/engine/tests/p6_d4_civ_capacity.rs`, ten raport. SHA podaje wynik etapu (commit zawiera ten plik).

TESTY (1.100.1):
- pełny silnik `cargo test --locked --all-targets --no-fail-fast`: 53 binarki, 5827 zdanych, 0 błędów, 8 pominiętych. Puszczony jednym przebiegiem, nie w częściach, przed ostatnią zmianą w `p6_d4_civ_capacity.rs` (liczenie awansowanych stolic); `src/` od tego czasu bez zmian;
- po tej zmianie ponownie całe suite_g04 (nowy test, civ_capacity, start_hex, start_city_names, genopts_session), suite_g06 (p6_m00_skeleton) i suite_guard: exit 0;
- pełny client `--all-targets`: 293 zdane, 0 błędów;
- `p6_d4_rival_distance`: 2 z 2, 6,8 s lokalnie (profilu CI nie mierzyłem);
- `clippy --locked --all-targets -D warnings`: exit 0; `cargo fmt --check`, `git diff --check`, `generate.py` (0 zmian): zielone;
- KOD-EN: 0 trafień, 1 ostrzeżenie nieblokujące (tekst powodu odrzucenia z webu);
- zakres wobec 3c17d28ee mieści się w allowliście.

Nie uruchamiałem testów renderer, view-model, src-tauri ani frontendu.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Dane robocze: /tmp/claude-0/s/130721666475/scratchpad/wf-rywale-odleglosc/r2 (`a63.log`, `full.log`, `final.log`, `client.log`, `clippy.log`, `mut-*.log`, `sess*.log`, `cap-*.csv`, `agg.py`).
