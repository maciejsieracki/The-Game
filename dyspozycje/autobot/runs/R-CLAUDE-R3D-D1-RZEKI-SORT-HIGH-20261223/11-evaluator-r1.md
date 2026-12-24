STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223
GOAL: Rzeki i tabliczki w high są porównane z webem na poziomie ROI, każda różnica ponad próg ma dowiedzioną przyczynę, a bramka wykrywa brak rzek bez zmiany progów.

# Raport Evaluatora, runda 1

Kryteria końca 1-6 są spełnione, a sprawdzone przeze mnie liczby Operatora się powtarzają. Jest jedna wada do naprawy przed Final Control: nowe porównanie kolejności rysowania po cichu pomija obiekty, których nie umie dopasować.

Pomiary z własnego świeżego worktree na `08b7c271773aaf18d39aa7f8d86a6fcfd8ae2627`.

## Ustalenia do naprawy

1. `rust-port/renderer/tools/web_compare/entry.ts`, `checkDrawOrder`: obiekt weba bez odpowiednika w porcie (`webOnly`) jest tylko liczony, a jego pary wypadają z porównania.
   - Dowód: usunąłem `sort_center` w `src/gpu/plates.rs` i `src/gpu/rivers.rs`, czyli punkt sortowania tabliczek i rzek. `run.sh` dla `rivers`, `units` i `labels_min_icons` dał rc=0, z `webOnly` 5 / 8 / 3 i `wrong` 0. W `rivers` liczba par rzeka × przezroczysty spadła z 10 do 0, w `units` z 18 do 0.
   - Skutek: bramka jest zielona właśnie wtedy, gdy punkt sortowania się rozjedzie. Zdanie w README i komentarzu, że brakujący obiekt łapią ROI, tego przypadku nie obejmuje, bo obiekt jest narysowany.
   - Waga: ograniczona. Pole `sort_center` sprawdzają też testy `gpu_rivers` (czerwony przy tej mutacji) i `gpu_sprites`.
   - Poprawka: `webOnly > 0` ma być błędem sceny. Dziś wynosi 0 we wszystkich 35 scenach medium i 31 high, więc pozytywy się nie zmienią. Celowe negatywy (`WEB_COMPARE_NO_RIVERS`, `WEB_COMPARE_DROP_OBJECT`, `WEB_COMPARE_DROP_LABEL`) trzeba zwolnić jawną flagą w `scene.json`, żeby nadal czerwieniały z powodu ROI. `rustOnly` zostaje licznikiem, bo lista weba jest obcięta do kadru. Poprawić też README („Draw order”) i komentarz nad funkcją, a mutację podać w raporcie.

## Kryteria końca

| kryterium | wynik | dowód |
|---|---|---|
| 1. ROI rzek | spełnione | 14 ROI z rzutu wierzchołków wstęg, lista `SCENES` bez zmian; wszystkie wartości z README powtórzone |
| 2. negatyw bez rzek | spełnione | rc=1 w medium i high, 10 z 14 ROI czerwonych, progi bez zmian |
| 3. tabliczki w high | spełnione | żadne ROI ponad próg; najniższe SSIM 0.9327 (`stack:101`) |
| 4. kolejność przezroczystych | spełnione, z ustaleniem 1 | 0 złych par w 35 scenach medium i 31 high; mutacje kolejności czerwienieją |
| 5. wady portu i rasteryzator | spełnione | poprawka `z / w` potwierdzona; różnica SwiftShadera zmierzona |
| 6. regresje | brak | klatki pozostałych 34 scen medium i 30 high bitowo równe bazie |

**Kryterium 1.** Piksele weba zmieniane przez rzeki policzyłem z własnego wariantu strony z `riverStage` 0: 1556 (medium) i 2063 (high), w porcie 1554 i 2030, wspólnie 1546 i 2003. Liczby dla każdego z 14 ROI zgadzają się z tabelą, żadne nie jest zerowe.

**Kryterium 2.** Marginesy SSIM względem 0.90:

| | medium | high |
|---|---|---|
| pozytyw, najsłabsze ROI | +0.0778 (river@16,5) | +0.0791 (river@8,9) |
| negatyw, najsilniejsze ROI (ujście) | -0.1255 | -0.1204 |
| negatyw, najsłabsze czerwone po SSIM | -0.0142 (river@8,12) | -0.0034 (river@16,5) |

Cztery ROI nie wykrywają braku rzeki (river@8,7, river@8,8, river@16,6, river@16,7); Operator podał to jawnie. Na bazie negatyw przechodził w obu jakościach: 0.22 / 0.11 / 0.9949 i 0.65 / 0.04 / 0.9877.

**Kryterium 4.** Rzeki są w pinie weba nieprzezroczyste (`riverWaterMat`, `coastDeltaMat` w `scene.ts` bez `transparent`). Wariant z nakładkami: 238 par, w tym 45 rzeka × przezroczysty, 0 złych w obu jakościach.

| mutacja | co czerwienieje |
|---|---|
| powrót do `z / w` | nowy test w `draw.rs`, `coast` (2 pary) |
| przezroczyste przed nieprzezroczystymi | test w `draw.rs`, nowy test w `gpu_rivers`, `rivers` (10 par), `units` (18) |
| odwrócony `renderOrder` | 2 testy w `draw.rs`, `units` (29), `labels_min_icons` (19), `labels_max` (36) |
| usunięty `sort_center` tabliczek i rzek | `gpu_rivers`; `run.sh` zielony, zob. ustalenie 1 |

Operator podał 45 złych par w `rivers` przy drugiej mutacji, u mnie jest 10; 45 odpowiada wariantowi z nakładkami. To nieścisłość raportu, nie kodu. Mutacji odwróconego `z` nie powtarzałem.

**Kryterium 5.** river@8,10 w wariancie z nakładkami (medium): SSIM 0.8962 wobec SwiftShadera i 0.9857 dla tej samej klatki portu wobec llvmpipe.

## Zakres

Diff `e1ba52a5..08b7c271` to 7 plików, wszystkie w allowliście. Zmiana w `src/gpu/draw.rs` ma dowiedzioną wadę portu. W yml są tylko komentarze.

## Uwagi bez działania w tej rundzie

- Pierścień i trasa na płaskim lądzie: potwierdzone. Po przywróceniu trasy w wariancie z nakładkami jest dokładnie 1 zła para (głębokość 12.142720132 wobec 12.142720129). Liczby różniących się pikseli nie mierzyłem. Para nie dotyczy rzek ani tabliczek i nie przekracza progu, więc wymaga osobnego tematu, nie naprawy tutaj.
- W scenach `units*` i w `labels_max` 2 obiekty mają niejednoznaczny punkt sortowania (`ambiguous`). README wymienia tylko sceny jednostek.
- Testów `src-tauri` nie uruchamiałem. `plate_pick.rs` używa `draw_order` tylko w teście.

ZMIANY/COMMIT: brak zmian; oceniany commit `08b7c271773aaf18d39aa7f8d86a6fcfd8ae2627`, baza `e1ba52a5`

TESTY:

| bramka | wynik |
|---|---|
| `cargo test --locked` bez cech | rc=0, 829 zaliczonych |
| `cargo test --locked --all-targets --features gpu`, szeregowo | rc=0, 951 zaliczonych, 0 pominięć z braku adaptera |
| clippy `-D warnings`, oba warianty | rc=0 |
| `cargo fmt --check` | rc=0 |
| `run.sh all` medium | rc=0, 35 scen |
| high, lista z yml | rc=0, 31 scen |
| `WEB_COMPARE_NO_RIVERS=1` medium i high | rc=1 (oczekiwane) |
| `WEB_COMPARE_DROP_OBJECT=1` high: `cities`, `units`, `borders`, `selection` | każda scena czerwona przez ROI; pozostałych nie powtarzałem |
| `check-reference.sh`, actionlint, `git diff --check` | rc=0 |

Worktree, `.target` i pliki robocze usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
