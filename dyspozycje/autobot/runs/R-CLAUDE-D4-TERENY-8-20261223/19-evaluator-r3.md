STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę; ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany `30a38db6cb13dedbbe3019ff4c4c1c80aae195ab` wobec wip `c46267959`. Evaluator nie zmienił kodu i nie zrobił commita; dodał tylko ten raport.

## Wynik

Brak ustaleń wymagających Obrony. Trzy uwagi o opisach są na końcu.

## Punkty rundy 3

| Punkt | Pomiar własny | Wynik |
|---|---|---|
| 1. Kod produkcyjny | Porównanie z pinem: start wycinki wymaga tylko `nakladka === Las` (`main.ts:16651-16652`), koniec wycinki zmienia tylko nakładkę i zdejmuje ulepszenia zależne od lasu (`:17008-17017`), ulepszenie zdejmuje samą nakładkę (`:16799-16800`), `removesForest` jest stale `false` (`improvement-build.ts:667`). Port robi to samo. `player_production.rs:231` bierze teren i las z kafla | spełnione |
| 1. Inne miejsca z nowego wip | `grep` po `PlayableTerrain`, `TerrainDto`, `Forest`, `.terrain` w src silnika, client, view-model i src-tauri: nie znalazłem kolejnego miejsca zakładającego 4 tereny. `Forest` jako stary teren sesji zostaje tylko w migracji zapisu | spełnione |
| 2. Zmienione asercje | Przeczytane wszystkie z tabeli Operatora; wynikają z 8 terenów i osobnego lasu, żadna nie osłabia porównania. Próba kontrolna bydła różni się teraz od właściwej tylko lasem. Brak nowych `#[ignore]` | spełnione |
| 2. Wzorzec `city-panel-march.json` | `computePath` i `terrainMoveCost` uruchomione z pinu na wycinku mapy sesji (q 118-136, r 55-72, pustynie jako Równina, tak jak w teście): miasto (126,63) kosztuje 1, trasa do (128,60) to (127,62), (128,61), (128,60). Zgodne z nowym wzorcem | spełnione |
| 3. Nowy test wycinki | Zielony dla Łąki, Równiny i Wzgórz, z zapisem i odczytem w trakcie. Mutacja „koniec wycinki ustawia Równinę” go czerwieni | spełnione |
| 4. KOD-EN | Polecenie z dispatchu: 0 trafień, 14 ostrzeżeń, kod wyjścia 0 | spełnione |
| 5. Bramki | Sekcja TESTY | spełnione |

Scalenia kierownika (przeczytane w `git show --cc cce07e823`): `playable.rs` cofa nieudaną turę migawką całej mapy, więc obejmuje teren, las i ulepszenia. `render_frame.rs` łączy oba opisy bez utraty treści. `state-event.json` jest pokryty zielonymi testami src-tauri i frontendu.

## Kryteria końca

| Nr | Wynik | Pomiar |
|---|---|---|
| 1 | PRAWDA | `session_map_keeps_every_generator_terrain_and_forest` zielony |
| 2 | PRAWDA | wektory `web-terrain8.json` wygenerowane ponownie z pinu: bajt w bajt takie same; testy kosztu i startów zielone |
| 3 | PRAWDA | tabela w raporcie 10, uzupełnienie w raporcie 18; nowe odwzorowania terenu nie mają ramienia `_ =>` |
| 4 | PRAWDA | round-trip i prawdziwy stary zapis zielone; lista utraconych informacji jest w raporcie 10 |
| 5 | PRAWDA | trzy mutacje, tabela niżej |
| 6 | PRAWDA | `p6_d4_genopts_session` i mapy złote zielone; `mapgen/` bez zmian |
| 7 | PRAWDA | po scaleniu 339 983 B, limit 500 000 B (Final Control r2: 340 199 B, przed tematem 329 652 B) |
| 8 | PRAWDA | sekcja TESTY; na tym wip nie ma już porażki `bridge_contract` |

Wektory podświetlenia budowy (`web.json`) też wygenerowałem ponownie z pinu: bajt w bajt takie same.

Mutacje, każda osobno, plik przywrócony z kopii, drzewo po wszystkich czyste. Uruchamiałem tylko testy z „terrain8” w nazwie:

| Mutacja | Czerwony test |
|---|---|
| koniec wycinki ustawia Równinę | `clearing_a_forest_keeps_the_terrain_also_across_a_save` |
| Góry rzutowane na Wzgórza | `session_map_keeps_every_generator_terrain_and_forest` |
| migracja „Forest” wyłączona | `save_from_before_the_change_loads_with_forest_as_overlay_on_plains` |

## Zakres

- 99 plików. `gra/`, `mapgen/` i kod frontendu bez zmian; `git diff --check` czysty.
- Poza nazwami z dispatchu zmieniono `testdata/city-panel-march.json` oraz ustawienie `forest = false` w `siege_tests.rs`, `r3d_bitwa_dto_playback.rs` i `p6_szturm_odznaczenie.rs`. Operator to zgłosił, zmiana wynika z terenu; akceptuję.

TESTY (świeży worktree, Rust 1.100.1):

| Bramka | Wynik |
|---|---|
| Silnik, `--lib --bins --test '*'` | 5732 zielone, 0 porażek, 8 ignorowanych |
| Client, `--all-targets` | 293 zielone, 0 porażek |
| src-tauri `--features gpu3d`, `REQUIRE_GPU=1`, szeregowo | 284 zielone, 0 porażek, 8 ignorowanych |
| `cargo fmt --check` | czysty w silniku, client i src-tauri |
| clippy `--locked --all-targets -D warnings` | czysty w silniku, client i src-tauri (z `gpu3d` i bez) |
| `generate.py --check` | zgodne |
| Frontend | `main.mapState` 22 zielone, 1 pominięty; `main.cityPanel` 19 zielonych |

Operator podaje dla silnika 5736 zielonych. On użył `--all-targets`, ja węższego zestawu celów; źródła różnicy 4 testów nie ustalałem.

NIE_ZMIERZONO: testy crate'a renderer; rozmiar `render_session` dla map innych niż kontynenty 168x120. Natywnej aplikacji nie uruchamiano, zgodnie z zakazem.

## Uwagi, bez potrzeby poprawki przed Final Control

1. `rust-port/engine/src/domain/render_frame.rs:353-356`: opis luki nadal mówi `hexClearingStates = {}` i „stan nie ma wycinki lasu”, a od wip D6-21 trwające wycinki trafiają do tej nakładki. Nieścisłość przyszła z wip, dane są poprawne. Poprawić przy najbliższej zmianie tego pliku.
2. `src-tauri/src/gpu3d/scene.rs:3962`: „has no command that razes a city and clears the forest under one” da się przeczytać tak, jakby silnik lasu nie zdejmował. Czytelniej: „has no command that razes a city, and it clears the forest under every city”.
3. `src-tauri/src/gpu3d/map_click.rs:683-685`: dwa zdania otwierające opis `save()` mówią to samo (zgłoszone już w rundzie 2).

Potwierdzam z kodu uwagę 2 Operatora: wczytanie zapisu z wycinką pod miastem zostawia wpis wycinki do fazy AI, a web usuwa go od razu (`main.ts:16199-16200`). Każde założenie miasta kończy wycinkę, więc zwykła gra takiego zapisu nie tworzy.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control rundy 3
DEPLOY/PUSH: NIE WYKONANO
