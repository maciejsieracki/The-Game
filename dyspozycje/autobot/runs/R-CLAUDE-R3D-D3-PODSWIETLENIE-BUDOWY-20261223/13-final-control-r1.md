# FINAL CONTROL r1: R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223
GOAL: podświetlenie heksów pod budowę ulepszenia w GetRenderFrame wskazuje te heksy, które wskazałby web dla tej samej mapy ze złożami i rzekami.
ZMIANY/COMMIT: stan 11a73b3022324de8adc4c72a9fd25472d7058073, merge-base z bazą = 06609e9ace5ad3b9063a643f6206a8ee61e6934f. Final Control nie zmieniał kodu i nie commitował.

## Zakres

`git diff --stat 06609e9ac 11a73b302`: `rust-port/engine/src/domain/render_frame.rs`, `rust-port/engine/tests/r3d_podswietlenie_budowy.rs`, dwa pliki w `r3d_podswietlenie_budowy_vectors/` i katalog runu. Wszystko w allowliście, `gra/` bez zmian. Stopki commitów mają `Co-Authored-By: Claude`, bez nazwy modelu.

Poza `improvement_build_state` i `RENDER_FRAME_STATE_DEFAULTS` zmieniły się dwie rzeczy w tym samym pliku:
- `snapshot_map_of` używa wspólnego indeksu cech heksa (wymóg kryterium 2, bez zmiany zachowania);
- powód jednej pozycji `RENDER_FRAME_GAPS` mówił nieprawdę, że mapa stanu nie ma złóż ani rzek (kryterium 6).

## Orzeczenia per zarzut

1. **NAPRAW: wykonane, zamknięte.** Zarzut był zasadny, a commit fa6127f21 go usuwa. Commit zmienia tylko napisy i komentarz w `render_frame.rs` (8 linii dodanych, 3 usunięte). Sprawdzone tezy nowego wpisu:
   - Nakładka tylko Brak / Las: `build_terrain` (render_frame.rs:1428) zwraca wyłącznie `Overlay::Brak` i `Overlay::Las`. Prawda.
   - 4 rodzaje terenu, płytkie morze = woda, góry = wzgórza, las zakrywa wzgórze: `playable_terrain_of` (playable_map_gen.rs:543). Prawda.
   - Glinianka 118 zamiast 72, warzelnia soli 72 zamiast 10: własny przebieg generatora z weba dał `glinianka: pelny=118 rzut=72` i `warzelnia_soli: pelny=72 rzut=10` (Standardowy, seed 42). Prawda.
   - Odesłania: D3-29 to NAKLADKI-ZLOZ-DTO („Po D4-21”), D4-7 to TERENY-8. Zgodne z ZADANIA-DZIALOW.md.

## Kryteria końca

Dopisków rund z dodatkowymi kryteriami w dispatchu nie ma (runda 1).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela reguł zależnych od rzek i złóż | Obecności tabeli w raporcie nie zmierzono, powód niżej. Treść odtworzona niezależnie z `git show 07d2fbd72:gra/src/map/improvement-build.ts` i `improvement_build.rs` | patrz „Niezmierzone” |
| 2. Złoża i rzeki z map.features, bez drugiej kopii reguł i konwersji | `git diff` render_frame.rs: `hex.zloze` z `feature.deposit`, `river_present` z `feature.river`, `river_paths` z `map.features.river_paths`; wspólny `hex_features_by_position`; moduł reguł bez zmian | spełnione |
| 3. Parytet z wektorami weba dla każdego typu | Generator uruchomiony ponownie na pinie: wynik identyczny bajt w bajt z `web.json` (`cmp`, 301346 B). 22 typy, 2 mapy, 9 przypadków; `cargo test --test r3d_podswietlenie_budowy`: 10/10, 1 pomiar pominięty. Przestawienie złóż: kopalnia miedzi 9 odpada i 6 dochodzi, żelaza 9 i 10, glinianka 72 i 10. Bez rzek irygacja 86 -> 0 | spełnione, z jawnym wyjątkiem stadniny (uwaga 1) |
| 4. Test przez most | `podswietlenie_przez_most`: zapis -> `LoadGame` -> `GetRenderFrame` z trybem budowy, wszystkie przypadki i typy; ok | spełnione |
| 5. Mutacje czerwienią test | Własne mutacje: bez przepisania `zloze`: 2 testy FAILED; puste `river_paths`: 2 FAILED; bez `river_present`: 2 FAILED. Kod z bazy: 2 FAILED | spełnione |
| 6. Rejestr i komentarze opisują stan po zmianie | Odczyt render_frame.rs i orzeczenie 1; cuda w budowie, wycinka i granty tras nadal nazwane | spełnione |
| 7. Koszt przy 168x120 | `pomiar_czasu_ramki_168x120`, mediana (min) z 41 ramek, przed -> po: irygacja 221,64 (213,49) -> 246,18 (216,62) ms; kopalnia miedzi 217,51 (212,87) -> 275,60 (219,57) ms; bez trybu 25,45 -> 25,70 ms | spełnione (zmierzone) |
| 8. Bez zmian plonów, ruchu, komend i gameplayu; braki opisane | Diff dotyka tylko budowy ramki; braki stanu odesłane do D4-7, D4-21 i D3-29 w rejestrze | spełnione |

### Niezmierzone

- Kryterium 1, obecność tabeli w raporcie: zlecenie zakazuje czytania katalogu raportów. Reguły, które web uzależnia od danych złóż lub rzek, sprawdzone w kodzie:

| Reguła weba (improvement-build.ts) | Port (improvement_build.rs) | Dane ze stanu |
|---|---|---|
| glinianka, `hexHasClayDeposit` :767, :1196 | :642 | `zloze` tak; nakładka ZlozeGliny nie |
| kopalnia żelaza :1201 | :1339 | tak |
| warzelnia soli :1233 | :1367 | `zloze` tak; płytkie morze nie |
| kopalnia miedzi :1238 | :1372 | `zloze` tak; nakładka ZlozeRudy nie |
| kopalnia złota :1243 | :1379 | tak |
| kopalnia cyny :1248 | :1384 | tak |
| stadnina, złoże konia :1148 | :651, :1258 | `zloze === 'konie'` tak; nakładka ZlozeKonia nie |
| owce, nakładka ZlozeOwiec :525 | reguła jest | nakładka nie |
| irygacja, `isHexNearRiver` :950, :1109 | :1134-1147 | tak (heks, ścieżka, sąsiedzi) |

Web czyta tu surowe `hex.zloze` (`hexZloze` :985), bez epoki złoża. Krawędzi rzeki te reguły nie używają. Port robi to samo.

## Uwagi (nie wymagają poprawki przed integracją)

1. **Stadnina od epoki Żelaza przy magazynie koni co najmniej 50.** Web wymaga własnej zbudowanej stadniny na sąsiednim heksie (`hasBuiltOwnStudNeighbor`, :922, :1149), port tego nie sprawdza i podświetla więcej heksów. To brak reguły sprzed tego tematu, a nie brak danych złóż lub rzek. Kwalifikator jest wspólny z auto-ulepszeniami (`auto_improvements/single_pass.rs:133`), więc poprawka zmieniłaby rozgrywkę, czego zakazuje kryterium 8. Test nazywa wyjątek i sprawdza, że wynik portu jest właściwym nadzbiorem wyniku weba, więc po naprawie reguły test poczerwienieje. Dotyczy 2 z 396 porównań. Warunek jest już zapisany w ZADANIA-DZIALOW.md w pozycji 41 ULEPSZENIA-FORT-STADNINA (linia 256); po jej wykonaniu trzeba usunąć wyjątek `known_rule_gap` z testu.
2. **Koszt.** Mediana po zmianie jest wyższa o 11% i 27%, ale minimum tylko o 1,5% i 3%. W trakcie pomiaru na maszynie pracowały inne procesy cargo, więc przyrostu mediany nie da się przypisać samej zmianie. Koszt trybu budowy (ponad 200 ms na ramkę) istniał już przed tematem.
3. **Parytet dotyczy mapy z terenem sesji.** Wektory rzutują teren weba na 4 rodzaje portu. Na pełnym terenie web wskazuje inne heksy; opisuje to teraz rejestr.

TESTY (stan 11a73b302): `--lib` 241/241; r3d_podswietlenie_budowy 10/10; p4_364_render_frame 48/48; p4_364_dto_bridge 5/5; bridge_contract 34/34; improvements 13/13; p6_23_improvements 10/10; p6_8a_pending_improvements 7/7; p6_power_improvements 6/6; p6_stan_ulepszenia 10/10; p6_stan_ulepszenia_border 2/2; p6_stan_ulepszenia_territory 2/2. `cargo clippy --all-targets`: kod 0, bez ostrzeżeń. `rustfmt --check` obu plików: czysto. `git diff --check`: czysto. `git merge-tree` ze świeżym wip (da7bfe6f0) i z origin/rust-port-wip/claude-d3-zloza-era-dto-fc (44ef1afbc): bez konfliktów; wyników scaleń nie kompilowano. Stan PRZED (render_frame.rs z bazy) zmierzono tylko nowym testem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; regułę stadniny (uwaga 1) prowadzi istniejąca pozycja 41 ULEPSZENIA-FORT-STADNINA.
DEPLOY/PUSH: NIE WYKONANO
