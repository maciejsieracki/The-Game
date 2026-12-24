STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224
GOAL: Dla skrajnych udziałów lądu i skrajnych gęstości świata mapa portu jest identyczna z mapą webu, a strzeże tego test z wektorami z uruchomionego pinu.

## Wynik

Wszystkie 131 zmierzonych map portu jest identycznych z webem. Rozbieżności: 0, więc kod portu (`src/`) nie został zmieniony. Dodałem test, wektory i tabelę konfiguracji. 10 map kontynentów z lądem 80/85% przekroczyło limit 10 minut w webie: mają wpis NIE_ZMIERZONO i nie wchodzą do liczby 131.

## Kryterium 1: zbiór wartości (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75)

| Ustawienie | Wartości | Miejsce w pinie |
|---|---|---|
| Udział lądu w kreatorze | 80, 70, 60, 50, 40, 30, 20% | `gra/src/map/newGameMapDefaults.ts:460`, suwak `gra/src/ui/newGameFlow.ts:1726-1737` |
| Domyślny udział | pangea 60, kontynenty 30, wyspy 50, ziemia 21 (opcja 20)% | `gra/src/map/gen-helpers.ts:3254`, `newGameMapDefaults.ts:471` |
| Typ świata | Kontynenty, Pangea, Wyspy, Ziemia | `gra/data/ui-params.json:121` |
| Ziemia | brak suwaka lądu, stały szablon | `newGameFlow.ts:1644-1645` |
| Osie gęstości: resources, rivers, desert, forest, relief | low, medium, high (Mało, Normalnie, Dużo) | `ui-params.json:201, 216, 231, 261, 276`; `newGameMapDefaults.ts:193-217` |
| Granice generatora | obcięcie do 0,15-0,85; brak wartości lub wartość nieskończona/NaN = domyślna typu | `newGameMapDefaults.ts:479-484` |

## Kryterium 2: resolveLandFraction

`resolve_land_fraction_equals_web`: 24 wejścia × 4 typy (brak opcji, brak pola, NaN, ±Infinity, wartości poniżej, na i powyżej granic, w tym o ostatni bit od granicy). Porównanie bitowe. Zgodne.

## Kryteria 3 i 4: pomiar

Wejście budują instrukcje `applyMenuParams` i `doStartGame` wycięte z `main.ts` pinu. Port dostaje to samo DTO kreatora; najpierw porównywane są `genOpts`, potem mapa. Porównywane pola: teren, nakładka, rzeki z krawędziami, złoża z epoką, wioski, ścieżki i rodzaje rzek, pozycje startowe, liczba wywołań losowych.

| Rozmiar / typ | Zgodne | Rozbieżne | NIE_ZMIERZONO |
|---|---|---|---|
| Malenki / kontynenty | 24 | 0 | 9 |
| Malenki / pangea | 25 | 0 | 0 |
| Malenki / wyspy | 25 | 0 | 0 |
| Malenki / ziemia | 25 | 0 | 0 |
| Mały / kontynenty | 9 | 0 | 1 |
| Mały / pangea | 9 | 0 | 0 |
| Mały / wyspy | 7 | 0 | 0 |
| Mały / ziemia | 7 | 0 | 0 |
| Razem | 131 | 0 | 10 |

- Pełna lista (konfiguracja, wynik, czasy, skrót mapy webu): `konfiguracje.tsv` w tym katalogu.
- Udziały 15, 20, 80, 85%: każdy typ na obu rozmiarach. Każda oś osobno na low i high oraz wszystkie naraz: Malenki dla każdego typu; na Małym każda z 12 konfiguracji gęstości raz, rozłożona po typach. Dodatkowo 15% i 85% z wszystkimi osiami na low i na high (Malenki, każdy typ).
- Seedy na typ: po 2 dla pangei, wysp i ziemi, 3 dla kontynentów.
- 131 konfiguracji daje 106 różnych map (powody niżej, uwagi 1-3).

NIE_ZMIERZONO, powód zawsze ten sam: web ponad 600 s (maszyna współdzielona, obciążenie ok. 5-8 na 4 rdzeniach).

| Kombinacja | Seedy bez wyniku | Zmierzone zamiast |
|---|---|---|
| Malenki, kontynenty, 80% | 21001, 21003, 21005, 21007 | 21002, 21006 |
| Malenki, kontynenty, 85% | 21001, 21003, 21005, 21006, 21007 | 21002 (także all-low i all-high) |
| Mały, kontynenty, 80% | 21001 | 21002 |

Skutek: Malenki, kontynenty, 85% jest potwierdzone tylko dla jednego seeda. Zmierzone seedy to z konieczności te, które web liczy szybko, więc długie przebiegi kontynentów nie są tu sprawdzone.

## Kryterium 5: rozbieżności

Brak. Największa liczba wywołań losowych w zmierzonych mapach to 890 848, poniżej progu ok. 4,9 mln z pozycji 25. Ten temat nie dotyka więc tamtego błędu i niczego o nim nie dowodzi; mapy ponad limitem czasu mogą próg przekraczać.

## Kryterium 6: test

`rust-port/engine/tests/p6_d4_land_modes.rs`: 7 testów, 28 pełnych map Malenki, bez `#[ignore]`. Test `vectors_cover_every_extreme` pilnuje, że wektory zawierają każdy typ z lądem 15/20/80/85%, każdą oś osobno na obu skrajach oraz wszystkie naraz.
Czas w profilu CI (`cargo test`, bez kompilacji): 65,6 s domyślnie, 68,7 s na jednym wątku, 42,3 s na dwóch rdzeniach (pomiary przy różnym obciążeniu maszyny).

## Kryterium 7: mutacje

Każda cofnięta przez kopię pliku, `cmp` potwierdza zgodność z oryginałem.

| Mutacja | Czerwone testy |
|---|---|
| M1 górna granica 0,85 → 0,80 (`params.rs`) | resolve_land_fraction, pangea, kontynenty |
| M2 dolna granica 0,15 → 0,16 (`params.rs`) | resolve_land_fraction, pangea, kontynenty, wyspy |
| M3 próg pustyni z osi lasu (`params.rs`) | density_numbers; żadna mapa (uwaga 1) |
| M4 promień blobu pangei × 1,2 w części zależnej od lądu (`masks.rs`) | pangea |
| M5 mnożnik złóż z osi pustyni (`params.rs`) | density_numbers, ziemia, pangea |
| M6 próg gór z osi rzek (`params.rs`) | density_numbers, kontynenty, wyspy |

## Uwagi

1. **Suwak „Pustynie” w webie nie zmienił żadnej sprawdzonej mapy.** Dla 5 par (Malenki × 4 typy, Mały pangea) mapy low, medium i high są identyczne. Przyczyna: `applyClimateBandsToHexes` (`gen-helpers.ts:3380`, wywołanie w `generator.ts` po reliefie) maluje płaski ląd od nowa według pasa klimatu i nadpisuje wynik progu pustyni. Port zachowuje się tak samo. Zgodność map na tej osi nic więc nie dowodzi, dlatego progi porównuje osobny test `density_numbers_equal_web`. Czy suwak ma działać, to decyzja właściciela po stronie webu; tutaj nic nie zmieniam.
2. Ziemia ignoruje udział lądu: 15, 20, 80 i 85% dają tę samą mapę (stały szablon, zgodnie z opisem w kreatorze).
3. Wyspy przy 80 i 85% dają tę samą mapę na każdym z 3 sprawdzonych zestawów, a wysoki udział często nie jest osiągany (Malenki: wyspy ok. 58-63% lądu, pangea ok. 70%). Port odtwarza to dokładnie.
4. `serde_json` potrafi zgubić ostatni bit liczby z JSON (0,45999999999999996 wczytane jako 0,46). Liczby w `web-resolve-land.json` są dlatego zapisane jako tekst.

ZMIANY/COMMIT: nowe pliki, wszystkie z allowlisty; SHA w zwrocie Operatora:
- `rust-port/engine/tests/p6_d4_land_modes.rs`
- `rust-port/engine/tests/p6_d4_land_modes_vectors/{gen_land_modes.mjs,compare.rs,web-land-modes.json,web-resolve-land.json}`
- `dyspozycje/autobot/runs/R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224/{10-operator-r1.md,konfiguracje.tsv}`

Istniejące testy i asercje bez zmian. `generate.rs`, `playable*.rs` i `gra/` bez zmian.

TESTY:
- PRZED: brak testu tego tematu; pomiar na niezmienionym kodzie portu: 131/131 map zgodnych.
- PO (kod portu ten sam, więc pomiar map jest wspólny):
  - p6_d4_land_modes 7/7
  - p6_d4_golden_maps 6/6
  - p6_d4_golden_maps_108x74 5/5
  - p6_d4_genopts_session 11/11
  - mapgen_gen_opts 6/6
  - cargo fmt --check: czysto; cargo clippy --locked --all-targets -- -D warnings: czysto
- Pełnego zestawu testów silnika nie uruchamiałem (dispatch go nie wymaga, kod `src/` bez zmian).
- Pomiar 131 map portu wykonał program pomocniczy w profilu release, używający tego samego `compare.rs`; test repo działa w profilu dev.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
