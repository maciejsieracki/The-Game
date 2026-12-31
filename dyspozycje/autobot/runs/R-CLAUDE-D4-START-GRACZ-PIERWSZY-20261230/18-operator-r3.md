STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230
GOAL: Gracz zawsze dostaje miejsce startu jako pierwszy, niezależnie od liczby cywilizacji; pozostałe cywilizacje rozmieszczane są potem; gdy któraś się nie mieści, po założeniu pierwszego miasta komunikat z liczbą niezmieszczonych (Fluent pl i en).

## Decyzja do podjęcia (jedyna blokada)
Implementacja jest kompletna i zacommitowana. Kryterium 5 ma dwa czerwone testy w `rust-port/engine/tests/p6_d4_player_cluster.rs`, a tego pliku nie ma w allowliście:
- `islands_20_without_city_states_have_no_player_cluster`
- `islands_30_without_city_states_have_no_player_cluster`

Przyczyna: test (D4-29) wymaga, by na mapach bez klastra gracza sesja miała puste `aiOwners` i `spawnCities` jak web. Zatwierdzone odstępstwo wymaga, by po graczu rozmieścić pozostałe cywilizacje. Różnią się wyłącznie te dwa klucze. Obu warunków nie da się spełnić bez obchodzenia testu.

Proszę o zgodę na poniższą zmianę (dla map z klastrem gracza asercje bez zmian; dla map bez klastra dwa porównania z webem zastępują dwie asercje odstępstwa). Sprawdzone: po chwilowym nałożeniu `p6_d4_player_cluster` i nowy test dają razem 8 passed, 0 failed; potem plik cofnięty.

```diff
--- a/rust-port/engine/tests/p6_d4_player_cluster.rs
+++ b/rust-port/engine/tests/p6_d4_player_cluster.rs
@@ -11,9 +11,8 @@
-//! Known limit, not asserted here: for a case without a player cluster the session does not start at
-//! the web's (0,0) but at `find_best_player_start_hex` (`playable_map_gen.rs`,
-//! `build_session_cluster_start_plan` returns `None`).
+//! Approved deviation (R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230): for a case without a player cluster
+//! the session gives the player a start and then places the rivals; the web has start (0,0) and no rival.
@@ fn check(name: &str) -> bool {
     for (key, port) in session.as_object().expect("object") {
-        if has_cluster || !matches!(key.as_str(), "start" | "startCityName") {
+        let player_first = matches!(
+            key.as_str(),
+            "start" | "startCityName" | "aiOwners" | "spawnCities"
+        );
+        if has_cluster || !player_first {
             compare(&format!("session {key}"), port, &case[key]);
         }
     }
+    if !has_cluster {
+        assert_ne!(session["start"], case["start"], "{name}: player start");
+        assert_ne!(
+            session["aiOwners"],
+            json!([]),
+            "{name}: rivals after the player"
+        );
+    }
```
Ten sam diff jako patch: /tmp/claude-0/s/130721666475/scratchpad/p6_d4_player_cluster.proposed.patch

Do potwierdzenia przy okazji: komunikaty zmieniłem w `locales/pl/session.ftl` i `locales/en/session.ftl`. Stąd front czyta Fluent; dispatch wskazywał ścieżki `rust-port/i18n/**` lub `src-tauri/frontend-v2`, ale tam plików `.ftl` nie ma.

## Ustalenie przyczyny (hipoteza z rundy 2 potwierdzona w kodzie)
Kolejność przydziału nie była przyczyną: gracz jest w `compute_clusters` pierwszy. Gdy żaden heks nie przechodzi bramek gracza, a miast-państw jest 0, układ gracza zostaje pusty (web `clusters.ts:3788-3801`). Przy co najmniej 1 mieście-państwie przepakowanie (`clusters.ts:3924-3950`) i tak stawia stolicę w centrum gracza. Przy pustym klastrze web daje start (0,0) i zero slotów (`cluster-spawn.ts:229-243`, `main.ts:10875`). Port dawał wtedy start z punktacji i żadnej innej cywilizacji.

## Zmiany
- `cluster_compute.rs`: nowe `build_cluster_spawn_plan_player_first`. Gdy układ gracza jest pusty, stolica idzie tam, gdzie web stawia ją przy włączonych miastach-państwach. Na 9 z 9 par wektorów pinu (off/default) to ten sam heks. Dalsze kroki separacji widzą stolicę gracza i odsuwają od niej pozostałych. `compute_clusters` i `build_cluster_spawn_plan` zachowują wynik webu. Wydzielone `placed_civ_type_count`.
- `playable_map_gen.rs`: sesja używa wariantu player-first; nowe `session_foreign_civ_count`.
- `playable.rs`, `first_city.rs`: `startPlan.unplacedCivilizations` liczone przy założeniu pierwszego miasta; w JSON tylko gdy > 0.
- Front: `controller/unplacedCivsNotice.ts` i dwa wywołania w `main.ts`; toast 8 s, raz na sesję, także po kliknięciu w oknie 3D.
- `bridge.rs` bez zmian. Liczba jest w stanie, bo założenie miasta kliknięciem w oknie 3D nie zwraca odpowiedzi do okna głównego.

Definicja liczby: żądane cywilizacje poza graczem (z limitem rosteru epoki) minus te, których stolica stoi na mapie po założeniu pierwszego miasta. Obejmuje też stolice odrzucone przez reguły zakładania. Miasta-państwa się nie liczą.

Treść: „Cywilizacje, które nie zmieściły się na mapie: N.” / „Civilisations that did not fit on the map: N.” Bez odmiany liczebnikowej, bo `tools/i18n-plural-call.test.mjs` (poza allowlistą) ma na sztywno 57 kluczy z selektorem liczby.

## Pomiar PRZED i PO
| Mapa | PRZED | PO |
|---|---|---|
| Standardowy/wyspy/20%, seed 1, 0 miast-państw | start [102,40], 0 rywali | start [132,28] (jak web przy włączonych miastach-państwach), 4 z 4 stolic obcych, co najmniej 12 heksów od gracza |
| Malenki/wyspy/20%, seed 8, 8 cywilizacji, 4 miasta-państwa | 1 wypada, brak informacji | 1 wypada, `unplacedCivilizations = 1`, komunikat |

PRZED = nowy test na niezmienionym kodzie (bez wywołania nowej funkcji): 1 passed, 2 failed.

## Kryteria końca
1. PRAWDA dla sprawdzonych map: Standardowy/wyspy 20% seed 1 (nowy test) oraz 30% seed 2 (przebieg `p6_d4_player_cluster`, start [97,72] jak web przy włączonych miastach-państwach). Nie sprawdzałem w sesji wszystkich 105 wierszy z pomiaru poz. 26.
2. PRAWDA: gałąź działa tylko przy pustym układzie gracza. Test porównuje cały `ClusterSpawnPlan` na 3 mapach i plan sesji z wektorem webu; wektorów nie zmieniałem.
3. PRAWDA: testy Rust i node (przycisk, okno 3D, wczytanie, zero).
4. PRAWDA z uwagą o M2 i M2b (niżej).
5. FAŁSZ do czasu decyzji: 2 czerwone w `p6_d4_player_cluster`. `p6_d4_start_hex`, `p6_d4_start_city_names`, `bridge_contract` zielone. `p6_d4_rival_distance` nie istnieje w bazie.

## Mutacje
| Mutacja | Wynik |
|---|---|
| M1: sesja liczy plan jak web | czerwony (1/3) |
| M2: nadpisanie także niepustego układu gracza samą stolicą | przeżyła: końcowe przepakowanie odtwarza miasta-państwa gracza |
| M2b: dodatkowe losowanie po bloku gracza w wariancie player-first | przeżyła: na 3 mapach testu bez obserwowalnej różnicy |
| M2c: gracz przenoszony mimo istniejącego klastra | czerwony (3/3) |
| M3a: liczba nie jest zapisywana | czerwony (1/3) |
| M3b: gracz liczony jako obca cywilizacja | czerwony (3/3) |
| M3c: zero trafia do JSON | czerwony (3/3) |
| M3d: liczba ginie przy wczytaniu | czerwony (1/3) |
| U1-U6: powtórka po wczytaniu, brak strażnika „raz”, komunikat dla 0, brak wywołania z okna 3D, brak wywołania z okna głównego, brak klucza pl | wszystkie czerwone |

## TESTY (PO)
- Nowy `p6_d4_player_first_start`: 3 passed, 0 ignored, ok. 20-50 s (limit 90 s).
- Silnik, wszystkie 12 zestawów: g01 536; g02 504; g03 433; g04 379 passed, 2 failed (wyżej), 4 ignored; g05 401; g06 372 (z `p6_m00_skeleton`); g07 267; g08 394 (1 ignored); g09 408; g10 298; g11 509; g12 481 (1 ignored).
- Samodzielne: suite_guard 7, bridge_contract 66, r3d_sejw_stan_3d 42, p4_save_load_bridge 65. Pozostałych samodzielnych targetów nie uruchamiałem.
- client i view-model: zielone; i18n: 6 passed.
- `cargo fmt --check`, `clippy --all-targets -D warnings`, `generate.py --check`, `git diff --check`: zielone.
- KOD-EN: 0 trafień, 4 ostrzeżenia (identyfikator tematu i nazwa pola `miasta`).
- Front: typecheck, check, typecheck:harness, harness:i18n, harness:i18n:mutate: kod 0; `node --test` 808 passed, 0 failed, 1 skipped. Bez `tools/testdata-gen.test.mjs` (wymaga three.js i Chromium).
- Natywnej aplikacji Tauri nie uruchamiałem; komunikat sprawdzony w jsdom, nie w przeglądarce.

## Uwaga poza zakresem
`p6_d4_civ_capacity` (pomiar poz. 26) nadal liczy wariantem webu, więc dla 0 miast-państw na Standardowy/wyspy nie odpowiada już sesji. Test jest zielony; pliku nie zmieniałem.

ZMIANY/COMMIT: 9da60e222 (silnik), ee5f69789 (komunikat), d088ae101 (test i zestawy), c184c33ff (KOD-EN), cca642526 (komunikat bez selektora liczby), plus commit tego raportu. Worktree tematu zachowany, bez procesów w tle i mutacji; `.target` i `node_modules` usunięte. Bez zmian w `gra/`.
BLOKADY: zgoda na zmianę `tests/p6_d4_player_cluster.rs` (patrz wyżej).
RUNDY: 3 (zlecenie: 3/10; dispatch: limit 5).
NASTĘPNY KROK: kierownik rozszerza allowlistę o `tests/p6_d4_player_cluster.rs`, patch zostaje nałożony i zacommitowany, ponowny przebieg g04, potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO
