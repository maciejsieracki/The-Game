# Evaluator, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224 (poz. 37, 46, 38)
GOAL: Wzgórza z tarasami oraz tabliczki jednostek wyglądają w porcie tak jak w webie, a sceny web_compare podają obu stronom ten sam stan mapy.

## Wynik

Sześć kryteriów końca spełnionych. Pomiary Operatora odtworzyłem we własnym worktree i zgadzają się co do ostatniej podanej cyfry. Nie ma wady, którą Obrona musi naprawić. Zostają dwie nieblokujące uwagi o nieaktualnych komentarzach.

Niezależnie nie mierzyłem jednego: kosztu klatki (kryterium 5).

## ZMIANY/COMMIT

Oceniany commit: `9bf0d472d3c3aa6d6669e08c303bec82f40c2470`. Przeczytałem cały diff względem bazy `e13290137`: 9 plików, wszystkie z allowlisty, `gra/`, `src-tauri`, engine, view-model i client bez zmian. Progi i kamery starych scen bez zmian, stare wpisy list nieprzestawione, nowe sceny na końcu. Evaluator nie zmienił kodu.

## Kryteria

**1. Przyczyna i trójkąty: spełnione.**
- Web w pinie: `scene.ts:2469-2470` pomija garb przy warstwie `tarasy`, `main.ts:16883-16886` chowa go po budowie, a `spawnImprovementMesh` dokłada własne wzgórze i tarasy. Port robi to samo (`src/terrain/mod.rs:574`).
- Pole `terasy` nie występuje w `gra/src` (git grep, 0 trafień), więc błąd był w `map.json` z testu.
- Liczba trójkątów jest równa we wszystkich 56 scenach w medium i high: 22 498 w `terrain` i `general_ring_far`, 999 342 w `large`.
- Mutacja (garb zostaje w `terrain/mod.rs`) daje FAIL w `terrain`, `large`, `general_ring_far` i `terraces`: 22 822 wobec 22 498, 1 056 826 wobec 999 342, w `terraces` 22 822 wobec 22 278.
- Zgodność nie wynika z wyłączenia tarasów. Przeciwnie: commit usuwa takie wyłączenie z czterech scen D1-4+33+34+35.

**2. Dowód obrazowy: spełnione.** Scena `terraces` przechodzi w obu jakościach (najsłabszy ROI: SSIM 0.9941 medium, 0.9797 high). Obejrzałem klatki high obu stron: tarasy, ich wzgórza i gołe wzgórza wyglądają tak samo.

| negatyw | medium | high |
|---|---|---|
| garb pod 15,9 | FAIL 0.6728 | FAIL 0.6926 |
| garb pod 16,8 | FAIL 0.6801 | FAIL 0.7009 |
| garb pod 17,9 | przechodzi | przechodzi |
| brak tarasów 15,9 / 16,8 / 17,9 | FAIL 0.4836 / 0.5095 / 0.5148 | FAIL 0.4929 / 0.5242 / 0.5223 |
| brak wzgórza 16,9 / 15,8 | FAIL 0.5111 / 0.6271 | FAIL 0.5220 / 0.6420 |

Luka przy 17,9 jest zgłoszona w raporcie i README. Kryterium jej nie narusza, bo negatyw łapią dwa pozostałe ROI, a garb pochodzący z mapy łapie liczba trójkątów.

**3. Tabliczka: spełnione.** Materiał w webie potwierdzony (`unitStatPlate.ts:379-393`). Własny odczyt sRGB, medium, piksele wybrane przeze mnie:

| część | web | port bez światła | port PO |
|---|---|---|---|
| puste koryto | 18,22,18 | 7,11,9 | 18,22,19 |
| pole mocy | 16,23,21 | 4,12,12 | 16,24,21 |
| pasek ruchu | 98,169,233 | 96,168,232 | 98,169,233 |
| pasek HP | 213,77,63 | 212,75,60 | 213,77,63 |
| złota kreska | 213,176,92 | 212,175,90 | 213,176,92 |

- W high wszystkie części różnią się o najwyżej 1, poza pikselem przy krawędzi cyfry w polu mocy (do 2).
- `WEB_COMPARE_UNLIT_PLATES=1` daje FAIL w 3 ROI medium i 4 ROI high. Brak ramki (`power@12,11`) daje SSIM 0.02.
- Po przywróceniu starego `plates.rs` czerwienieją dokładnie 2 testy `gpu_sprites`, w tym `every_part_carries_the_light_of_the_scene`.

**4. Zmienione klatki: spełnione.** Bazę `e13290137` uruchomiłem sam w obu jakościach i porównałem pliki bajt po bajcie: 25 z 54 scen zmienionych, 29 identycznych, w medium i w high. Wszystkie wartości MAE i SSIM z tabeli Operatora oraz lista ROI, które straciły (9 w medium, 6 w high), zgadzają się w całości.

Operator podał przyczynę pogorszenia `plate:104` w `labels_max` jako prawdopodobną. Sprawdziłem to na pikselach medium. W klatce zmieniło się 12 pikseli tabliczek. Dziewięć pikseli pasków (101, 102, 103) było o 1-2 poziomy ciemniejszych od weba, a teraz są równe webowi. Odstają tylko 3 piksele tła z teksturą w `plate:104` (o 1-4 poziomy). Światło jest więc policzone dobrze także z tej odległości, a reszta to próbkowanie pomniejszonej tekstury. To uzasadnione wyjaśnienie, nie wada.

**5. Okno, bitwa, koszt: spełnione, koszt według Operatora.** `src-tauri` gpu3d `--lib`: 261 zdanych, 0 niezdanych, 7 pominiętych. Tabliczki mapy idą do okna przez `unit_plate_batches` (`src-tauri/src/gpu3d/scene.rs:1160`). Moduł bitwy w porcie (`src/gpu/battle.rs`) nie korzysta z `plates.rs`, więc zmiana go nie dotyka. Kosztu klatki sam nie mierzyłem. Z kodu: model oświetlenia wybiera gałąź w tym samym shaderze, a partii nie przybywa; dochodzą tylko normalne kwadratów.

**6. README, yml, liczby: spełnione.** 56 scen w `SCENES`, w liście high, w yml i README. Skryptem sprawdziłem, czy w README została stara wartość klatki lub ROI, które się zmieniły: brak trafień.

## TESTY

| bramka | wynik |
|---|---|
| fmt, clippy bez cech i z gpu, `cargo +1.88 check --features gpu` | rc 0 |
| `cargo test` bez cech | 847 zdanych, 0 niezdanych, 2 pominięte |
| `cargo test --features gpu --test-threads=1` | 989 zdanych, 0 niezdanych, 3 pominięte, bez `SKIPPED` |
| `run.sh all` medium i high | rc 0, 56 scen, `webOnly` 0 |
| `run.sh all` na bazie, medium i high | rc 0, 54 sceny |
| stare negatywy `DROP_OBJECT` (`roads`, `herd_oasis`, `relief_objects`, `units`, `galley`) | FAIL z ROI w obu jakościach |
| `check-reference.sh` | OK |
| `src-tauri` gpu3d: clippy `--all-targets`, test `--lib` | rc 0; 261 / 0 / 7 |
| `rust-port/client` | 293 zdane, 0 niezdanych |
| `bramki-przed-push.mjs` | 6 szybkich zielonych; długich i tylko-CI skrypt nie uruchamia |
| `git diff --check` | czysto |

## Uwagi nieblokujące

1. `rust-port/renderer/src/units/overlay/mod.rs:208`: komentarz `flat_material` nadal mówi „unlit plate”, choć po tym temacie materiał dostaje światło sceny. Można dopisać „plus the specular light of the scene, see `gpu/plates.rs`”. Plik jest w allowliście.
2. `rust-port/renderer/src/gpu.rs:30`: „tilted unlit meshes like the web” jest tak samo nieaktualne, ale plik leży poza allowlistą. Do poprawienia przy okazji innego tematu.

Potwierdzam też uwagę Operatora: po scaleniu D1-51 (kolory jednostek) scenę `unit_plates` trzeba zmierzyć ponownie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
