STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223
GOAL: Ulepszenia, złoża i wioski z DTO sesji są rysowane w oknie map3d jak w webie, a covering_improvement działa z danych sesji.

## Orzeczenia
1. ODDAL (naprawione w tej rundzie). Zarzut był słuszny, a poprawka jest w stanie końcowym: test `window_refresh_reads_the_map_object_rules_again` (src-tauri/src/gpu3d/scene.rs:2783). Zmierzone ponownie: pełny zestaw okna 105 passed, 0 failed, 1 ignored; po usunięciu linii 658: 104 passed, 1 failed, czerwony tylko ten test (scene.rs:2804, "rules of the engine"). Test robi to, czego żądał zarzut: nieaktualne reguły, widoczne złoże na `at.mine`, `refresh()`, reguły silnika i brak złoża. Commit 94131b7c zmienia tylko kod testów (32 linie dodane).

ZMIANY/COMMIT: 94131b7cbb40df2c058da8aa24f0e4b0fa49d080 (76f86863 + 94131b7c na dispatchu 95d3a085). Merge-base = 15998fa0c186ecb56f5eb542b6bc06bce2c51357. 8 plików, wszystkie w allowliście: rust-port/renderer/src (bez gpu/draw.rs), nowy test renderera, src-tauri/src/gpu3d/scene.rs, katalog runu. gra/, engine i .github bez zmian. `git diff --check` czysty. Final Control nie zmienia kodu.

## Kryteria końca
1. Spełnione. Test okna przechodzi przez SessionScene / object_batches_with_units. Po wycięciu partii obiektów z listy okna czerwienieje 5 testów okna, w tym `window_draws_improvements_deposits_and_villages_of_the_session`.
2. Spełnione. Test mgły (przygaszenie, ukrycie, powrót), kolejności, zakresu jednostek i zoomu przechodzi. W pinie web `scene.ts:3431-3508` nie dotyka grup ulepszeń, złóż ani wiosek; bramki złóż (`main.ts:3113-3121`, `:3199-3225`, `:14037`) odpowiadają regułom w scene.rs.
3. Spełnione. Test porównuje zbiór `covering_improvement` w MapScene z DTO heks po heksie. Reguły ukrywania brył nie są zmienione.
4. Spełnione. Test braku przebudowy przechodzi. Pomiar 168x120 (syntetyczna mapa, 2880 heksów z obiektami, release, mediana z 5, maszyna obciążona, load ok. 8): from_dto 0,7 ms; pierwsza synchronizacja 478 ms; klatka bez zmian 1,1 ms; zmiana jednego heksu 2,7 ms; pełny sync_snapshot 610 ms; eksport 3121 partii 47 ms; kopia z cache 33 ms.
5. Spełnione. Klatki Rust z gpu_web_compare dla bazy i stanu końcowego: 17 scen x medium i high = 34 pary, sumy SHA-256 identyczne.

TESTY:
- Okno (`cargo test --features gpu3d --lib`, bez filtra): 105 passed, 0 failed, 1 ignored.
- Renderer: bez cech 812 passed, 0 failed; z gpu 923 passed, 0 failed.
- Clippy renderera `-D warnings`: czysty bez cech i z gpu. fmt --check: czysty w rendererze i src-tauri.
- Clippy okna `--features gpu3d -- -D warnings`: BŁĄD, jeden: `incompatible_msrv` w rust-port/engine/src/bridge.rs:34. Ten sam błąd jest na bazie 15998fa0, a plik jest poza allowlistą. Z wyłączonym tylko tym lintem clippy (--all-targets) przechodzi.
- Nie uruchomiono: run.sh z renderem web i progami compare.mjs. Zastępuje to porównanie bajtowe: klatki Rust są takie same jak na bazie, więc temat nie może zmienić wyniku progów.
- Pierwsza próba mutacji podpięcia nie skompilowała się (błąd w mojej mutacji); wynik podany wyżej pochodzi z poprawionej.

## Uwagi (bez poprawki w tym temacie)
- Clippy okna jest czerwony już na bazie (bridge.rs:34); do osobnego tematu właściciela silnika.
- Kopia listy z cache kosztuje ok. 33 ms przy 3121 partiach. runtime.rs składa listę po zmianie stanu, najechania lub zoomu, a w animacji ruchu zwykle podmienia tylko część jednostek, więc nie jest to koszt każdej klatki. Kandydat do tematu wydajności.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
