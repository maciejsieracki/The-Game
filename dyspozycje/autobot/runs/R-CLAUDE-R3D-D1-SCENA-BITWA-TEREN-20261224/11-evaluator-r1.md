# EVALUATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare.

Wynik: plansza portu zgadza się z webem, a naprawa wygładzania działa. Wszystkie wyniki Operatora, które powtórzyłem, wyszły takie same. Do poprawy przed Final Control są dwie rzeczy: w scenie oblężenia bramy praktycznie nie widać (ustalenie 1) i jeden komentarz ma zły numer wiersza weba (ustalenie 2).

## USTALENIA DO NAPRAWY

1. `rust-port/renderer/tests/gpu_web_compare/battle.rs:75` (skrypt kamery `battle_siege`): brama jest w kadrze zasłonięta.
   - Kamera patrzy wzdłuż muru, bramę zakrywają wieże i blanki. Klatka portu z bramą i bez niej różni się tylko 77 pikselami (zmiana kanału powyżej 8, klatka 1280x800).
   - ROI `gate` (16x72 px) pokazuje głównie wieżę. Negatyw `DROP_LABEL=gate` czerwienieje o włos: SSIM 0.8969 w medium i 0.8989 w high przy progu 0.90. MAE to 1.46 i 1.34.
   - README podaje te liczby w tabeli negatywów, ale nie mówi, że bramy nie widać. Dla pnia taka uwaga jest.
   - Dispatch wymaga w tej scenie muru z bramą, a wynik obrazu mają potwierdzać ROI i negatywy.
   - Zmierzyłem trzy inne skrypty. Same `(-1300.0, None, 60)`, bez `KeyD`, dają 1700 pikseli różnicy, `(-1500.0, None, 60)` 3605, a `(-1700.0, None, 60)` z `KeyD` 12 klatek 3518. Pierwszy traci z ROI tylko `shadow:crown` (jest w battle_field_near), drugi także `water`, a trzeci ponadto `tile-forest`, `crown` i `trunk`.
   - Oczekiwana poprawka: kamera z widocznym frontem bramy i negatyw `gate` z wyraźnym zapasem w obu jakościach. Potem ponowny pomiar sceny i jej negatywów oraz nowe liczby w README i w opisie yml. Progów i pełnego web_compare moje trzy próby nie obejmowały (tylko klatka portu i lista ROI).
2. `rust-port/renderer/src/battle/siege_wall.rs:67`: komentarz wskazuje `battleScene.ts:2766`. W pinie `brickWallRed` ustawia wiersz 2742, a do muru trafia w 4090; 2766 to ikona cywilizacji. Oczekiwana poprawka: `battleScene.ts:2742`.

## KRYTERIA

| kryterium | wynik | dowód |
|---|---|---|
| zakres | zgodny | 18 plików względem 6303c652a, razem z dispatchem; wszystkie z allowlisty. `gpu/context.rs` uzasadniony (liczba próbek leży w kontekście). Progi bez zmian |
| 1. sceny | spełnione, brama słabo (ustalenie 1) | 4 sceny rc 0 w medium i high; liczby jak w README. Strona porównuje wszystkie 10 608 kafli i przy różnicy przerywa |
| 2. kamera | spełnione | 8 punktów, start i koniec skryptu, największa różnica 0 px we wszystkich scenach |
| 3. negatywy | spełnione | niżej |
| 4. droga okna | spełnione | `src-tauri/src/gpu3d/battle.rs:412` woła `render_battle_field_texture`, a `render_battle_field` to jej odczyt. Mur z cegły i rozdzielczość bufora wymagają zmian poza allowlistą, miejsca są podane |
| 5. kolejność | spełnione | 0 złych par, 0 obiektów tylko w webie; porównanie obiektów bez różnic |
| 6. 57 scen | spełnione | baza i commit, web i port: 114 klatek w medium i 146 w high, 0 różnic bajtowych |

Harness używa prawdziwej klasy `BattleScene` z pinu przez jej konstruktor; kopii kodu klasy nie ma. Klatki rust.png czterech scen mają ten sam skrót w medium i high.

Klatki obejrzałem w high dla battle_field, battle_desert i battle_siege: różnic między webem a portem nie widzę.

## NEGATYWY (uruchomione samodzielnie)

- Czerwone w medium i high: `crown`, `trunk`, `gate`, `tower`, `house`, `zone-tiles`, `zone-line`, `water`; zła paleta (battle_desert), brak cienia (battle_siege), brak mgły (battle_field).
- `tile-river` i `tile-ford`: czerwone w medium, w high przechodzą (zakrywa je woda), tak jak podał Operator.
- Oba podłoża w high z włączonym porównaniem danych dają rc 1 (`objects`). Tego Operator nie uruchomił; luka jest zamknięta.
- Wyłączony fill przechodzi w obrazie w obu jakościach, a porównanie ustawień daje rc 1. Brak mgły w battle_field_near także daje rc 1 z ustawień.
- Pozostałych negatywów z README nie powtarzałem.

## TESTY

- renderer: cargo test 854/0, z gpu 997/0 (`--test-threads=1`); clippy 1.100.1 bez cech i z gpu rc 0; fmt czysto (także engine_inputs); cargo +1.88 check z gpu rc 0.
- src-tauri gpu3d: test --lib 272/0 (8 pominiętych), clippy --all-targets rc 0.
- client: cargo test 293/0.
- git diff --check czysto.
- Nie uruchamiałem: actionlint (nie ma go w ścieżce), szybkich bramek bramki-przed-push (tylko `--plan`), check-reference.sh.

## UWAGI (bez żądania poprawki)

- Mur z cegły nie działa jeszcze w grze: `brick_red` ustawiają tylko testy. Raport Operatora mówi to wprost. Potrzebny osobny temat na DTO, silnik i adapter widoku.
- Rozdzielczość klatki bitwy zależy w oknie od jakości i zoomu mapy (`runtime.rs`, `frame_pixel_ratio`), a w webie tylko od ekranu. Potwierdzam z kodu; temat dla D2.
- Kosztu MSAA bitwy w low i medium nikt nie zmierzył.

ZMIANY/COMMIT: oceniany d8083bfd0f56f100852e816badeb75d4efaf0910; Evaluator nie zmieniał kodu tematu
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
