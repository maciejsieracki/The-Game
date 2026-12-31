# FINAL CONTROL r1 — R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230
GOAL: poziomy oddalenia przełączają się w porcie w tych samych miejscach co w webie, z tym samym obrazem, i pilnuje tego stała kontrola.
ZMIANY/COMMIT: `ed0674c24`, `f89634311`, `9bb01db3471670ff30bc3aeddd22399f425f3a5b` na bazie `7fe290dc0` (merge-base = baza). 9 plików, wszystkie w allowliście. `rust-port/renderer/src` bez zmian. Brak zmian w `gra/`, engine, view-model, client i `src-tauri`. FC nie zmieniał kodu i nie commitował.

## Zarzuty

**1. NAPRAW — zarzut zasadny, poprawka jest już wykonana w `9bb01db34`. Nic więcej do zrobienia.**

- `git diff --check 7fe290dc0 f89634311`: rc 2, `00-dispatch.md:51: new blank line at EOF.` Teza zarzutu potwierdzona. Bramka `git-diff-check` to dokładnie `git diff --check {BAZA}`, więc na tamtym stanie była czerwona. Całego skryptu na `f89634311` nie uruchamiałem.
- `git diff f89634311 9bb01db34`: usunięta jedna pusta linia w dispatchu, nic więcej.
- `git diff --check 7fe290dc0` na `9bb01db34`: rc 0.
- `node tools/bramki-przed-push.mjs` z actionlint w PATH i `npm ci` w `frontend-v2`: rc 0, `[ZIELONA] git-diff-check`, `Czerwone: -`, `Nie sprawdzono: -`. Odpowiedź potwierdzona.
- Uwaga: rc 0 zależy od środowiska. Bez actionlint i `node_modules` ten sam stan daje rc 2 (NIEPEŁNY), nadal z `Czerwone: -`.

## Kryteria końca (pomiar na `9bb01db34`, świeży worktree)

Poza dopiskiem rundy 1 dispatch nie ma dopisków z kolejnych rund.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy próg ma scenę z obrazem porównanym tuż przed i tuż za nim (run.sh medium i high, rc 0, progi porównania bez zmian) | `WEB_COMPARE_SCENES=all run.sh`: medium rc=0 (74 sceny), high rc=0 (74 sceny). 8 scen `zoom_{one..four}_{near,far}` PASS (ramka, ROI, referencja). Najgorszy ROI SSIM: medium 0.9435 (`river`, four_far), high 0.9485 (`hills`, two_near). MAE ramki najwyżej 0.126 / 0.596. `compare.mjs` bez zmian, progi 8 / 12 / 0.90 | spełnione |
| K2: test danych dowodzi przełączenia przy tej samej odległości po obu stronach (cienie, rozdzielczość, dekor) | `cargo test --features gpu --test zoom_lod_switch`: 2/2 ok. W scenach web sam wyznacza progi i porównuje z Rustem co do bitu: 66.13333333333333→…334, 129.6→129.60000000000002, 193.0666666666666→…663, 256.5333333333333→…336. Mutacje w src (cofnięte): próg 0.40→0.41, wyłączony `retain_terrain_at_zoom`, `pixel_ratio_mul` 0.85→0.9, rzeki włączone na L4 — test czerwony w każdym z 4 przypadków | spełnione |
| K3: negatywy czerwone (próg przesunięty i przełączenie wyłączone) | `WEB_COMPARE_ZOOM`: `late` (two_far med, one_far high), `early` (two_near i four_near med), `off` (two_far med, four_far high), `keep-decor` (two_far med), `keep-shadows` (one_far high), `keep-rivers` (four_far med i high): każdy rc=1. `late`/`early`/`off`/`keep-rivers` padają na kontroli danych. `keep-decor` pada na ROI bloków (np. mountains SSIM 0.09), `keep-shadows` na `shadow:*` (web 0 px, Rust 872 i 709) | spełnione |
| K4: różnice portu naprawione w rendererze z pomiarem przed i po; różnice poza allowlistą opisane z dokładnym miejscem | W ścieżce offscreen nie znaleziono różnic (dane i obraz zgodne w 8 scenach), więc `src` bez zmian i pomiar „przed i po” nie ma zastosowania. Różnica okna opisana w README web_compare. Potwierdzona w kodzie: `src-tauri/src/gpu3d/scene.rs:1359-1370` `world_batches` bierze teren bez bramki zoomu, `:925` `terrain_pick_scene(true)` | spełnione |
| K5: dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą; czas CI podany | Pełne `run.sh all` na bazie `7fe290dc0` (66 scen, rc=0 medium i high) i `cmp` z głową: `rust.png`, `web.png` i warstwy lit/dark, medium 146 plików, high 178 plików, 0 różnic. Czas 8 nowych scen lokalnie: medium 49 s, high 107 s (4 rdzenie współdzielone, load około 9-11). Pełne przebiegi głowa / baza: medium 506 / 478 s, high 839 / 719 s (równoległe, zależne od obciążenia) | spełnione (czas z pomiaru lokalnego) |

### Niemierzalne

- Rzeczywisty czas joba `web-compare` w GitHub Actions (limit 45 min) — wymaga pusha, który jest zabroniony.

## Reguła przeciw samooszukiwaniu

Liczby z obu stron (high, zgodne web = Rust):

| próg | level | cienie / rzucający | pixelRatio, bufor | bryły / brzeg / las / pustynia | rzeki |
|---|---|---|---|---|---|
| 1 | 0→1 | tak/1380 → nie/0 | 2.0 1920x1200 → 1.7 1632x1020 | 280/648/140/75 bez zmian | 8 → 8 |
| 2 | 1→2 | nie/0 → nie/0 | 1.7 → 1.3 1248x780 | 280/648/140/75 → 0/0/0/0 | 8 → 8 |
| 3 | 2→3 | nie/0 → nie/0 | 1.3 → 1.0 960x600 | 0 → 0 | 8 → 8 |
| 4 | 3→4 | nie/0 → nie/0 | 1.0 → 0.75 720x450 | 0 → 0 | 8 → 0 |

Obejrzałem montaż 16 klatek high (web i Rust, obie strony każdego progu) oraz powiększenie gór i wzgórz przy progu 1. Na progu 2 znikanie dekoru jest wyraźne. Na progu 1 cienie są subtelne, ale mierzalne (near: web 13448, Rust 13378 pikseli ciemniejszych niż wersja w pełni oświetlona). Progi 3 i 4 zmieniają głównie rozdzielczość.

## TESTY (bramki)

- `cargo +1.100.1 clippy --all-targets -- -D warnings`, bez cech i z `gpu`: rc 0.
- `cargo test -- --test-threads=1`: 854 passed, 0 failed, 2 ignored.
- `cargo test --features gpu -- --test-threads=1`: 1001 passed, 0 failed, 3 ignored, 0 linii SKIPPED.
- `cargo +1.100.1 fmt --check`: rc 0. `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `actionlint` (rust-renderer.yml), `check-web-compare-high.mjs` (74/74, 0 wyjątków), `bramki-przed-push.mjs`: rc 0.
- `src-tauri` i `client` (clippy, testy): pominięte, bo dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił. Zrobi je CI.
- Liczby z README web_compare (SSIM, MAE, liczniki, zachowanie negatywów) odtworzone.

## Uwagi (bez poprawki przed integracją)

1. Okno natywne rysuje bryły i brzeg na każdym poziomie, więc GOAL na progu 2 nie jest jeszcze osiągnięty w oknie. To poza allowlistą i poprawnie opisane (K4). Proponuję osobny temat dla `src-tauri`; sceny `zoom_*` nie obejmują list rysowania okna.
2. Zniknięcia rzek na poziomie 4 pilnuje tylko kontrola danych i `zoom_lod_switch`, żaden ROI go nie widzi (opisane w README).
3. Katalogu raportów nie czytałem, więc nie wiem, czy czas CI podano wcześniej; nie ma go w commitach, README ani workflow. Pomiar lokalny jest w K5.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora; osobne zgłoszenie różnicy okna.
DEPLOY/PUSH: NIE WYKONANO.

Po weryfikacji usunięte: oba worktree `fc-M-POZIOMY-SCENA-20261230-r1*` i katalogi build (`wt-zoom/.target`, bazowy target, katalogi robocze web).
