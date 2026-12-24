# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web.
ZMIANY/COMMIT: 83dae2ad99a08764ca6a6fa3929f33207f628d49. FC nie zmieniał kodu i nie commitował.

## Zarzuty
Brak zarzutów, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Zakres
- `git merge-base 156acd9a 83dae2ad` = 156acd9a (commit dispatchu, bezpośrednio na bazie 251fc254). Jeden commit.
- 7 plików: `rust-port/renderer/src/{decor/placement/mod.rs, decor/placement/sync.rs, gpu.rs, gpu/object_cache.rs, view/frame.rs}`, `rust-port/renderer/tests/view_frame_decor.rs`, `src-tauri/src/gpu3d/scene.rs`. Wszystkie w allowliście. Bez zmian w gra/, engine, web_compare, .github i render_payload.rs.
- `git diff --check`: czysto.

## Kryteria końca
Pomiary na świeżym worktree stanu 83dae2ad.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Partie lasu, dżungli, wydm lub oazy i cudu w `object_batches_with_units`; test czerwienieje po usunięciu każdego podpięcia | `cargo test --features gpu3d --lib`: 138 ok, 0 błędów. Mutacje, każda osobno, `cargo test --features gpu3d --lib gpu3d::scene`: bez `cache.forest` 6 czerwonych testów, bez `cache.desert` 3, bez partii cudów 5, bez `sync_decor` 7. Las z dżunglą oraz wydmy z oazą mają po jednym wspólnym podpięciu. Test pikselowy okna (zmienione piksele przy heksie): las 1354, cud 613, dżungla 2987, wydma 450, oaza 679 | spełnione |
| 2. Mgła, zoom LOD, kolejność, ukrywanie pod miastami i cudami jak w webie; zakres jednostek | Porównanie z pinem: `scene.ts:3164-3216`, `:3305-3330`, `:3381-3389`, `:3507-3513`, `zoomLod.ts` (`styledDecor` true na poziomach 0-1, false na 2-4), `main.ts:4311-4317`, `:14554-14562`, `:16209-16212`. Wydmy i oazy w stylu roblox to `styledOverlays`, więc próg `styledDecor` jest właściwy. Mutacje czerwone: filtr LOD, ukrywanie pod miastem i cudem, ukrywanie pod jednostką, przyciemnienie lasu, przyciemnienie pustyni, mgła cudów. Kolejność i zakres jednostek (na wszystkich 5 poziomach LOD) sprawdzają asercje zielonych testów `window_draws_jungle_dunes_and_oases_of_the_frame` i `window_decor_follows_fog_and_zoom_lod`; kolejności osobno nie mutowałem | spełnione |
| 3. Wycinka lasu i zbudowany cud widoczne po odświeżeniu | `window_refresh_shows_a_cleared_forest_and_a_built_wonder` zielony; przechodzi przez `SessionScene::refresh`. Mutacje: bez ukrycia wyciętego heksu, nieodświeżany bufor lasu i nieodświeżany bufor cudów, każda czerwona | spełnione |
| 4. Bez przebudowy co klatkę; koszt na 168x120 | `window_decor_is_not_rebuilt_without_a_change` zielony; mutacje „zawsze przebuduj" (las, cuda) czerwone. Koszt niżej | spełnione |
| 5. Klatki web_compare PRZED i PO identyczne; testy D2 i D1-22 bez regresji | 27 scen x medium i high, stan 156acd9a wobec 83dae2ad: `diff -rq` bez różnic, 54/54. Cały zestaw gpu3d zielony, w tym `new_game_move_end_turn_frames` | spełnione |

**Kryterium, którego nie mogłem zmierzyć: 6** (raport wymienia elementy rysowane przez web, a nie przez okno). Dotyczy treści raportu Operatora, a tego katalogu FC nie czyta. Zamiast tego przejrzałem `scene.add` w pinie i listę partii okna. W `object_batches_with_units` nie ma: obozów barbarzyńców (brak pola w DTO), znacznika trwającego wyrębu (`clearingMeshes`), podglądów ulepszenia i miasta (`ghostGroup`, `ghostCityGroup`), szlaków handlowych, zasięgów kultury i religii, pól robotników, warstwy pól pod kopalnię. To przegląd kodu, nie pomiar i nie pełny spis. Mikrodekor łąk nie jest brakiem: w pinie `DEKOR_ENABLED = false`.

### Koszt, mapa 168x120, wszystko widoczne, 1332 lasy
Mediany z 7 prób, dwa przebiegi, `--release`, maszyna obciążona innymi tematami.

| Operacja | Przebieg 1 | Przebieg 2 |
|---|---|---|
| dekor: pierwsza synchronizacja | 21,8 ms | 18,3 ms |
| dekor: klatka bez zmian | 0,07 ms | 0,07 ms |
| dekor: zmiana jednego heksa | 0,63 ms | 0,47 ms |
| złożenie listy: pierwszy eksport | 26,9 ms | 19,0 ms |
| złożenie listy: bez zmian | 22,3 ms | 16,8 ms |
| złożenie listy: bez zmian, bez lasu i pustyni | 21,0 ms | 15,5 ms |
| złożenie listy: po zmianie jednego heksa | 21,7 ms | 16,3 ms |

Las i pustynia dokładają ok. 1,3 ms do złożenia listy. Reszta kosztu nie pochodzi z nich; kopia listy to D1-26, poza zakresem.

TESTY:
- Renderer: fmt 0; clippy `-D warnings` bez cech i z gpu 0; `cargo test --all-targets` 821 ok, 0 błędów, 2 ignorowane; z gpu 937 ok, 0 błędów, 4 ignorowane.
- `run.sh all` medium: exit 0, 27/27 scen w progach.
- `run.sh all` high: exit 1, 26/27. Nie mieści się tylko `animals` (ROI animal@10,8, SSIM 0,8597).
- Okno: fmt 0; test 138 ok, 0 błędów, 2 ignorowane (pomiary); clippy z gpu3d exit 0, jedyne ostrzeżenie to `incompatible_msrv` w `engine/src/bridge.rs:34`, dozwolone w dispatchu.
- Mutacje: 15 z 15 czerwonych, żadna przez błąd kompilacji.

## Uwagi (nie wymagają poprawki przed integracją)
1. `animals` w high nie przechodzi tak samo na bazie: klatka Rust jest identyczna bajtowo. CI celowo wyłącza tę scenę z kroku high (`rust-renderer.yml:413-418`). To nie jest skutek tego tematu.
2. Kryterium 6 orkiestrator powinien potwierdzić w raporcie Operatora przy integracji.
3. Test pustyni używa DTO zmienionego w teście, bo sesja silnika nie zna pustyni (komentarz przy `show_dto`). Ścieżka od DTO do listy okna jest sprawdzona, ale wydm i oaz z prawdziwej sesji silnika nic jeszcze nie potwierdza.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC, `.target` i pliki robocze `fc-*` usunięte.
