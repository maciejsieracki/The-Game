STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230
GOAL: Gracz zawsze dostaje miejsce startu jako pierwszy, niezależnie od liczby cywilizacji; pozostałe cywilizacje rozmieszczane są potem; gdy któraś się nie mieści, po założeniu pierwszego miasta komunikat z liczbą niezmieszczonych (Fluent pl i en).

## Co zrobiła runda 4
Blokada rundy 3 (dwa czerwone testy w `p6_d4_player_cluster`) zamknięta po rozszerzeniu allowlisty. Implementacja (silnik, front, Fluent) bez zmian; w kodzie zmienił się tylko `rust-port/engine/tests/p6_d4_player_cluster.rs`.

Test:
- Mapy z klastrem gracza: asercje bez zmian.
- Mapy bez klastra: pozostałe klucze nadal porównywane z webem. W miejsce pustych `aiOwners` i `spawnCities` weszły asercje odstępstwa wobec przypadku bliźniaczego webu (ta sama mapa z włączonymi miastami-państwami): start gracza, liczba rywali (`civTypesCount - 1` = 4), ich cywilizacje, właściciele i stolice.
- Diff różni się od propozycji z rundy 3: zamiast `assert_ne` na niepustość są konkretne wartości z webu (dopisek kierownika wymaga liczby rywali). Teren, las, rzeki i złoża przypadków bliźniaczych są sprawdzane jako równe; wioski różnią się z liczbą miast-państw.

Uwaga do odstępstwa: na mapach bez klastra stolice rywali nie muszą być tam, gdzie web liczy je wewnętrznie przy pustym klastrze (i nie wystawia). Na 40%/seed 2 jedna stolica to [143,17] zamiast [58,17], bo jest odsuwana od stolicy gracza. Jest to to samo miejsce, które web daje przy włączonych miastach-państwach.

## Pomiar PRZED i PO
| | PRZED (HEAD 53f83d528) | PO (dfe4bd083) |
|---|---|---|
| `p6_d4_player_cluster` + `p6_d4_player_first_start` | 6 passed, 2 failed (`islands_20_…`, `islands_30_…`: `aiOwners`, `spawnCities`) | 8 passed, 0 failed; w tym wszystkie 9 przypadków `-off` Standardowy/wyspy (7 przez `P6_D4_PLAYER_CLUSTER`) |
| `suite_g04` w całości | 379 passed, 2 failed (runda 3) | 381 passed, 0 failed, 4 ignored |

## Sprawdzenie 105 wierszy z pomiaru poz. 26 (runda 3 tego nie zrobiła)
Tymczasowa sonda (release, niezacommitowana) utworzyła sesję dla każdego ze 105 wierszy `BRAK_KLASTRA_GRACZA` (Standardowy/wyspy, ląd 20/30/40%, seedy 1-5, 2-8 cywilizacji, 0 miast-państw). Wynik 105 ze 105:
- start przejezdny z przejezdnym sąsiadem;
- pierwsze miasto założone na starcie;
- rywali `k - 1`, wszystkie ich stolice stoją;
- `unplacedCivilizations = 0`.

Wiersze: `22-pomiar-105-sesji.txt` w katalogu przebiegu.

## Kryteria końca
1. PRAWDA: 105/105 sesji (wyżej), 9 przypadków wektorów, `p6_d4_player_first_start` (także mapa, na której jedna cywilizacja wypada).
2. PRAWDA: gałąź działa tylko przy pustym układzie gracza; test porównuje cały `ClusterSpawnPlan` na 3 mapach i plan sesji z wektorem webu. Wektorów nie zmieniałem.
3. PRAWDA: testy Rust i node (przycisk, okno 3D, wczytanie, zero).
4. PRAWDA, z uwagą o M2 i M2b.
5. PRAWDA: `p6_d4_player_cluster`, `p6_d4_start_hex`, `bridge_contract` zielone. `p6_d4_rival_distance` nie istnieje w bazie.

## Mutacje
| Mutacja | Wynik |
|---|---|
| R1 (runda 4): sesja gubi jednego rywala przy 0 miast-państw | czerwony 2/2 (`session rival owners`, `session rival capitals`) |
| M1 (runda 4, na `p6_d4_player_cluster`): sesja liczy plan jak web | czerwony 2/2 (start, rywale) |
| Runda 4, front w Chromium: próg `count > 0` zmieniony na `count > 5` | brak komunikatu w pl i en |
| Z rundy 3 (kod bez zmian): M1, M2c, M3a-M3d, U1-U6 | czerwone |
| Z rundy 3: M2 (nadpisanie także niepustego układu gracza), M2b (dodatkowe losowanie po bloku gracza) | przeżyły: bez obserwowalnej różnicy na mapach testu |

Mutacje cofnięte przez `git checkout` na plikach źródłowych.

## TESTY (PO), RUSTUP_TOOLCHAIN=1.100.1
- `suite_g04` 381 passed, 4 ignored (zawiera nowy test); `suite_g06` 372 passed (zawiera `p6_m00_skeleton`).
- `suite_guard` 7, `bridge_contract` 66.
- engine: `cargo fmt --check`, `clippy --all-targets -D warnings` zielone; `generate.py --check` OK.
- `client`, `view-model`, `i18n`: test, fmt, clippy zielone.
- Front: `npm ci`, typecheck, check, typecheck:harness, harness:i18n, harness:i18n:mutate: kod 0; `node --test` 808 passed, 0 failed, 1 skipped (bez `tools/testdata-gen.test.mjs`, jak w rundzie 3).
- KOD-EN: 0 trafień, 5 ostrzeżeń (nie blokują). `git diff --check` czysty.
- Pozostałe zestawy (g01-g03, g05, g07-g12) i `r3d_sejw_stan_3d`, `p4_save_load_bridge`: przebieg z rundy 3, nie powtarzane (od tamtej pory zmienił się tylko plik testu z g04).

## Komunikat w przeglądarce
Zrzuty z Chromium (Playwright): `22-toast-pl.png`, `22-toast-en.png`. Strona tymczasowa ładowała przez vite prawdziwe moduły `unplacedCivsNotice`, `hintToast` i i18n, spięte jak w `main.ts`. Nie jest to cała aplikacja: podpięcie w `main.ts` pokrywa test jsdom (U4, U5). Natywnej aplikacji Tauri nie uruchamiałem.

## Uwaga poza zakresem
`p6_d4_civ_capacity` (pomiar poz. 26) nadal liczy wariantem webu, więc dla 0 miast-państw na Standardowy/wyspy nie odpowiada już sesji. Test jest zielony; pliku nie zmieniałem.

ZMIANY/COMMIT: rundy 3 bez zmian (9da60e222, ee5f69789, d088ae101, c184c33ff, cca642526); runda 4: dfe4bd083 (test) i commit tego raportu z dowodami. Diff od bazy ed6a27a963 mieści się w allowliście z dopiskami rund 2 i 4. Bez zmian w `gra/`.
BLOKADY: brak. `.target`, `node_modules` i pliki tymczasowe usunięte, procesy zakończone, worktree tematu zachowany.
RUNDY: 4 (zlecenie: 4/10; dispatch: limit 5).
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
