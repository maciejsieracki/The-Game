STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę; ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: kod w `6c44e485f` i `2f44b3fa0` (na scaleniu `cce07e823`); ten raport w następnym commicie gałęzi `claude-wip/d4-tereny-8`. Zakres sprawdzany wobec wip `c46267959`. `gra/` i `mapgen/` bez zmian.

## Punkty rundy 3

### 1. Kod produkcyjny

| Miejsce | Web (pin 07d2fbd72) | Przedtem (wip) | Teraz |
|---|---|---|---|
| `playable.rs`, warunek startu wycinki | `main.ts:16652` (`applyBuildRequest`) wymaga `nakladka === Las`; `map/improvement-build.ts:1203-1208`: las, własne terytorium, brak trwającej wycinki; teren dowolny | teren `Forest` | nakładka `Las` z `build_terrain(tile)` |
| `playable.rs`, wejście budowy | `computeImprovementBuildImpact` dostaje `terenBazowy` i `nakladka` | `build_terrain(teren)` | `build_terrain(&tile)`, prawdziwy teren i las |
| `playable.rs`, las usuwany przez ulepszenie | `main.ts:16799-16800`: tylko `nakladka = Brak` | teren zmieniany na `Plains` | `forest = false`, teren zostaje |
| `playable.rs`, `finalize_hex_clearing` | `main.ts:17008-17017`: `nakladka = Brak`, potem zdjęcie ulepszeń zależnych od lasu (tartak, obóz łowiecki) | teren zmieniany na `Plains` | `forest = false`, teren zostaje; zdejmowanie ulepszeń bez zmian |
| `player_production.rs:231` | mapa z `terenBazowy` i `nakladka` | `build_terrain(teren)` | `build_terrain(tile)` |

- Gałąź usuwania lasu przez ulepszenie jest martwa w obu wersjach: `removesForest` ma w pinie stałą wartość `false` (`improvement-build.ts:667`), w porcie tak samo.
- Funkcja `set_tile_terrain` straciła użycia i została usunięta.
- Opis `end_clearings_under_cities` mówił, że las pod miastem nie jest obsłużony. Od rundy 1 jest, więc opis poprawiono.

Przegląd różnicy `09ee50f8a..c46267959` w `rust-port` i `src-tauri/src`: szukałem nazw `PlayableTerrain`, `TerrainDto`, `Forest`, porównań tekstowych i nowych ramion `_ =>`. Poza miejscami z dispatchu:
- `p6_ulepszenia_budowa_r1.rs:68` porównywał tekst `"Forest"`. Kompilowałby się i zawsze liczył 0 lasów. Poprawione na `t.forest`.
- `siege_tests.rs:61` (nowy w wip), `r3d_bitwa_dto_playback.rs:44` i `p6_szturm_odznaczenie.rs:88` ustawiały jednolity teren, ale zostawiały las z mapy. Dopisano `forest = false`.
- `scene.rs`: opis „silnik nie zna lasu na wzgórzu” był nieaktualny; poprawiony.
- Żadne nowe ramię `_ =>` w kodzie silnika nie dopasowuje terenu. Wybrzeże w `player_production.rs` sprawdza głębokie i płytkie morze.

### 2. Testy: zmienione asercje i ustawienia

| Test | Było | Jest | Powód |
|---|---|---|---|
| `playable.rs`, moduł `clearing_city_tests`, 2 testy | `Forest` → `Plains` | Łąka z lasem → (Łąka, bez lasu) | web zostawia teren |
| `p6_ulepszenia_budowa_r2`, `k3_wycinka_koszt_startu...` | `Plains` | (Łąka, bez lasu) | jak wyżej |
| r1 i r2, liczba lasów i wybór heksu bez lasu | teren `Forest` | pole `forest` | las jest nakładką |
| r2, `k1_bydlo_na_lesie...`, próba kontrolna | heks z wylosowanym terenem | ten sam heks jako Łąka bez lasu | bydło wymaga Łąki lub Równiny (`FLAT_FARM`, `improvement-build.ts:370`); obie próby różnią się teraz tylko lasem |
| r2, `game_with_terrain` | tylko teren | teren i `forest = false` | ustawienie bez lasu |
| `testdata/city-panel-march.json`, 2 przypadki wejścia do miasta | zwiadowcy zostaje 1 punkt ruchu | zostają 2 | heks miasta (126,63) to Łąka z lasem; założenie miasta zdejmuje las, więc koszt 1 zamiast 2. `terrainMoveCost` pinu na tym heksie: 1 |
| ten sam plik, wyjście z miasta | jednostki stają na (127,61) | (128,61) | dwie trasy o równym koszcie 3. `computePath` uruchomiony z pinu na tej samej mapie daje (127,62), (128,61), (128,60), czyli to samo co port |

Wzorca `city-panel-march.json` dispatch nie wymienia z nazwy. Zmiana wynika wprost z terenu, a z pliku korzysta też test frontendu `main.cityPanel.test.mjs`; frontendu nie zmieniałem.

### 3. Nowy test
`p6_d4_terrain8_state::clearing_a_forest_keeps_the_terrain_also_across_a_save`: Łąka, Równina i Wzgórza z lasem. Wycinka startuje komendą, zapis i odczyt są w trakcie, potem tura w obu sesjach. Sprawdza całą mapę kafli i ponowny zapis.

Mutacja (koniec wycinki ustawia Równinę): nowy test czerwony, `(Plains, false)` zamiast `(Grassland, false)`; `k3_wycinka_koszt...` też czerwony. Cofnięta przez kopię pliku, po cofnięciu zielono.

### 4. Reguła KOD-EN
10 trafień przed, **0 po** (polecenie z dispatchu, na zatwierdzonym kodzie). Zostało 14 ostrzeżeń, które nie blokują. Nazwy terenów w `ai_turn_core.rs` mają `i18n-allow` (klucze `terrain-yields.json`); komentarze i dwie nazwy testów w `r3d_podswietlenie_budowy.rs` są po angielsku.

### Scalenia kierownika
- `playable.rs`, cofnięcie nieudanej tury: migawka całej mapy obejmuje kafle z lasem i ulepszenia, więc zastępuje obie wcześniejsze. Bez uwag.
- `state-event.json`: różni się od wip tylko heksem (127 zamiast 128) w krokach marszu. Bez uwag.
- `render_frame.rs`: uwaga 1 niżej.

TESTY (Rust 1.100.1):
- Silnik, `cargo test --locked --all-targets --no-fail-fast`: 5736 zielonych, 0 porażek, 8 pominiętych. W tym `bridge_contract` 66/66 i `p6_d4_terrain8_state` 14/14. Pełny bieg był w jednym poleceniu, nie w częściach.
- `p6_szturm_odznaczenie` zmieniłem w trakcie tego biegu, więc powtórzyłem go osobno: 8/8.
- Client, `--all-targets`: 293 zielone, 0 porażek.
- `src-tauri --features gpu3d` (`REQUIRE_GPU=1`, llvmpipe, szeregowo): pierwszy bieg 283 zielone i 1 porażka (`a_march_under_the_city_panel_is_told_at_its_end`, wzorzec z tabeli). Po poprawce pełny bieg: 284 zielone, 0 porażek, 8 pominiętych.
- fmt: silnik, client, src-tauri czyste. clippy `--locked --all-targets -D warnings`: silnik, client, src-tauri (z `gpu3d` i bez) czyste.
- `generate.py --check`: zgodne. `git diff --check c46267959 HEAD`: czyste.
- Frontend: `main.mapState.test.mjs` 22 zielone, 1 pominięty (pomiar na żądanie); `main.cityPanel.test.mjs` 19/19.
- Bez zmian w tej rundzie i bez ponownego pomiaru: rozmiar `render_session` (kryterium 7) i wektory z pinu.

UWAGI:
1. `render_frame.rs:353-355` nadal podaje, że stan nie ma wycinki lasu (`hexClearingStates = {}`). Od wip D6-21 `GetRenderFrame` przekazuje trwające wycinki. Nieścisłość opisu przyszła z wip, dane są poprawne; nie zmieniałem jej, bo wykracza poza zakres rundy.
2. Przy wczytaniu zapisu web usuwa trwającą wycinkę spod miasta (`main.ts:16199-16200`), a port zdejmuje tam las, lecz wpis wycinki kończy dopiero w fazie AI. Każde założenie miasta w porcie kończy wycinkę od razu, więc zwykła gra nie tworzy takiego zapisu. Ustalone z kodu, bez testu.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator rundy 3
DEPLOY/PUSH: NIE WYKONANO
