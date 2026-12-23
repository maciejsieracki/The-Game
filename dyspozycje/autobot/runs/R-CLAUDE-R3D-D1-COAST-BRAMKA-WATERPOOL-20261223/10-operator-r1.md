# RAPORT OPERATORA, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223
GOAL: bramka obrazu web_compare sceny `coast` daje FAIL, gdy z klatki Rusta zniknie warstwa waterPool, w medium i w high, bez zmiany progów i istniejących klatek.

## ZMIANY/COMMIT

Commit `6d04fba3dab707e4d7d1d7ea8217abbaa70fe32d` (gałąź lokalna `claude-wip/d1-coast-waterpool`, rodzic 2b86f9e0). Trzy pliki, wszystkie z allowlisty:

- `rust-port/renderer/tests/gpu_web_compare.rs`
  - `coast_layer_rois`: jedno ROI na instancję warstwy, której środek pudełka ekranowego leży w kadrze. Pudełko to rzut wierzchołków geometrii instancji kamerą sceny. Warstwa pochodzi zawsze z niezmutowanej mapy sceny, więc negatyw nie przesuwa ROI.
  - Scena `coast` dostała ROI `waterPool@q,r`, scena `shore` ROI `waterTongue@q,r`. ROI `coast@q,r` i `shore@q,r` bez zmian.
  - `WEB_COMPARE_DROP_COAST=<warstwa>` usuwa z klatki Rusta jedną warstwę brzegu. Nieznana nazwa kończy test błędem (sprawdzone, rc=101), więc negatyw nie zmierzy po cichu klatki bez zmian.
- `rust-port/renderer/tools/web_compare/run.sh`: tylko opis zmiennej w nagłówku.
- `rust-port/renderer/tools/web_compare/README.md`: sekcja "Coast layers", dwie komórki "worst ROI" sceny coast, wiersz `coast` w tabeli scen.

`src/**`, progi, kamery, lista scen, `gra/` i CI bez zmian.

## POMIAR PRZED (dotychczasowe ROI, MAE / BAD% / SSIM)

Scena `coast` bez warstwy waterPool dawała PASS w obu jakościach:

| obszar | medium | medium bez tafli | high | high bez tafli |
|---|---|---|---|---|
| kadr | 0.11 / 0.13 / 0.9933 | 0.73 / 1.58 / 0.9844 | 0.65 / 0.02 / 0.9884 | 1.26 / 1.42 / 0.9792 |
| coast@15,8 | 0.10 / 0.07 / 0.9971 | bez zmian | 1.18 / 0.00 / 0.9803 | bez zmian |
| coast@8,8 | 0.12 / 0.13 / 0.9922 | bez zmian | 0.87 / 0.00 / 0.9817 | bez zmian |
| coast@12,13 | 0.13 / 0.18 / 0.9947 | 1.47 / 3.30 / 0.9804 | 1.14 / 0.00 / 0.9830 | 2.46 / 3.00 / 0.9688 |

Tafla jest widoczna w web i w Ruście. Mutacja zmienia 3891 px kadru w medium i 4101 px w high (kadr ma 256000 px). Piksele leżą w dwóch miejscach: pas płycizn w prawym górnym rogu (heksy 22,2, 22,3 i 22,4) oraz ścięte trójkąty przy dolnej krawędzi.

Korekta do dispatchu: scena `shore` już wcześniej wykrywała brak waterPool (shore@12,14 i shore@15,14 FAIL w medium i high). Ślepa była scena `coast`. W CI krok high nie zawiera `shore`, więc w high luka była rzeczywista.

## POMIAR PO

| ROI (rozmiar) | medium | medium, warstwa usunięta | high | high, warstwa usunięta |
|---|---|---|---|---|
| waterPool@22,2 (53×24 = 1272 px) | 0.15 / 0.31 / 0.9865 | 20.31 / 48.19 / 0.7072 FAIL | 0.96 / 0.00 / 0.9640 | 20.72 / 45.99 / 0.6725 FAIL |
| waterPool@22,3 (57×35 = 1995 px) | 0.24 / 0.60 / 0.9956 | 18.43 / 43.86 / 0.7156 FAIL | 1.06 / 0.00 / 0.9739 | 18.75 / 41.30 / 0.6991 FAIL |
| waterPool@22,4 (50×38 = 1900 px) | 0.45 / 0.74 / 0.9815 | 19.16 / 45.32 / 0.6453 FAIL | 0.95 / 0.00 / 0.9695 | 19.34 / 42.63 / 0.6266 FAIL |
| waterTongue@9,14 (64×55 = 3520 px) | 0.06 / 0.06 / 0.9916 | 14.61 / 15.91 / 0.6905 FAIL | 0.50 / 0.00 / 0.9900 | 15.01 / 15.57 / 0.6910 FAIL |
| waterTongue@10,14 (53×55 = 2915 px) | 0.04 / 0.07 / 0.9975 | 19.83 / 21.96 / 0.5354 FAIL | 0.50 / 0.00 / 0.9860 | 20.09 / 21.13 / 0.5524 FAIL |
| waterTongue@11,14 (60×55 = 3300 px) | 0.03 / 0.06 / 0.9960 | 17.73 / 19.88 / 0.5673 FAIL | 0.50 / 0.00 / 0.9890 | 17.99 / 19.00 / 0.5899 FAIL |

Progi: MAE ≤ 8, BAD% ≤ 12, SSIM ≥ 0.9. Każdy negatyw przekracza wszystkie trzy. Najmniejszy zapas waterPool bez mutacji: SSIM 0.0815 w medium i 0.0640 w high, MAE 7.55 i 6.94.

W negatywie waterPool sceny `coast` jedyne ROI z FAIL to trzy nowe; kadr i `coast@*` mają PASS, referencja web PASS w obu jakościach.

Dotychczasowy negatyw (`WEB_COMPARE_DROP_OBJECT=1`) nadal FAIL na coast@15,8: medium 9.28 / 16.64 / 0.8091, high 10.05 / 15.67 / 0.8071, liczby jak w README.

## WARSTWY BRZEGU (werdykt ten sam w medium i high)

| warstwa usunięta | `coast` PRZED | `coast` PO | `shore` PRZED | `shore` PO |
|---|---|---|---|---|
| waterPool | PASS | FAIL (waterPool@) | FAIL | FAIL |
| waterEdge | PASS | FAIL (waterPool@) | FAIL | FAIL |
| waterLagoon | PASS | PASS (luka) | FAIL (shore@9,14) | FAIL (także waterTongue@) |
| waterTongue | PASS | PASS (luka) | PASS | FAIL (waterTongue@) |
| landSand | FAIL (coast@12,13) | FAIL | FAIL | FAIL |

Luki w samej scenie `coast`:

- waterLagoon: w kadrze jest tylko pas 14 px przy dolnej krawędzi (843 px w medium, 893 px w high).
- waterTongue: nie ma go w kadrze (0 zmienionych px).

Obie wymagałyby innej kamery; pokrywa je `shore`.

## KONTROLA PRZECIW SAMOOSZUKIWANIU

- Mutacja zmienia wyłącznie taflę: z 3891 px (medium) i 4101 px (high) zero leży poza obrysem 65 rzutowanych instancji waterPool.
- W trzech nowych ROI zmienia się 628 / 883 / 865 px w medium i 662 / 936 / 919 px w high, czyli 44–52% ROI.
- ROI nie pada od drobnej różnicy: klatka Rusta rozjaśniona o 5 albo przyciemniona o 7 poziomów nadal ma PASS w trzech ROI waterPool, w obu jakościach.
- Przesunięcie klatki o 1 px daje FAIL nowych ROI (SSIM 0.71–0.75 medium, 0.87–0.88 high). Dotychczasowe ROI `coast@*` też wtedy padają, z niższym SSIM (0.71–0.78 i 0.81–0.87), więc nie wynika to z rozmiaru nowych ROI.
- Usunięcie waterLagoon, waterTongue lub landSand nie rusza ROI waterPool. Usunięcie waterEdge je rusza, bo pasy krawędzi leżą na tych samych heksach: FAIL tych ROI nie wskazuje więc sam, której z dwóch warstw brakuje.

## TESTY

- `run.sh all` medium: rc=0, 35 scen.
- `coast` i `shore` w high: rc=0; negatywy pięciu warstw i `DROP_OBJECT` w medium i high: wyniki wyżej.
- Klatki: web.png i rust.png scen coast i shore PRZED i PO identyczne bajtowo w medium i high. Dla wszystkich 35 scen w medium rust.png i map.json z testu bazowego i nowego identyczne; scene.json różni się tylko w coast i shore (nowe ROI).
- `cargo test`: rc=0, 829 passed, 0 failed, 2 ignored.
- `cargo test --features gpu -- --test-threads=1`: rc=0, 949 passed, 0 failed, 4 ignored (adapter llvmpipe, Vulkan).
- `cargo clippy --all-targets -- -D warnings` bez cech i z gpu: rc=0.
- `cargo fmt --check`, `git diff --check`, `check-reference.sh`: rc=0.
- Po bramkach przełamałem jeszcze jedną linię komentarza w teście; ponowiłem tylko `fmt --check` i `git diff --check`.
- `run.sh all` w high nie uruchamiałem: bramki wymagają w high sceny coast z negatywami. Pozostałe sceny w high nie są potwierdzone tym przebiegiem.

## UWAGI

1. Lista scen kroku high w `.github/workflows/rust-renderer.yml` nie zawiera `shore`, więc waterLagoon i waterTongue bramkuje CI tylko w medium. Lokalnie `shore` w high przechodzi, a negatywy dają FAIL. Workflow jest poza allowlistą; propozycja: dopisać `shore` w osobnym temacie.
2. Pomiar nie ujawnił błędu renderera.
3. Raport nie jest w commicie (zgodnie z dispatchem). `.target` i katalog roboczy `tmp-coast` usunięte; klatek nie zachowano, można je odtworzyć przez `run.sh`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
