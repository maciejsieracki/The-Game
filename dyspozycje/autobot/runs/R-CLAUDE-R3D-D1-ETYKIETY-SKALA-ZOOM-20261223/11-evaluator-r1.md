STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Raport Evaluatora, runda 1

## Wynik

- Plakietki miast i jednostek są zgodne z webem na obu granicach zoomu. Wszystkie pomiary Operatora, które powtórzyłem, wyszły tak samo.
- FAIL dotyczy pozostałych etykiet. Cztery rodzaje etykiet weba nie mają w porcie kodu, który je rysuje: licznik stosu ×N, ikony głodu i deficytu złota, ikona pracownika i etykiety plonów. Port nie pokazuje ich przy żadnym zoomie.
- Raport Operatora (tabela, wiersz 6) podaje licznik stosu, pracownika i plony jako „zgodne”, a ikony głodu i złota pomija. Kryterium 1 („dla każdej reguły zgodne albo naprawione”) nie jest więc spełnione, podobnie GOAL w części „widoczność”.

## Ustalenia

1. **Etykiety bez rysowania.** Stwierdzone przeszukaniem `rust-port/renderer/src` i `src-tauri/src`; okna gry nie uruchamiałem.
   - Licznik stosu: web `units.ts:6289-6303`, `:6470-6492`. Port ustawia stan w `src/map_units/mod.rs:468`, ale nikt go nie odczytuje do rysowania.
   - Ikony głodu i deficytu złota: web `units.ts:6340-6467`. Port tylko ustawia stan, `src/map_units/mod.rs:470-472`.
   - Pracownik i plony: `src/cities/overlay/worker_field.rs:127` i `okolica.rs:471` budują opis sprite'a. `SpriteDraw::from_overlay` (`src/gpu/sprites.rs:129`) woła wyłącznie `city_badge_sprites` (`:415`).
   - Test `tests/label_zoom_web.rs`, `other_label_sprites_have_the_web_world_size`, sprawdza stałe i opisy sprite'ów, więc nie wykrywa, że etykiety nie ma na obrazie.
2. **Ikony głodu i deficytu złota bez reguły i bez testu.** Wartości w kodzie są zgodne z webem (skala 0,85 i 0,58; krycie 0,30 i 0,46). Zmiana 0,85 na 0,7 w `src/map_units/consts.rs:57` nie czerwieni `label_zoom_web` ani żadnego testu z pełnego zestawu bez cech.

## Kryteria końca

| # | Kryterium | Ocena |
|---|---|---|
| 1 | Tabela reguł, każda zgodna albo naprawiona | **niespełnione**: ustalenia 1 i 2 |
| 2 | Test liczbowy na granicach i progach, czerwony po mutacji | spełnione dla plakietek, drabiny zoomu i progu części; brak ikon z ustalenia 2 |
| 3 | Sceny min i max: PASS w medium, high zmierzone | spełnione |
| 4 | Negatywy czerwienią bramkę | spełnione, z ograniczeniem opisanym niżej |
| 5 | Dotychczasowe sceny bez regresji | spełnione |

## Własne pomiary

Świeży worktree na `73ef1939`, progi bez zmian.

| Scena | Odległość web / Rust | Medium: najsłabszy SSIM ROI | High: najsłabszy SSIM ROI |
|---|---|---|---|
| `labels_min_city` | 2,6667 / 2,6667 | 0,9954 PASS | 0,9953 PASS |
| `labels_min_unit` | 2,6667 / 2,6667 | 0,9978 PASS | 0,9961 PASS |
| `labels_max` | 320 / 320 | 0,9643 PASS, 7 z 7 | 0,8953 **FAIL**, 1 z 7 (plate:101) |

- Największa różnica położenia etykiety web–Rust: 0,0006 px. Etykiety są w kadrze; obejrzałem klatki obu silników w medium i nie widzę różnic w etykietach.
- `run.sh all` medium: rc=0, 27 scen. High: rc=1, nie przechodzą `animals` (0,8597, znany artefakt) i `labels_max`. Kryterium 3 pozwala zapisać wynik high bez dopisywania do listy CI, a `labels_max` na niej nie ma.
- Negatywy w medium (brak plakietki, skala 0,8, skala 1,25): rc=1 na wszystkich trzech scenach w każdym wariancie.
- Ograniczenie: przy maksimum ROI plakietek jednostek nie wykrywają skali 0,8 (0 z 4), a skalę 1,25 wykrywa 1 z 4. Scena i tak jest czerwona przez plakietki miast. Rozmiar plakietki jednostki pilnują tam test liczbowy i kontrola położenia w `entry.ts`. Operator opisał to rzetelnie.
- Mutacje, które czerwienią `label_zoom_web`: próg 5,5; próg t 0,40; wysokość plakietki miasta; szerokość plakietki jednostki; próg 3 px.
- Wyłączenie `part_lod` zatrzymuje wszystkie trzy sceny (np. dist 11: web 39 ukrytych części, Rust 0).
- Skala znaku oblężenia: `label_zoom_web` jej nie obejmuje, ale zmiana 1,35 na 1,2 czerwieni istniejący test `siege_marker_matches_web`. Luki tu nie ma.

## Zakres

- Przeczytałem cały diff względem `d04c2098` (10 plików): wszystko w allowliście, bez `src/view/**`, `gra/`, `src-tauri` i engine. `render-web.mjs` i `compare.mjs` bez zmian. Nowe sceny są na końcu list.
- W workflow poza listą high zmieniły się nazwa kroku i komentarz do niej. Uznaję to za dopuszczalne.
- `gpu/part_lod.rs` odpowiada `smallPartLod.ts`: ten sam próg i kubełki, plakietki pominięte, liczba ukrytych części równa webowi dla 7 odległości.

## UWAGI (nie wymagają poprawki w tym temacie)

- Okno gry nadal nie ukrywa części modeli przy oddaleniu: `src-tauri/src/gpu3d/scene.rs:714` i `:731` wołają `city_batches` i `unit_batches`. To poza allowlistą. Osobny temat jest potrzebny, inaczej gracz nie zobaczy tej poprawki. Tak samo trzeba będzie podłączyć etykiety z ustalenia 1.

ZMIANY/COMMIT: brak zmian Evaluatora; oceniany `73ef1939b857222995b18327b4e7b75ac50e495d`
TESTY:

| Bramka | Wynik |
|---|---|
| `cargo test --locked --all-targets` | rc=0, 819 zaliczonych, 0 błędów, 1 pominięty |
| to samo z `--features gpu` | rc=0, 931 zaliczonych, 0 błędów, 2 pominięte |
| clippy `-D warnings` bez cech i z `gpu` | rc=0, rc=0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `run.sh all` medium / high | rc=0 / rc=1 (`animals`, `labels_max`) |

Nie powtórzyłem: actionlint (brak programu w PATH; sprawdziłem tylko, że YAML się parsuje), porównania bajtowego 24 starych scen z bazą, pomiaru „przed” i pomiaru weba na llvmpipe.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
