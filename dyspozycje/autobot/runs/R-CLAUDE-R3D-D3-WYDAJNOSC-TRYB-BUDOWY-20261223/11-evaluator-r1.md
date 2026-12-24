STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223
GOAL: GetRenderFrame w trybie budowy przy 168x120 trwa blisko czasu ramki bez trybu budowy (cel ok. 25 ms w tym samym profilu kompilacji), a wynik jest identyczny.

# Evaluator, runda 1/5

Oceniany commit: `2c8727b03ff09a28e8c0abf1ac7fa21976b08890`, baza `57d65a1f7`. Pomiary i bramki zrobiłem we własnych świeżych worktree obu wersji.

## Wynik

Nie znalazłem wady wymagającej Obrony. Narzut trybu budowy spadł u mnie na starcie gry ze 169-184 ms do 2-6 ms, a w późnej grze ze 188-196 ms do 7-12 ms; wszystkie porównane ramki są identyczne co do bajtu. Są trzy uwagi bez wymaganej poprawki (niżej).

## Kryteria

| Nr | Ocena | Dowód |
|---|---|---|
| 1 | spełnione | Profil jest w raporcie Operatora, a każda zmiana ma wskazany krok. Tabeli kroków nie odtwarzałem. Główną przyczynę potwierdza mutacja M1: po oddaniu całej mapy do `collect_road_keys` zestaw testów trwa 75,8 s zamiast 30,2 s. |
| 2 | spełnione | Własny pomiar niżej, zgodny z raportem. W profilu testowym zostaje ok. 3 ms ponad ramkę bez trybu; Operator podał to z wyjaśnieniem. |
| 3 | spełnione | 437 ramek bez różnic, ta sama suma sha256 co u Operatora (`0312282511e4…`). Do tego moja odmiana późnej gry, też bez różnic. |
| 4 | spełnione | W diffie nie ma pamięci między ramkami ani kopii reguł. `road_entries` używa istniejącej `hex_has_road`, a jej lista dróg i lista w `roads.rs` mają te same dwa klucze. |
| 5 | spełnione | Testy auto-ulepszeń zielone, `single_pass.rs` bez zmian. |
| 6 | spełnione | Licznik przydziałów pamięci; obie sprawdzone mutacje przywracające przydziały na kafel go czerwienią. |
| 7 | spełnione | `web.json` bez zmian. W pliku testu istniejące asercje zostały; zmieniony jest tylko pomiar `#[ignore]`, rozszerzony. |

## Czasy (41 ramek na przypadek, mediana w ms, dwa przebiegi)

Ten sam plik testu w obu wersjach (w bazie bez jednej asercji na `hex_at`), uruchamiane na przemian, bez własnych procesów cargo. Na maszynie pracowały inne tematy (obciążenie 3-8 przy 4 rdzeniach).

| Przypadek | release PRZED | release PO | testowy PRZED | testowy PO |
|---|---|---|---|---|
| start, bez trybu | 20,27; 20,03 | 20,46; 20,11 | 26,16; 25,61 | 24,77; 25,13 |
| start, irygacja | 190,76; 189,23 | 22,83; 25,71 | 196,62; 206,93 | 28,03; 28,39 |
| start, kopalnia miedzi | 190,52; 188,87 | 22,48; 25,82 | 197,20; 206,23 | 27,88; 28,69 |
| start, droga | 190,20; 188,64 | 23,51; 26,37 | 197,95; 209,23 | 28,17; 28,30 |
| późna gra, bez trybu | 52,99; 52,67 | 59,46; 55,09 | 59,87; 64,39 | 58,99; 59,19 |
| późna gra, irygacja | 240,90; 242,16 | 66,45; 67,04 | 252,16; 258,94 | 67,71; 67,83 |
| późna gra, kopalnia miedzi | 243,57; 243,74 | 67,62; 67,00 | 250,87; 260,63 | 68,23; 68,08 |
| późna gra, droga | 242,07; 242,26 | 66,87; 67,38 | 252,35; 258,15 | 68,74; 68,74 |

## Identyczność

- Zrzut Operatora powtórzony na obu wersjach: 437 plików, `diff -rq` bez różnic. Późna gra daje niepuste podświetlenia dla 20 z 22 kluczy (puste: lama, tarasy).
- Moja odmiana późnej gry: inne warstwy (fort, posterunek, glinianka, bydło, stadnina, warzelnia soli, jawne „brak”) i pole `ulepszenie` niezależne od warstw, także „brak” i sprzeczne z warstwami. Porównałem 69 ramek (22 klucze i bez trybu, po jednym przypadku z obu map oraz odmiana), bez różnic.
- Zamiana „brak” na `None` jest bezpieczna: `improvement_keys_for_hex` i `hex_layers` czytają `None` jako „brak”, a pozostałe odczyty w `improvement_build.rs` porównują tylko z kluczami dróg.

## Mutacje

| Mutacja | Wynik |
|---|---|
| M1: `collect_road_keys` dostaje całą mapę | czerwony (28 394 przydziały przy 20 160 kaflach) |
| M2: klucz tekstowy na każdym kaflu | czerwony (28 383) |
| M3: liniowe szukanie wpisu ulepszenia dla każdego kafla | zielony, niewykryta (uwaga 1) |
| kontrola bez mutacji | 21 zielonych |

## TESTY

- 43 cele silnika (`--lib` i 42 pliki testów): PRZED 628 zielonych, PO 630 zielonych, 0 czerwonych w obu. Jedyna różnica to `r3d_podswietlenie_budowy` 19 → 21.
- Z dispatchu PO: `p4_364_render_frame` 57, `p4_364_dto_bridge` 5, `bridge_contract` 44, `r3d_sejw_stan_3d` 22, `--lib` 243.
- Budowa i auto-ulepszenia: cele z listy Operatora oraz `view_overlays_build`.
- `cargo clippy --all-targets -- -D warnings`: czyste (PO). `cargo fmt --check` i `git diff --check`: czyste.
- `git merge-tree` bez konfliktów z wip `c0ff32c1a` i z `origin/rust-port-wip/claude-d3-zloza-era-dto-fc` `44ef1afbc`. Połączonego drzewa nie kompilowałem.

## ZMIANY/COMMIT

Zakres diffu względem bazy: `render_frame.rs`, `improvement_build.rs`, `r3d_podswietlenie_budowy.rs` i katalog runu. Wszystko na allowliście, `gra/` bez zmian. W `render_frame.rs` zmieniona jest tylko droga trybu budowy. Evaluator nie zmieniał kodu i nie commitował.

## Uwagi (bez wymaganej poprawki)

1. Straż nie wykrywa powrotu liniowego szukania wpisu ulepszenia (M3), bo ta pętla nie przydziela pamięci. Według profilu Operatora to ok. 11 ms w późnej grze. Operator podał to ograniczenie ogólnie. Główny koszt (ok. 164 ms) straż wykrywa.
2. W jednym z dwóch przebiegów release tryb budowy na starcie trwał 25,7-26,4 ms zamiast 22-24 ms z raportu, przy obciążeniu maszyny ok. 8. To nadal cel „ok. 25 ms”.
3. Dwa zgłoszenia Operatora poza allowlistą są zasadne: liniowe szukanie powtórzeń w `roads.rs` (`collect_road_keys`) i liniowe szukanie wpisu w `snapshot_map_of`. Decyzja o osobnym temacie należy do orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
