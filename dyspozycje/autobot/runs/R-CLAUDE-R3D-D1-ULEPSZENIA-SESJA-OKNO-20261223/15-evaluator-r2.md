STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

ZMIANY/COMMIT: oceniany 78da761690e50b6bb38e570e440b61f19c985354, baza 4a0c6d4dc1936099598d240fccb171506a699bc1 (merge-base zgodny). Evaluator nie zmienił kodu i nie commitował. Diff: 8 plików, wszystkie w allowliście (w tym 00-dispatch.md); draw.rs, gpu_web_compare.rs, web_compare, engine, client, render_payload.rs, .github i gra/ bez zmian.

## Werdykt
Przebazowanie nie zgubiło ani nie zmieniło zachowania żadnej ze stron. Wszystkie 5 kryteriów jest spełnionych w nowym pomiarze. Brak ustaleń do naprawy.

## Rozwiązanie konfliktu
- `git range-diff` rundy 1 (15998fa0..94131b7c) z rundą 2: commit testu z obrony i pierwszy dispatch bez różnic. W commicie głównym różni się lista importów (doszły `HIGHLIGHT_LABEL`, `ROUTE_LABEL` działu D2) i kontekst obok wstawek. Czwarty commit to sam dopisek dispatchu.
- Kod D2 w scene.rs względem bazy: temat usuwa tylko wiersze importów i komentarzy, które zastępuje nowymi. Pola `gliding`, `order`, `spent_hover` i ich użycie bez zmian.
- Kolejność w `refresh`: nowa klatka, reguły obiektów, zaznaczenie, plan marszu i `spent_hover`, jakość, etykiety. Reguły są więc aktualne przed krokami D2, a kroki D2 nie zależą od reguł.
- Lista testów okna: baza 110 passed, po temacie 117 passed. Różnica to dokładnie 7 testów tego tematu; żaden test bazy nie zniknął.

## Mutacje (moduł gpu3d okna, pliki przywrócone z kopii)
| Mutacja | Wynik |
|---|---|
| usunięte `sync_map_object_rules` w `refresh` | 1 czerwony: `window_refresh_reads_the_map_object_rules_again` |
| odpięte partie w `object_batches_with_units` | 5 czerwonych, w tym test kryterium 1 |
| pusty `covering_improvement` w `FrameInputs` | 1 czerwony: `window_scene_keeps_covering_improvement_of_the_frame` |
| D2: `spent_hover` zawsze `None` | 1 czerwony: `cancelled_march_draws_no_route_until_the_cursor_enters_another_hex` |
| D2: `gliding` zawsze `false` | 2 czerwone testy ruchu w runtime.rs |

Pierwsza wersja mutacji odpięcia nie skompilowała się z mojej winy; wynik w tabeli pochodzi z poprawionej.

## Kryteria końca
1. SPEŁNIONE. Test przechodzi przez SessionScene / `object_batches_with_units` i czerwienieje po odpięciu.
2. SPEŁNIONE. Testy mgły, kolejności, zakresu jednostek i zoomu przechodzą na nowej bazie. Zgodność z pinem weba oceniona w rundzie 1; kod tej części jest ten sam, więc nie porównywałem jej z webem ponownie.
3. SPEŁNIONE. Zbiór dociera do MapScene heks po heksie. Reguły ukrywania brył bez zmian; wskazówki dla D3 są w raporcie 10-operator-r1.md.
4. SPEŁNIONE. Test braku przebudowy przechodzi. Pomiar niżej.
5. SPEŁNIONE. 48 z 48 klatek Rust (24 sceny, medium i high) z nowej bazy i z ocenianego commita identyczne bajtowo (cmp). Nowa baza ma 24 sceny zamiast 17.

## Koszt, 168x120, release, mediana z 5, maszyna współdzielona, 3121 partii
| Krok | Mediana |
|---|---|
| from_dto | 0,8 ms |
| Pierwsza synchronizacja | 392 ms |
| Klatka bez zmian | 1,1 ms |
| Zmiana jednego heksa | 2,5 ms |
| Pełny sync_snapshot (dla porównania) | 524 ms |
| Eksport partii po zmianie | 19,0 ms |
| Kopia buforowanej listy | 15,7 ms |

TESTY:
- Okno, src-tauri `cargo test --features gpu3d --lib` bez filtra: 117 passed, 0 failed, 1 ignored. Baza: 110 passed, 0 failed, 1 ignored.
- Okno, clippy `--features gpu3d --all-targets`: rc=0, jedno ostrzeżenie `incompatible_msrv` w rust-port/engine/src/bridge.rs:34 (poza zakresem według dispatchu). Z `-D warnings` i wyłączonym tylko tym lintem: rc=0. fmt --check: czysto.
- Renderer bez cech: 815 passed, 0 failed, 2 ignored. Z gpu: 929 passed, 0 failed, 4 ignored. clippy -D warnings (oba) i fmt --check: czysto.
- web_compare run.sh all medium: rc=0, 24 sceny. high: rc=1, poza progami wyłącznie `animals` (ROI animal@10,8, SSIM 0,8597; znany artefakt).
- rust-port/client: 94 passed, 0 failed.
- git diff --check: czysto.

## Uwagi (bez poprawki w tym temacie)
- Luki silnika z raportu operatora (złoża z pola `nakladka`, epoka gracza) pozostają poza allowlistą.
- Kopia listy partii przy każdym jej złożeniu to kandydat do osobnego tematu wydajności.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
