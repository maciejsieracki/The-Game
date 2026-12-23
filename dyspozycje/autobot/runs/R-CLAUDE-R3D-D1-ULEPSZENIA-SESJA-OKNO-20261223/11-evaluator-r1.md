STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

ZMIANY/COMMIT: oceniany 76f8686349d93616c7a9b5ffca2581b8460cbcc7; Evaluator nie zmienił kodu i nie commitował. Diff względem bazy 15998fa0: 8 plików, wszystkie w allowliście (w tym 00-dispatch.md). draw.rs, gpu_web_compare.rs, web_compare, engine, client, render_payload.rs, .github i gra/ bez zmian.

## Werdykt
Kod działa zgodnie z webem i wszystkie 5 kryteriów jest spełnionych w moim pomiarze. Jest jedna luka testowa w podpięciu dodanym w tym temacie: usunięcie odświeżania reguł w `SessionScene::refresh` nie czerwieni żadnego testu. Do uzupełnienia przed Final Control.

## Ustalenia do naprawy
1. src-tauri/src/gpu3d/scene.rs:658. Wywołanie `self.sync_map_object_rules()?` w `refresh` nie jest pokryte testem. Po jego usunięciu pełny zestaw okna daje 104 passed, 0 failed (z istniejących testów). Skutek takiej regresji: po zmianie stanu w trakcie sesji okno używałoby reguł z chwili wczytania, np. ikona złoża zostałaby obok kopalni, która ma ją chować. Dziś silnik nie buduje ulepszeń w sesji (D6-21 w toku), więc nikt by tego nie zauważył aż do D6-21.
   Oczekiwana poprawka: test okna. Po `load` ustawić na `scene.client.scene_mut()` nieaktualne reguły (pusty `deposit_overlay_suppressed`), sprawdzić, że `object_batches` zawiera złoże na heksie `at.mine`, wywołać `scene.refresh()`, sprawdzić powrót reguł silnika i brak tego złoża. Sprawdziłem taki test próbnie: przechodzi na 76f86863 i czerwienieje po usunięciu linii 658.

## Kryteria końca (pomiar własny)
1. SPEŁNIONE. Odpięcie partii w `object_batches_with_units` czerwieni 4 testy okna. Operator podaje 5 z 6; różnica wynika z postaci mutacji, moja zostawiała licznik eksportów. Na zapisanych klatkach okna widać wioskę na jej heksie; ulepszenie i złoże są małe, ich obecność potwierdza porównanie pikseli: 124 / 132 / 865 zmienionych (ulepszenie / złoże / wioska).
2. SPEŁNIONE. Mgła zgodna z main.ts:3284-3329 i 3430-3443; pominięcie przygaszania czerwieni test okna. W pinie żadna ścieżka zoomu nie dotyka tych trzech grup. Zakres jednostek jest porównany z `unit_object_batches`. Kolejność wewnątrz bloku inna niż w webie (ulepszenia przed złożami); materiały tych modeli nie są przezroczyste, więc nie uznaję tego za wadę.
3. SPEŁNIONE. Zubożenie zbioru `covering_improvement` w `FrameInputs` czerwieni test. Reguły ukrywania brył nie zostały zmienione, wskazówki dla D3 są w raporcie operatora i zgadzają się z main.ts:16877-16946.
4. SPEŁNIONE. Wymuszenie ponownego eksportu partii czerwieni test. Pomiar niżej.
5. SPEŁNIONE. 34 z 34 klatek Rust (17 scen, medium i high) z bazy 95d3a085 i z 76f86863 identyczne bajtowo (cmp).

## Reguły z silnika
Porównane z pinem: visibleZloze, hexSuppressesDepositOverlay, preservesHillRelief i isLamaDepositVisibleForCiv są wołane z silnika, bez kopii w oknie. Uwagi operatora 2 i 3 potwierdzone w kodzie: `terrain_labels` (render_frame.rs) daje tylko nakładki `brak` i `las`, a `owner_era_facts` zwraca epokę startu. Obie luki leżą w silniku, poza allowlistą.

## Koszt, 168x120, release, mediana z 5, maszyna współdzielona
| Krok | Evaluator | Operator |
|---|---|---|
| Pierwsza synchronizacja | 380 ms | 582 / 447 ms |
| Klatka bez zmian | 1,0 ms | 1,6 / 1,0 ms |
| Zmiana jednego heksa | 2,3 ms | 3,0 ms |
| Pełny sync_snapshot | 470 ms | 702 / 547 ms |
| Eksport partii po zmianie | 18,8 ms | 24,6 ms |
| Kopia buforowanej listy | 15,2 ms | 18,6 ms |

Kopia listy zachodzi też przy najechaniu na nowy heks. To przypadek skrajny (3121 partii); uwaga dla D1-19, nie wada tego tematu.

TESTY:
- Okno, src-tauri --features gpu3d --lib bez filtra: 104 passed, 0 failed, 1 ignored. clippy rc=0, fmt czysto.
- Renderer bez cech: 812 passed, 0 failed, 2 ignored. Z gpu: 923 passed, 0 failed, 4 ignored, 0 pominiętych z braku GPU. clippy -D warnings (oba) i fmt czysto.
- web_compare medium: rc=0, 17 scen. high: rc=1, poza progami wyłącznie `animals` (znany artefakt).
- rust-port/client: rc=0. git diff --check: czysto.
- Mutacje: 5; czerwone 4 (odpięcie, covering_improvement, mgła, bufor partii), przeżyła 1 (reguły w `refresh`, ustalenie 1).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1, sam test), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
