STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Final Control, runda 3

Stan: `9d1fa1fb357587dc279d9f254cb6e364bc87e700`, świeży worktree. Baza: wip `3232ad10904d68fff6d51da48120613318f92cf8`.
Wynik: jedyny zarzut jest naprawiony, wszystkie kryteria końca są spełnione. Uwagi nie wymagają kolejnej rundy.

## Orzeczenie o zarzutach

**1. NAPRAW — zasadny i już naprawiony w `9d1fa1fb`; nic nie zostaje do zrobienia.**
- `.github/workflows/rust-renderer.yml:217` brzmi „today 31 of the 34 scenes"; commit zmienia tylko tę linię.
- `run.sh --list-scenes` daje 34 sceny, lista high 31 pozycji bez powtórzeń. Różnica to dokładnie `clouds_low`, `clouds_medium`, `fog_edge`.
- Nazwa kroku (linia 229) i README:381 podają 31. Liczby są zgodne we wszystkich trzech miejscach.

## Zakres

- Merge-base z bazą to sama baza `3232ad109`.
- 19 zmienionych plików, wszystkie w allowliście. Bez zmian: `src/view/`, `render-web.mjs`, `compare.mjs`, `src-tauri`, `gra/`.
- Scalenie zachowało obie strony: lista scen bazy jest niezmienionym początkiem nowej listy, po niej 6 scen `labels_*`. Lista ROI ma 30 scen (24 z bazy + 6).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela reguł weba z liniami pinu i odpowiednikami w porcie | Tabela 11 reguł w `10-operator-r1.md`. Przez `git show 07d2fbd72:…` sprawdziłem w pinie granice kamery, wymiary plakietki miasta, progi 5,5 / 11 i limit ×4, drabinę zoomu, bufor, ukrywanie brzegu, gór i wzgórz, `SmallPartLod`, licznik stosu, ikony głodu i złota, bunt, etykietę trasy, znak oblężenia. Wartości się zgadzają. Brakująca reguła `SmallPartLod` jest w `src/gpu/part_lod.rs`, etykiety stosu, ikon i plonów w `src/gpu/label_sprites.rs` | spełnione |
| 2. Test liczbowy: min, max, tuż pod i nad progami; czerwienieje po mutacji | `cargo test --features gpu --test label_zoom_web`: 8 z 8. 11 mutacji pojedynczo, każda rc=101 na właściwym teście: 5,5→5,6; 11→10,9; 0,80→0,81; bufor 0,75→0,7; wysokość 0,52→0,53; pozycja 0,92→0,93; szerokość paska 0,55→0,56; minDist 8/3→3; próg 3→2 px; licznik stosu 0,38→0,40; krycie czaszki 0,30→0,35. Po cofnięciu 8 z 8, drzewo czyste | spełnione |
| 3a. Sceny min i max z ROI, medium PASS, progi bez zmian | `run.sh`, wszystkie sceny, medium: rc=0. Sześć scen `labels_*` PASS, najgorszy ROI `stack:101` 0,9349. `compare.mjs` bez zmian (8 / 12 / 0,90) | spełnione |
| 3b. High zmierzony, na liście CI tylko sceny przechodzące | `run.sh`, wszystkie sceny, high: 31 z 31 scen listy PASS, w tym `cities-size` i 6 `labels_*`. Najgorszy ROI `labels_*`: `stack:101` 0,9327; `labels_max` `plate:101` 0,9401 | spełnione |
| 4. Brak plakietki i błędna skala czerwienią bramkę obrazu | `WEB_COMPARE_DROP_OBJECT=1` oraz `WEB_COMPARE_LABEL_SCALE=0.8`, medium i high; skala 1,25 w medium. Każdy przebieg rc=1, a każda z 6 scen kończy się FAIL na ROI | spełnione na poziomie sceny (uwaga 1) |
| 5. Dotychczasowe sceny bez regresji | 28 scen bazy w medium PASS; 25 scen bazy z listy high PASS | spełnione |
| Samooszukiwanie: odległość kamery w obu silnikach | Log web i Rust: 2,6667 / 2,6667 oraz 320 / 320; poziom LOD zoomu i plakietki równy. Różnica położenia etykiety najwyżej 0,0006 px przy tolerancji 0,02 | spełnione |
| Samooszukiwanie: etykieta w kadrze | Etykiety mają niepuste ROI w kadrze i nazwy zgodne po obu stronach. Przy minimum widoczny jest tylko fragment plakietki miasta, opisane w README | spełnione |
| Runda 2: scalenie nic nie zgubiło | Patrz „Zakres”; `fog_edge`, `clouds_low` i `clouds_medium` są na liście i przechodzą w medium | spełnione |
| Runda 3: okna 4K i 8K dają poprawną referencję | `labels_max` i `labels_max_icons` w high: renderer llvmpipe, samples=4 | spełnione |
| Runda 3: liczby high i opis `labels_max` w README i komentarzu | README podaje 0,9401 i 0,9327, komentarz workflow zakres 0,01–1,39 / 0,9796–0,9998; mój pomiar daje te same wartości | spełnione |
| Runda 3, część 2: zgodność liczby scen | 34 sceny, 30 z ROI, 31 w high; zgodne w README, nazwie kroku i komentarzu | spełnione |
| Runda 3, część 2: high w całości | rc=1 wyłącznie przez `clouds_low` i `clouds_medium`: „WebGL samples = 0, expected 4”. Dispatch uznaje to za znany stan bazy (D1-36). `fog_edge` PASS | spełnione |

Kryteria niemierzalne: brak.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --locked --all-targets` | rc=0; 824 zaliczone, 0 błędów, 2 pominięte |
| to samo z `--features gpu`, `--test-threads=1` | rc=0; 944 zaliczone, 0 błędów, 4 pominięte; brak wpisu SKIPPED |
| clippy `-D warnings` bez cech i z `gpu` | rc=0 i rc=0 |
| `cargo fmt --check`, `git diff --check`, actionlint | rc=0 |
| `check-reference.sh` (brak sterownika = błąd) | rc=0 |

Jeden mój przebieg, `WEB_COMPARE_DROP_LABEL=plate:` na wszystkich sześciu scenach, skończył się rc=101. To błąd wywołania: pierwsza scena nie ma plakietki jednostki i test celowo to odrzuca. Zastąpiłem go przebiegiem `WEB_COMPARE_DROP_OBJECT=1`.

Nie uruchamiałem zestawu na Rust 1.87 ani CI na GitHubie. Skali 1,25 w high nie powtarzałem.

## UWAGI (bez poprawki przed integracją)

1. Przy maksymalnym oddaleniu plakietka jednostki ma ok. 3 × 1 px i sam obraz nie wykrywa pewnie jej braku ani złej skali. W high po usunięciu `plate:101` jej ROI nadal przechodzi, a scenę czerwieni plakietka miasta. Rozmiaru i obecności pilnują tam kontrola położenia w `entry.ts` i `label_zoom_web.rs`. README podaje to wprost.
2. Okno gry nie korzysta jeszcze z nowych etykiet i reguł zoomu. `src-tauri` jest poza allowlistą, a dopisek rundy 2 wyłącza to z zakresu. Gracz zobaczy zmianę dopiero po osobnym podłączeniu.

ZMIANY/COMMIT: brak zmian Final Control; oceniony commit `9d1fa1fb357587dc279d9f254cb6e364bc87e700`. Worktree kontroli, `.target` i klatki usunięte.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
