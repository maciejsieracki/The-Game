STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230
GOAL: Każda jednostka z units.json ma na mapie portu ten sam model co w webie, i pilnują tego stałe sceny.

## Wynik

Modele portu są bit w bit równe modelom weba dla wszystkich 75 jednostek oraz Osadnika i Robotnika, dla dwóch właścicieli. Różnic do naprawy nie było, więc `src` jest bez zmian. Doszło 5 scen i test danych, które tego pilnują.

Uwaga: w high obraz nie łapie 36 z 539 zamian koloru właściciela, w medium 1 z 539. Te przypadki łapie test danych.

## ZMIANY/COMMIT

Commit `2ecb906e21b8c67092c3aa377898044187b7b5d1`, gałąź lokalna `claude-wip/d1-scena-jednostki-komplet`, baza dispatchu `f1354ea4c`. Wszystkie pliki z allowlisty:

- `rust-port/renderer/tests/unit_catalog.rs`: test danych (4 testy, bez GPU).
- `rust-port/renderer/tests/unit_catalog/mod.rs`: lista jednostek w scenach, wspólna dla testu danych i scen.
- `rust-port/renderer/tests/fixtures/unit_catalog/`: dane z weba (`unit_catalog.json`), generator (`gen.ts`, `build.mjs`), README.
- `rust-port/renderer/tests/gpu_web_compare/unit_sets.rs`: sceny, ROI, negatywy.
- `rust-port/renderer/tests/gpu_web_compare.rs`, `tools/web_compare/run.sh`: sceny dopisane na końcu list.
- `tools/web_compare/README.md`: rozdział „Every unit”.
- `.github/workflows/rust-renderer.yml`: lista high (71 scen) i opis.

## NAJPIERW (a), (b), (c)

(a) Tabela 77 wpisów (web z numerem wiersza, port, scena przed i teraz): załącznik `10a-tabela-jednostek.md`. Funkcję weba odczytano ze stosu wywołań uruchomionego kodu, a nie z nazwy. Przed zmianą scenę miało 13 jednostek (12 z `units*` i Galera w `galley`), nie miały jej 62 z units.json i 2 cywilne.

(b) Żadne dwie jednostki nie mają tego samego modelu i żadna nie spada na wspólny model kategorii. `applyCultureOverrides` nic nie dodaje żadnej jednostce z gry. Najbliżej „tylko inna barwa kultury” są rydwany z `decorateChariot` (`units.ts:1397`): mykeński i Shang mają identyczną geometrię i różnią się wyłącznie materiałami. Rydwan egipski i celtycki różnią się od nich kilkoma częściami.

(c) W kadrze 640 x 400 mieści się 16 jednostek (4 x 4 heksy), model ma od 24 do 64 px boku ROI. To wystarcza na zamianę modelu, poza trzema rydwanami, które dostały osobne ROI.

Ustalenie z weba: `buildWlocznikBrazOpus5` i `buildMiecznikBrazOpus5` nadają swojej grupie własne położenie, ale `UnitRenderer.sync` (`units.ts:6095`) je nadpisuje. Na mapie go nie ma i port robi tak samo. Dlatego dane pochodzą z prawdziwego `sync`, a nie z samego `buildUnitModel`.

## KRYTERIA

1. **Sceny.** `unit_set_a` do `unit_set_e`, 14-16 jednostek każda, razem 77 modeli. Medium i high rc 0, progi bez zmian. Lista jednostek pochodzi z `rust-port/engine/data/units.json` (sha256 równe pinowi). Sprawdzone: dopisany wiersz daje czerwony test, usunięcie jednostki ze sceny też.
2. **Test danych.** Dla każdej siatki: liczba wierzchołków i trójkątów, skrót danych wierzchołków, skrót macierzy świata (bity f64), materiał. Dwa kolory właściciela (0 i 1). Strona portu to żeton z `MapUnitRenderer::sync`. Generator uruchomiony ponownie dał identyczny plik.
3. **ROI i negatywy.** 160 ROI: 77 na model, 77 na kolor właściciela, 6 na różnice trzech rydwanów. Wyniki niżej.
4. **Różnice portu.** Brak, w danych i w obrazie. Obejrzałem klatki web i Rust wszystkich pięciu scen (a i d w medium, d przed ostatnim przestawieniem jednostek; b, c, e w high).
5. **Dotychczasowe 66 scen.** Klatki, `map.json` i `scene.json` identyczne bajtowo z bazą `8ba21a0e1` w medium i high (oraz klatki warstwy cienia tam, gdzie scena ma takie ROI).

## POMIAR PRZED

Modelu 64 z 77 żetonów nie oceniała żadna scena. README scen `units_era*` samo podawało, że ich ROI nie łapie pewnie zamiany na podobny model.

## POMIAR PO

MAE / BAD% / SSIM:

| scena | medium, kadr | najsłabsze ROI | high, kadr | najsłabsze ROI |
|---|---|---|---|---|
| unit_set_a | 0.38 / 0.30 / 0.9835 | Wojownik z mieczem i tarczą 0.9254 | 0.57 / 0.07 / 0.9885 | Wojownik#owner 0.9315 |
| unit_set_b | 0.38 / 0.30 / 0.9839 | Hastati#owner 0.9623 | 0.57 / 0.07 / 0.9887 | Piechota induska#owner 0.9432 |
| unit_set_c | 0.38 / 0.29 / 0.9836 | Triari#owner 0.9337 | 0.56 / 0.07 / 0.9887 | Hu Ben Wei#owner 0.9350 |
| unit_set_d | 0.38 / 0.29 / 0.9830 | Oszczepnik#owner 0.9410 | 0.54 / 0.07 / 0.9883 | Łucznik nubijski 0.9249 |
| unit_set_e | 0.21 / 0.20 / 0.9893 | Rydwan sumeryjski#owner 0.9413 | 0.60 / 0.06 / 0.9889 | Konnica#owner 0.9449 |

Negatywy (zmieniony tylko model, tabliczka i pierścień zostają):

| negatyw | przypadki | czerwone medium | czerwone high |
|---|---|---|---|
| brak jednostki | 77 | 77 | 77 |
| inny model tej samej kategorii, każdy z każdym | 677 | 677 | 677 |
| w tym jednostka o innym polu `Kultura` | 620 | 620 | 620 |
| kolor każdego z 7 innych właścicieli | 539 | 538 | 503 |

- Kategorie z jedną jednostką: Falanga i Hastati zamieniane wzajemnie, Osadnik i Robotnik też, Zwiadowca na Wojownika. Galera nie ma innego statku, więc ma tylko brak i kolor.
- Zamiany i kolory mierzone po kilka jednostek naraz. 74 najsłabsze przypadki powtórzone pojedynczo: wynik ten sam, żadne cudze ROI nie czerwienieje.
- Przed dodaniem 6 ROI rydwanów 4 z 677 zamian (mykeński, Shang i egipski) przechodziły w medium na zielono.
- Najwęższy margines zamiany: Rydwan Shang jako mykeński, MAE 9.34 w medium przy progu 8.
- Kolor, którego obraz nie łapie. Medium: Wieża oblężnicza jako pomarańczowa. High: 36 par u 22 jednostek z małą liczbą pikseli barwy, najwięcej Katapulta (4 z 7). Każda jednostka ma w każdej jakości co najmniej 3 z 7 kolorów czerwone.
- Test danych łapie wszystkie 539. Mutacje portu, cofnięte przez kopię pliku: zły kolor w `map_units/token.rs` i zły wpis Rydwanu Shang w `routing.rs`, obie czerwone.

## DECYZJE DO OCENY

- **ROI modelu nie obejmuje tabliczki.** Z tabliczką 6 poprawnych jednostek miało SSIM 0.836-0.900: krawędzie pasków w trzecim rzędzie trafiają w środki pikseli i SwiftShader zaokrągla je inaczej niż lavapipe. Tabliczkę ocenia scena `unit_plates`. Tym samym część modelu pod tabliczką (np. czubki hełmów i broni) ocenia tylko test danych.
- **Ustawienie jednostek w scenach d i e jest dobrane.** Taran w pierwszym rzędzie miał w medium ROI koloru 0.734-0.867 przez jeden rząd pikseli proporca, a Jeździec chiński w innym miejscu 12.5% BAD. Jednostki przestawiono, progi bez zmian. Zmiana rasteryzatora w CI może ruszyć najsłabsze ROI (0.92-0.93).
- **Miejsce ROI koloru i ROI rydwanów wyznacza rysunek portu** (dwa kolory albo dwa modele). Wartości nadal porównuje się z klatką weba.

## TESTY

- fmt --check, clippy -D warnings bez cech i z gpu (1.100.1): rc 0.
- cargo test bez cech: 129 binarek, 858 testów, 0 błędów. Z gpu, --test-threads=1: 1002 testy, 0 błędów, 0 pominięć z braku adaptera. Potem zmieniła się jeszcze jedna pętla w `unit_catalog.rs`: ten test i oba clippy powtórzone, zielone.
- run.sh all medium rc 0 i all high rc 0, po 71 scen. Potem w kodzie testów zmienił się tylko zapis polskich nazw i komentarze: 5 nowych scen powtórzone w obu jakościach, klatki identyczne.
- cargo +1.88 check --all-targets --features gpu: rc 0.
- actionlint: rc 0. check-web-compare-high: 71 scen, 71 w kroku high. git diff --check: czysto.
- bramki-przed-push, szybkie: 0 czerwonych, w tym i18n-kod-en zielona. Wynik ogólny NIEPEŁNY: `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` niesprawdzone (brak node_modules, frontend bez zmian).
- src-tauri i rust-port/client: nieuruchomione, bo `src` bez zmian.
- Czas CI: nowe sceny zajęły lokalnie 50 s w medium i 63 s w high przy obciążonych 4 rdzeniach, razem około 2 minut. Na GitHub niezmierzone.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
