# FINAL CONTROL, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

## ZMIANY/COMMIT
Oceniany stan: 78da761690e50b6bb38e570e440b61f19c985354 (świeży, odłączony worktree, usunięty po pracy). Final Control nie zmienił kodu i nie commitował.
- Merge-base z bazą: 4a0c6d4dc1936099598d240fccb171506a699bc1, zgodnie z dopiskiem rundy 2.
- Zakres: 8 plików, wszystkie na allowliście (dispatch, 5 plików rust-port/renderer/src, tests/view_frame_objects.rs, src-tauri/src/gpu3d/scene.rs). Bez zmian w gra/, engine, web_compare, .github, gpu/draw.rs, gpu_web_compare.rs i render_payload.rs. `git diff --check` czysty.

## ZARZUTY
Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## KONFLIKT PO PRZEBAZOWANIU
- `git range-diff` rundy 1 i 2: commity 1 i 3 identyczne. W commicie 2 różni się tylko lista importów (dodane HIGHLIGHT_LABEL i ROUTE_LABEL z bazy) oraz kontekst wokół pól i konstruktora.
- Strona D2 jest cała: diff względem bazy nie usuwa kodu gliding, order, spent_hover, najechania ani trasy.
- Strona tematu jest cała: map_object_cache oraz sync_map_object_rules w load i w refresh (po on_state_changed, przed sync_selection).
- Lista testów okna: wszystkie testy bazy są obecne na HEAD, doszło dokładnie 7 testów window_*.

## KRYTERIA KOŃCA
1. Spełnione. Test przechodzi przez SessionScene::object_batches_with_units na stanie silnika wczytanym z zapisu. Mutacja odcinająca warstwę od listy okna: 5 testów czerwonych. Mutacja usuwająca sync_map_object_rules z refresh: czerwony window_refresh_reads_the_map_object_rules_again.
2. Spełnione. Testy mgły, kolejności, LOD i zakresu indeksów jednostek są zielone. W pinie webowym potwierdzone wyrywkowo: refreshFog (main.ts:13486-13512), overlayDepositEra = player.era (:14037), showResourceDepositOverlay = true (:15423); applyZoomLodDecor (scene.ts:3431-3508) nie wymienia ulepszeń, złóż ani wiosek.
3. Spełnione. Test porównuje covering_improvement z klatki silnika z MapScene heks po heksie. Reguły ukrywania brył nie są zmienione; D3-HIDE-DECOR-ULEPSZENIA ma do dyspozycji MapScene::covering_improvement().
4. Spełnione. Test potwierdza brak przebudowy po 5 cyklach refresh + najechanie + zoom. Pomiar release, mapa 168x120, 2880 heksów z obiektami, mediana z 5: pierwsza synchronizacja 396 ms, klatka bez zmian 1,0 ms, zmiana jednego heksu 2,4 ms, eksport 3121 partii 19,1 ms, kopia z pamięci podręcznej 15,8 ms. Maszyna była współdzielona, czasy są orientacyjne.
5. Spełnione. Klatki Rust na bazie i na HEAD porównane przez cmp: 24 sceny medium i 24 sceny high, 48/48 identycznych bajtowo.

## TESTY
| Bramka | Wynik |
|---|---|
| renderer cargo test bez cech | 815 zaliczonych, 0 błędów, 2 pominięte (ignored) |
| renderer cargo test z gpu | 929 zaliczonych, 0 błędów, 4 pominięte (ignored) |
| renderer clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| renderer i src-tauri fmt --check | rc=0, rc=0 |
| okno: cargo test --features gpu3d --lib, HEAD | 117 zaliczonych, 0 błędów, 1 pominięty (ignored) |
| okno: to samo na bazie | 110 zaliczonych, 0 błędów, 1 pominięty (ignored) |
| okno: clippy z gpu3d -D warnings | rc=101 na HEAD i na bazie, ten sam jedyny błąd |
| okno: clippy z gpu3d, z wyłączonym incompatible_msrv | bez błędów |
| run.sh all medium | rc=0 |
| run.sh all high | rc=1, wyłącznie animals (ROI animal@10,8 SSIM 0,8597) |

## UWAGI (bez poprawki przed integracją)
1. Clippy okna nie przechodzi przez incompatible_msrv w rust-port/engine/src/bridge.rs:34. Błąd jest na bazie i dispatch wyłącza go z zakresu.
2. Scena animals w high to znany artefakt wskazany w dispatchu; klatka Rust jest identyczna z bazą.
3. Każde złożenie listy obiektów kopiuje partie z pamięci podręcznej (15,8 ms przy 3121 partiach). To kopia, nie przebudowa, więc nie łamie kryterium 4, ale na gęstej mapie jest odczuwalna; nadaje się na osobny temat.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: katalog .target, katalog web i worktree Final Control usunięte. Logi pomiarów: /tmp/claude-0/s/218333677448/scratchpad/tmp-ulepszenia/fc2-logs. Aplikacji Tauri nie uruchamiano.
