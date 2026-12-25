STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224
GOAL: Rozkład złóż w porcie jest taki sam jak w webie na wielu seedach i na trzech poziomach zasobów, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

## Wynik

Na 75 zmierzonych mapach port jest równy webowi: liczby złóż, epoki, pokrycie siatki i skrót całej mapy. Rozbieżności: 0. Kod generatora w `src/` nie jest zmieniony.

Jedna mapa z planu, Standardowy / Wyspy / 86028121, ma status NIE_ZMIERZONO: web nie skończył w 10 minut w żadnej z prób. Nie wiadomo z tego pomiaru, czy jest zgodna.

## ZMIANY/COMMIT

SHA: w wyniku zadania (raport jest częścią tego samego commita).

- `rust-port/engine/tests/p6_d4_deposit_stats.rs`: nowy test (5 testów, bez `#[ignore]`).
- `rust-port/engine/tests/p6_d4_deposit_stats_vectors/`: `gen_deposit_stats.mjs` (generator z pinu), `configs.json`, `web-deposit-stats.json` (16 map), `stats.rs` (te same liczniki po stronie portu).
- `rust-port/engine/Cargo.toml`, `tests/suites/README.md`: wyłącznie wynik `tests/suites/generate.py`.
- `pomiar/` w katalogu tematu: konfiguracje, `web-sweep.json`, logi obu stron, `port_sweep.rs`, tabela ze skryptem, mutacje, skrypt faz dla Ziemi.

Istniejących testów i asercji nie zmieniałem.

## Pomiar (kryteria 1-3)

Pomiar PRZED jest zarazem pomiarem PO, bo nic w generatorze nie było do naprawy.

Ustawienia: `genOpts` pochodzą z nagrania prawdziwego kreatora (jsdom) w `p6_d4_golden_maps_vectors`, podmieniony jest tylko poziom zasobów. Miejsca w pinie: `newGameFlow.ts:2108-2185` (buildParams), `:467-477` (udział lądu według typu świata: 30/60/50/20%), `:773-792` (liczba typów cywilizacji), `main.ts:44955-44964` (wywołanie generatora).

| Rozmiar | Zasoby | Seedy na typ świata | Zmierzone mapy | Równe |
|---|---|---|---|---|
| Malenki 76x52 | Normalnie | 5 | 20 | 20 |
| Malenki | Mało, Dużo | po 2 | 16 | 16 |
| Mały 108x74 | Normalnie | 5 | 20 | 20 |
| Mały | Mało, Dużo | po 2 | 16 | 16 |
| Standardowy 168x120 | Normalnie | 1 | 3 z 4 | 3 |

Porównanie na mapę: złoża w polu `zloze` według terenu, osobno w nakładce według terenu, `zlozeMinEra`, komórki siatki z każdym złożem pakietu, złoża na wodzie, złoża poza regułą terenu, skrót 9 części mapy i skrót całości.

Pierwszy przebieg miał błędne wejście: 3 typy cywilizacji zamiast 5 na mapie Malenki (domyślna z tabeli dla kamienia zamiast wartości, którą daje kreator). Wykryłem to przez porównanie z nagraniem kreatora, poprawiłem generator i powtórzyłem cały pomiar. Wszystkie liczby w raporcie są z drugiego przebiegu. Na mapie sprawdzonej w obu przebiegach (Malenki / Ziemia / 20011) różnią się tylko wioski, złoża są te same.

## Tabela rozkładu (kryterium 5)

Średnia liczba na 1000 heksów lądu. Web i port mają identyczne wartości w każdej komórce. „Pole” to `hex.zloze`, „nakł.” to nakładka heksu. Wiersze Mało / Normalnie / Dużo to te same 4 mapy (2 seedy × Malenki i Mały). Wiersz „wszystkie” zawiera wszystkie mapy przy zasobach Normalnie.

| Świat | Zasoby (map) | miedź | żelazo | cyna | złoto | sól | glina pole | glina nakł. | konie nakł. |
|---|---|---|---|---|---|---|---|---|---|
| Kontynenty | Mało (4) | 40,9 | 18,9 | 20,8 | 3,0 | 23,5 | 90,0 | 62,7 | 2,5 |
| Kontynenty | Normalnie (4) | 65,1 | 20,5 | 22,0 | 7,8 | 37,4 | 143,8 | 97,6 | 4,0 |
| Kontynenty | Dużo (4) | 84,1 | 24,6 | 20,5 | 5,7 | 42,8 | 191,0 | 139,5 | 7,3 |
| Kontynenty | wszystkie (11) | 63,1 | 20,5 | 21,5 | 5,9 | 35,8 | 144,5 | 97,1 | 4,8 |
| Pangea | Mało (4) | 30,1 | 7,9 | 9,0 | 3,5 | 7,2 | 55,5 | 32,2 | 3,2 |
| Pangea | Normalnie (4) | 46,2 | 9,3 | 10,8 | 4,6 | 10,9 | 85,5 | 57,5 | 4,8 |
| Pangea | Dużo (4) | 61,1 | 12,3 | 11,8 | 4,1 | 16,8 | 118,1 | 76,9 | 8,1 |
| Pangea | wszystkie (11) | 43,6 | 9,3 | 11,1 | 4,2 | 9,3 | 81,1 | 55,7 | 5,0 |
| Wyspy | Mało (4) | 39,5 | 22,6 | 23,2 | 5,2 | 40,4 | 83,0 | 62,6 | 3,1 |
| Wyspy | Normalnie (4) | 60,7 | 25,6 | 23,5 | 5,5 | 61,2 | 131,6 | 98,2 | 5,6 |
| Wyspy | Dużo (4) | 83,1 | 25,7 | 23,7 | 5,0 | 74,2 | 176,8 | 138,0 | 6,3 |
| Wyspy | wszystkie (10) | 61,4 | 25,5 | 24,6 | 5,2 | 57,0 | 132,0 | 102,8 | 5,7 |
| Ziemia | Mało (4) | 45,6 | 18,5 | 18,2 | 2,5 | 33,1 | 79,1 | 67,8 | 7,0 |
| Ziemia | Normalnie (4) | 61,5 | 20,3 | 20,9 | 8,2 | 49,5 | 131,7 | 109,4 | 6,3 |
| Ziemia | Dużo (4) | 87,9 | 23,2 | 19,9 | 4,9 | 63,0 | 184,1 | 138,5 | 5,9 |
| Ziemia | wszystkie (11) | 62,7 | 18,4 | 19,4 | 5,6 | 44,0 | 127,2 | 110,9 | 5,3 |

Konie w polu `zloze`: 0 na wszystkich mapach (web przesuwa je z lasu na równinę na końcu generacji). Węgiel: 0 (rzadkość 0 w danych). Tabela opisuje web i nie jest propozycją zmian.

Sprawdzenie sensu:

- Złoża na wodzie: 0 na 75 mapach.
- Miedź tylko na wzgórzach, żelazo tylko w górach, cyna i złoto na wzgórzach i w górach, konie tylko na równinach.
- Kontynenty, Pangea i Wyspy: 0 złóż poza regułą terenu.
- **Ziemia: web sam łamie swoją regułę.** Na 19 mapach 1669 z 4675 złóż gliny leży na heksach bez rzeki, a 86 z 834 złóż soli na lądzie, który nie graniczy już z wodą. Port robi dokładnie to samo.
- Przyczyna dla gliny, zmierzona na jednej mapie webu (Malenki / Ziemia / 20011): po rozstawieniu złóż `ensureRiverOutlets` usuwa rzeki (`generator.ts:715` i `:722`; glina bez rzeki rośnie 0 → 8 → 56), a glina zostaje. Dla soli fazy nie ustalałem.
- Pełny pakiet żelazo, miedź, glina i cyna ma 2605 z 2606 komórek siatki. Brakuje cyny w jednej komórce mapy Mały / Wyspy / 444421 / Dużo, tak samo w webie i w porcie.

## TESTY

- `p6_d4_deposit_stats`: 5 passed, 41-55 s w profilu CI (dev, opt-level 1) na obciążonej maszynie z 4 rdzeniami. Zawiera 16 map: po 4 na typ świata, 3 seedy na typ, wszystkie poziomy zasobów.
- `suite_guard`: 7 passed.
- `p6_m02_deposit_river`: 7 passed.
- `p6_d4_golden_maps` (trzy rozmiary): 16 passed, 571 s.
- `p6_d4_genopts_session`: 11 passed.
- `cargo fmt --check`: czysto. `cargo clippy --locked --all-targets -- -D warnings`: czysto. `generate.py --check`: OK.
- `golden_maps`, `genopts_session`, `m02` i clippy biegły przed podmianą wektorów na drugi przebieg. Podmiana dotyczy tylko plików nowego testu (JSON i generator `.mjs`), kod Rust jest ten sam.

Mutacje (kryterium 6; `pomiar/mutacje.diff`, `pomiar/mutacje.txt`). Zbudowałem jedną binarkę z mutacjami wybieranymi zmienną `MUT`; bez wybranej mutacji jest zielona. Źródła cofnięte przez kopię pliku, `git diff -- src` pusty.

| Mutacja | Czerwone testy (z 4 typów świata) |
|---|---|
| rzadkość złota 0,030 → 0,031 | 1 (Wyspy) |
| konie dozwolone także na łące | 4 |
| próg komórki siatki pokrycia +4 heksy | 3 (bez Pangei) |
| epoka żelaza 3 → 2 | 4 |
| co 200. rzut odrzucony przy zasobach Dużo | 4 |

Przykład komunikatu: `malenki-ziemia-20011-high: field sol@rownina: port 14, web 13`.

## BLOKADY

Brak blokad. Do wiadomości Evaluatora:

1. Standardowy / Wyspy pozostaje NIE_ZMIERZONO. W drugim przebiegu seed 86028121 przekroczył limit dwa razy, także przy jednym procesie. W pierwszym przebiegu przekroczyły go też seedy 20047, 555557 i 987654319. Skrót całej mapy dla Standardowy / Wyspy na ustawieniach domyślnych jest strzeżony w `p6_d4_golden_maps_168x120` (seedy 17 i 765432), ale bez statystyki złóż.
2. Liczby 20011, 333667 i kilka innych występują w starszych wektorach testów pojedynczych funkcji. Żaden seed nie powtarza się w testach całych map `p6_d4_*`.
3. Glina bez rzeki na Ziemi to zachowanie webu. Zmiana wymagałaby decyzji właściciela, port jej nie wprowadza.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
