# EVALUATOR r1: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną
ZMIANY/COMMIT: oceniany 82aa2b4106a894b970c826b6015b591702ba3462; kodu nie zmieniałem
TESTY: wszystkie bramki rc=0, szczegóły niżej; dodatkowy test obozu oblężenia pokazuje wadę
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
```

Praca jest dobra i liczby Operatora się powtarzają. FAIL wynika z jednego braku: ta sama wada flag cienia została w modelach obozu oblężenia, a kryterium 3 każe sprawdzić inne modele.

## Ustalenia

1. **Obóz oblężenia ma tę samą wadę co cuda** (`rust-port/renderer/src/gpu/siege_cache.rs:68-70`, brak wiersza w `src/gpu/effects.rs`, `WEB_SHADOW_FLAGS`).
   - Web: `siegeCampModels.ts` ustawia tylko `castShadow`, i to na części siatek. `receiveShadow` nie występuje w pliku ani razu; hełm i włócznia (`:28-33`) oraz dach wieży (`:87-89`) nie mają żadnej flagi. `siegeMarker.ts` nie scala modeli i flag nie ustawia.
   - Port: etykieta `siege:<id>` nie pasuje do żadnego wiersza tabeli, więc partia rzuca i przyjmuje cień.
   - Pomiar (jeden obóz z taranem): flagi węzłów z modelu to 13 siatek tylko rzucających i 15 bez flag, w tym tarcza i pierścień. Partie portu: 26 rzuca i przyjmuje, 2 (tarcza i pierścień) nic.
   - Skutek w oknie gry przy high: części obozu są przyciemniane cieniem, którego web na nich nie rysuje, a hełmy, włócznie i dach wieży rzucają cień, którego web nie ma.
   - Audyt Operatora objął 16 scen web_compare. Żadna nie zawiera oblężenia, a raport i README tego nie mówią.
   - Oczekiwana poprawka: wiersz `node_row("siege:", …)` i `tag_node_shadow` na partiach w `siege_cache.rs` (flagi węzłów już są w modelu, `models/misc/siege.rs`), test flag czerwieniejący po cofnięciu, dopisek w README. Porównać z resztą prefiksów etykiet spoza tabeli i wypisać wynik.

## Kryteria końca

| kryterium | wynik | dowód własny |
|---|---|---|
| 1. ROI cieni miast i jednostek | spełnione | ROI z rzutu trójkątów wzdłuż słońca, nie z obrazu; 9 ROI miast i 16 jednostek, wyniki w README, SCENES bez zmian |
| 2. negatywy | spełnione dla miast, dla jednostek z zastrzeżeniem | tabela niżej |
| 3. pasy na cudach | pasy usunięte, przegląd innych modeli niepełny | ustalenie 1 |
| 4. borders w medium | spełnione | SSIM 0,9028; 10 z 323 pikseli różnych, 9 to zamiana dwóch odcieni łąki, 1 na krawędzi wstęgi |
| 5. test po cofnięciu, brak regresji | spełnione | oba testy czerwienieją; 31 scen high i 35 scen medium PASS |

**Negatywy w high, progi bez zmian:**

| wariant portu | wynik | zakres |
|---|---|---|
| z cieniem, 9 ROI miast | PASS 9 z 9 | SSIM od 0,9512 |
| bez cieni | FAIL 9 z 9 | SSIM do 0,2108, MAE od 23,25 |
| przesunięcie 0,2, cztery kierunki | FAIL 36 z 36 | SSIM do 0,8766 |
| przesunięcie 0,1, cztery kierunki | FAIL 36 z 36 | trzy przypadki tylko na MAE (SSIM 0,9242, 0,9124, 0,9062) |
| jednostki rzucają cień | FAIL 16 z 16 | MAE od 19,58, SSIM do 0,2579 |

**Dwie sprawy, które Operator podał do oceny:**

- **Warstwa cienia zamiast zwykłej klatki: uznaję.** Progi i metryki są te same, każda strona liczy warstwę z własnych klatek, a ROI miasta bez cienia w webie jest odrzucane.
- **Jednostki: uznaję odwrotny negatyw.** W pinie jednostki nie ustawiają `castShadow`, więc brak ani przesunięcie ich cienia nie może wystąpić. Dosłowne brzmienie kryterium 2 jest dla nich niewykonalne. Te ROI nie dowodzą zgodności cienia, pilnują tylko, żeby go nie było.

**Pasy na cudach.** Flagi w pinie potwierdzone: `box` obie, `cyl` i `cone` tylko rzucają, arena tylko przyjmuje. Parametrów cienia diff nie zmienia.

| wonder@10,10, high | PRZED (źródła z bazy) | PO |
|---|---|---|
| roquepertuse | 3,14 / 0,9491 | 0,68 / 0,9847 |
| osada_aschaffenburg | 1,52 / 0,9808 | 0,51 / 0,9869 |

Płaska łatka 25 × 10 na osadzie (kanał R): web 138, PRZED 128-136, PO 138. Na powiększeniu obu cudów pasów PO nie widać, obraz zgodny z webem.

**Wydma.** Web tylko rzuca cień (`mapRenderStyle.ts:1935`) i przy jednej siatce nie jest scalana (próg 7, `scene.ts:1474`). Poprawka jest zgodna z pinem.

## TESTY

| bramka | wynik |
|---|---|
| zakres diffu względem 1f3686a8 | 13 plików, wszystkie z allowlisty (12 zmian i dispatch) |
| run.sh high, lista z rust-renderer.yml | rc=0, 31 scen |
| run.sh all, medium | rc=0, 35 scen |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 829 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 951 passed, 0 failed, 4 ignored, bez SKIPPED |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo fmt --check, git diff --check, actionlint | rc=0 |
| src-tauri: cargo test --features gpu3d --lib | rc=0, 149 passed, 0 failed, 1 ignored |
| DROP_OBJECT high, 10 scen miast, jednostek i cudów | FAIL w każdej, zgodnie z oczekiwaniem |
| cofnięcie flag cudów | `wonder_batches_keep_the_flags_of_each_web_mesh` FAILED |
| cofnięcie wiersza wydmy | `desert_batches_keep_the_web_flags` i `flag_table_matches_web_pin` FAILED |

## Czego nie powtarzałem

- Eksperymentów Operatora ze zmienionym webem: `receiveShadow` włączone dla `cyl` i `cone`, współczynnik 1,0 zamiast 1,008 w borders, borders na llvmpipe bez MSAA, podział pasów na samozacienienie i resztę.
- Identyczności bajt w bajt klatek medium PRZED i PO oraz metryk PRZED dla scen innych niż cztery `wonders*`, `large` i `cities`.
- DROP_OBJECT w pozostałych scenach i w medium.

Worktree oceny, `.target` i pliki robocze Evaluatora usunięte.
