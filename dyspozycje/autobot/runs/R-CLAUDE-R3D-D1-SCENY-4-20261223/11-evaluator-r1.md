STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: Bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## WNIOSEK

Kryteria końca są spełnione, a pomiary Operatora potwierdziły się w moim własnym worktree. Jest jedna wada do naprawy przed Final Control: scena `borders_multi` nie wykrywa złego koloru relacji (wewnętrznego pasa granicy), choć README podaje, że go sprawdza.

## USTALENIA DO NAPRAWY

1. `rust-port/renderer/tests/gpu_web_compare.rs`, funkcja `contact_rois`, linia `let (s, e) = (at(0.375), at(0.625));` i komentarz nad nią („both bands”): ROI nie obejmuje pasa relacji.
   - Geometria: w webie pas tożsamości sięga 0–0,45 od krawędzi, a pas relacji 0,45–0,675 (`rangeOverlay.ts:506`). Przy odstępie środków heksów 1,732 ROI sięga tylko około 0,22 od krawędzi, czyli do połowy pasa tożsamości.
   - Dowód: państwo 2 dostało w klatce Rust relację `wojna` zamiast `sojusz` (cała wewnętrzna obwódka czerwona zamiast błękitnej). Scena przeszła w medium i high (rc 0, 45 z 45 ROI zielonych). W high z 5526 zmienionych pikseli tylko 154 leżą w ROI.
   - Poprawka: rozszerzyć ROI na oba pasy po obu stronach krawędzi. Sprawdziłem `at(0.11)` i `at(0.89)`: scena poprawna przechodzi w medium i high (42 ROI, najgorszy SSIM 0.9733 i 0.9695), a zły kolor relacji daje rc 1 (16 z 42 ROI czerwonych w obu jakościach).
   - Dodać negatyw złego koloru relacji, poprawić komentarz oraz w README liczbę ROI, liczbę krawędzi państwa 2 i pomiary tej sceny. Powtórzyć oba dotychczasowe negatywy sceny po zmianie ROI.

## ZMIANY/COMMIT

Oceniany commit `ea9ef62916a5a95ad82419727cb4fd33e72d225e`, baza 033ca49c. Diff przeczytany w całości: 11 plików, wszystkie w allowliście. `rust-port/renderer/src/**`, `compare.mjs` i `reference.mjs` bez zmian, więc progi są te same. Nowe sceny dopisano na końcu list. Kodu nie zmieniałem.

## KRYTERIA KOŃCA

| nr | ocena | dowód |
|---|---|---|
| 1 | spełnione | Cztery nowe sceny z ROI, przypadki widoczne w kadrze (obejrzałem klatki web i Rust trzech z nich, bez `unit_march`). Strona web zgodna z `main.ts` pinu w zakresie mgły obiektów, granic i ruchu. `scene.json` zawiera rozkaz, miasta i relacje, nie wyniki |
| 1c | spełnione | Ścieżka, koszt, pozostały ruch i liczba klatek web = port: `unit_moved` 4 heksy, koszt 4, 34 klatki; `unit_march` 3 heksy, koszt 3, 26 klatek |
| 2 | spełnione, z luką z ustalenia 1 | Wszystkie negatywy rc 1 w obu jakościach (tabela niżej) |
| 3 | spełnione | medium 31 z 31 scen, high 29 z 29 scen z listy yml, rc 0 |
| 4 | spełnione | `fog_edge` w high 0.55 / 0.39 / 0.9886, na liście. `clouds_low` i `clouds_medium` w high: rc 3 (brak MSAA po stronie web); w trybie diagnostycznym 0.12 / 0.13 / 0.9978 i 0.14 / 0.11 / 0.9980, wszystkie 34 i 87 ROI w progach. Liczby 29 i 31 poprawne |
| 5 | spełnione | Nowe sceny nie wykazały wady portu; zmiana w `src/` nie była potrzebna |
| 6 | spełnione | 48 wyników dotychczasowych scen z README bazy (24 medium, 24 high) odtworzonych bez różnicy. Identyczności bajtowej PRZED/PO nie powtarzałem |

## NEGATYWY OPERATORA (margines = 0.90 − SSIM najgorszego ROI)

Liczby czerwonych ROI zgodne z raportem Operatora we wszystkich przypadkach:

| scena | błąd | medium | high |
|---|---|---|---|
| fog_objects | bez przygaszenia | 5 z 6, 0.4565 | 5 z 6, 0.4367 |
| borders_multi | brak granicy państwa 2 | 18 z 45 | 18 z 45 |
| borders_multi | zły kolor cywilizacji | 18 z 45 | 18 z 45 |
| unit_moved | jednostka na starcie | 5 z 25, 0.4194 | 5 z 25, 0.3247 |
| unit_moved | obrót o 90 stopni | 3 z 25, 0.3250 | 2 z 25, 0.2930 |
| unit_march | jednostka na starcie | 5 z 5, 0.4868 | 5 z 5, 0.4188 |
| unit_march | obrót o 90 stopni | 4 z 5, 0.3665 | 4 z 5, 0.3207 |

## MOJE MUTACJE

| błąd w klatce Rust | wynik |
|---|---|
| obiekty na heksach odkrytych ukryte zamiast przygaszonych | czerwone, 5 z 6 ROI (medium i high) |
| stara trasa zostaje po ruchu, `unit_moved` i `unit_march` | czerwone (medium i high) |
| pierścień zaznaczenia na heksie startowym | czerwone (medium i high) |
| brak jednego krążka zasięgu, 8 wybranych z 23 | czerwone za każdym razem (medium) |
| brak trasy w `unit_march` | test kończy się błędem „route drawn” |
| zły kolor relacji państwa 2 | **zielone w medium i high**, ustalenie 1 |

## TESTY

- fmt rc 0; clippy `-D warnings` bez cech i z gpu rc 0.
- `cargo test --locked --all-targets`: 817 passed, 0 failed, 1 ignored. Z gpu, `--test-threads=1`: 933 passed, 0 failed, 2 ignored, 0 pominięć z braku adaptera.
- `engine_inputs`: fmt i clippy rc 0. `cargo-locked-check.mjs`: 0 naruszeń.
- `check-reference.sh` rc 0 (pierwsze uruchomienie rc 1 z mojej winy: wskazałem katalog bez `map.json`). actionlint i `git diff --check` czyste.
- Nie uruchomiono: job na GitHub dla tego commita (brak push), kompilacja na Rust 1.87.

## UWAGI BEZ WYMOGU POPRAWKI W TYM TEMACIE

- Potwierdzam uwagę Operatora: zmiana API silnika może zepsuć `engine_inputs` bez czerwonego CI w tym samym PR, bo workflow reaguje tylko na `rust-port/renderer/**`. Dodatkowo żaden krok CI nie uruchamia fmt ani clippy dla tego crate'u. Oba wymagają zmian yml poza allowlistą; decyzja orkiestratora.
- Limit czasu joba web-compare nie jest zagrożony: ostatni zakończony przebieg na GitHub (bez nowych scen) trwał około 7 minut przy limicie 45.

## BLOKADY

Brak.

## NASTĘPNY KROK

Obrona: ustalenie 1, potem ponowna ocena i Final Control. Worktree oceny, `.target` i pliki robocze usunięte.
