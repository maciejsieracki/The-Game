# 13 FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223
GOAL: Bramka obrazu web_compare sceny coast daje FAIL, gdy z klatki Rusta zniknie warstwa waterPool, w medium i w high, bez zmiany progów i bez zmiany istniejących klatek. Zmierzone: osiągnięty.

ZMIANY/COMMIT: 298b4a029779de45bf3d1ac4d884520564945276 (6d04fba3 kod + 298b4a02 README), merge-base z bazą = 2ac06375f3d4bbe46ac31e19c23ec93760a5f67c. Pliki: `00-dispatch.md`, `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tools/web_compare/README.md`, `rust-port/renderer/tools/web_compare/run.sh`. Wszystkie w allowliście; `src/**` bez zmian. FC niczego nie commitował.

## Orzeczenie per zarzut

1. **NAPRAW: wykonane w 298b4a02, nic do dalszej naprawy.** Zarzut był prawdziwy: scena shore ma trzy ROI `waterTongue@`, a negatyw DROP_OBJECT daje w medium maksimum SSIM 0.8701 na `waterTongue@11,14` wobec 0.8638 na `shore@15,14` (oba zmierzone przeze mnie). README zawiera teraz oba dopiski: "plus one per `waterTongue` instance (see "Coast layers")" oraz "The table covers the `shore@` ROI only". `git diff 6d04fba3 298b4a02 --stat` = tylko README, +4/-2.

## Kryteria końca

Pomiary własne na świeżym worktree 298b4a02 i osobnym worktree bazy. Klatki przez `run.sh`; różnice pikseli i ROI liczone z png i `metrics.json`. Format: MAE / BAD% / SSIM. Progi: 8 / 12 / 0.90.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1a. ROI na widocznej tafli waterPool, heksy PlytkieMorze niebędące deltą | `scene.json` coast: waterPool@22,2 (53×24), @22,3 (57×35), @22,4 (50×38). `map.json`: wszystkie trzy `plytkie_morze`; warstwa WaterPool powstaje tylko przy `!is_delta` (coast.rs). Obraz: ROI leżą na jasnej tafli w prawym górnym rogu | spełnione |
| 1b. Położenie z geometrii i mapy | kod `coast_layer_rois`: macierze instancji i siatka warstwy z mapy sceny, rzut kamerą, bez współrzędnych wpisanych ręcznie | spełnione |
| 1c. Dotychczasowe ROI coast@q,r zostają | porównanie `scene.json` baza/HEAD: 3 pierwsze ROI identyczne, kamera identyczna (coast i shore, medium i high) | spełnione |
| 2a. Negatyw waterPool daje FAIL w medium, z nowych ROI | `WEB_COMPARE_DROP_COAST=waterPool`, coast: rc=1; 20.31/48.19/0.7072, 18.43/43.86/0.7156, 19.16/45.32/0.6453 = FAIL; trzy ROI coast@ i cały kadr PASS | spełnione |
| 2b. To samo w high | rc=1; 20.72/45.99/0.6725, 18.75/41.30/0.6991, 19.34/42.63/0.6266 = FAIL; coast@ i kadr PASS | spełnione |
| 2c. Referencja web ma PASS | bez mutacji rc=0 w medium i high; `web.png` w negatywie bajtowo równy `web.png` bez mutacji | spełnione |
| 2d. Dotychczasowy negatyw coast nadal FAIL | `WEB_COMPARE_DROP_OBJECT=1`: rc=1 w obu; coast@15,8 SSIM 0.8091 medium, 0.8071 high | spełnione |
| 3a. Scena coast bez mutacji przechodzi | medium: 0.15/0.31/0.9865, 0.24/0.60/0.9956, 0.45/0.74/0.9815; high: 0.96/0/0.9640, 1.06/0/0.9739, 0.95/0/0.9695; wszystko PASS | spełnione |
| 3b. Liczby nowych ROI w README i raporcie | tabela "Coast layers" zgodna z moim pomiarem we wszystkich 6 ROI, 4 kolumnach | spełnione |
| 4a. Tabela wykrywania pozostałych warstw | 5 warstw × 2 sceny × 2 jakości (20 przebiegów), wyniki niżej; werdykty zgodne z README | spełnione |
| 4b. Warstwa tego samego rodzaju dołączona, reszta opisana jako luka | waterTongue dołączony w shore (3 ROI), waterEdge łapią nowe ROI coast; waterLagoon i waterTongue w coast oraz brak shore w high CI opisane z powodem | spełnione |
| 5a. Progi, kamery, lista scen bez zmian | `git diff` bazy: `compare.mjs`, `const SCENES`, `ROI_SCENES` i workflow nietknięte; progi 8/12/0.9 | spełnione |
| 5b. Klatki PRZED i PO identyczne bajtowo | `cmp` web.png i rust.png baza/HEAD: 35 scen medium oraz coast i shore w high = 74 z 74 plików identyczne | spełnione |
| 5c. `run.sh all medium` rc=0 | rc=0, "all scenes within the thresholds" | spełnione |
| Samooszukiwanie: mutacja zmienia wyłącznie taflę | coast medium: 3891 px (1776 w nowych ROI), high 4101 px. Zmienione piksele tworzą kształty heksów tafli w prawym górnym rogu i przy dolnej krawędzi. Dominuje kolor tafli (117,181,202), po mutacji widać wodę pod nią (56,141,177) | spełnione |
| Samooszukiwanie: rozmiar ROI i zapas | ROI 1272 / 1995 / 1900 px; najgorszy stan poprawny: MAE 1.06 wobec 8, BAD 0.74% wobec 12%, SSIM 0.9640 wobec 0.90; negatyw przekracza wszystkie trzy progi. ROI nie pada od dowolnej różnicy: brak waterLagoon, waterTongue i landSand w coast zostawia je na PASS | spełnione |

Kryteria niemierzalne: brak.

### Kryterium 4: wykrywanie braku warstwy (werdykt ten sam w medium i high)

| Warstwa | coast | shore |
|---|---|---|
| waterPool | FAIL (waterPool@) | FAIL (shore@12,14, @15,14) |
| waterEdge | FAIL (waterPool@) | FAIL (shore@, waterTongue@) |
| waterLagoon | PASS (843 / 893 px, pas y 386–400) | FAIL (shore@9,14, waterTongue@10,14, @11,14) |
| waterTongue | PASS (0 px) | FAIL (tylko waterTongue@; shore@ PASS) |
| landSand | FAIL (coast@12,13) | FAIL (shore@) |

Nieznana warstwa (`WEB_COMPARE_DROP_COAST=bzdura`) kończy się błędem (rc=101), nie cichym PASS.

TESTY:
- `cargo fmt --check` rc=0; clippy `-D warnings` bez cech i z gpu rc=0.
- `cargo test --locked`: 829 passed, 0 failed. `--features gpu --test-threads=1`: 949 passed, 0 failed, 4 ignored.
- `run.sh` all medium rc=0; coast i shore high rc=0; baza: te same zestawy rc=0.
- `check-reference.sh` rc=0. Pierwsze wywołanie dało rc=1 z mojej winy: wskazałem katalog RUN_DIR, który nie zawiera `map.json`; po podaniu katalogu z `map.json` i `scene.json` (scena shore) rc=0.
- `git diff --check` rc=0.
- Nie uruchamiałem `run.sh all` w high dla wszystkich scen; dispatch wymaga w high sceny coast z negatywami.

BLOKADY: brak.

UWAGI (nie wymagają poprawki przed integracją):
- Tabela sceny shore w README, wiersz high (MAE 1.07–1.13, SSIM min 0.9826, negatyw max 0.8550), nie zgadza się z obecnym pomiarem ROI shore@: 0.96–1.14, 0.9857, negatyw 0.8588. Rozbieżność jest już na bazie (ta sama klatka i te same metryki), więc nie pochodzi z tego tematu. Do odświeżenia przy najbliższej zmianie README.
- W shore medium brak waterPool wywraca też waterTongue@9,14 (BAD 12.53%), czego tabela README nie wymienia; werdykt sceny jest podany poprawnie.
- shore nie jest na liście CI high, więc waterLagoon i waterTongue są tam pilnowane tylko w medium. README mówi to wprost.

RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC, worktree bazy, `.target` i pliki tymczasowe usunięte.
