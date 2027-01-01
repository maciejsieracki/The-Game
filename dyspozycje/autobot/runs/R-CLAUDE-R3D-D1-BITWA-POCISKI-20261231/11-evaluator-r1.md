STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231
GOAL: Pocisk każdego rodzaju w ustalonej chwili lotu ma w porcie ten sam tor, obrót i model co w webie i pilnuje tego stała kontrola.

## ZMIANY/COMMIT

Oceniany commit: 1a8324fa1d57b9726d57df8950001e8c96b372d4, baza e17b46477ad8d2c8fbfbb34940cabe09bbbf1fe7. Evaluator nie zmieniał kodu i nie commitował.

Zakres: diff obejmuje 13 plików. Poza nim w gałęzi jest commit dispatchu 4a18444a5. Wszystko mieści się w allowliście: `rust-port/renderer/tests/**`, `tools/web_compare/**`, `rust-renderer.yml` i katalog runu. `rust-port/renderer/src`, `gra/`, engine, view-model i client bez zmian. Nowe sceny są dopisane na końcu list (`SCENES`, `ROI_SCENES`, lista high, `BOARDS`, `reference.mjs`). Progi bez zmian. `git diff --check` czysto.

## KRYTERIA KOŃCA (zmierzone samodzielnie w świeżych worktree)

1. Scena z każdym rodzajem, ROI na każdy: spełnione.
   - `run.sh all` medium i high: rc 0, po 89/89 `RESULT ... PASS`, zero SKIPPED.
   - `battle_shots`: strzała, oszczep, pilum, kamień procy, strzała katapulty. `battle_shots_siege`: kamień katapulty z cieniem, oszczep z wieży. Obie klatki obejrzałem: pociski widoczne i niezasłonięte.
   - medium MAE/BAD%/SSIM: 0.28/0.09/0.9938 oraz 0.29/0.02/0.9912, zgodnie z raportem Operatora i README.
2. Test danych: spełnione.
   - `battle_projectiles_web`: 3/3 PASS. Obejmuje 25 lotów, 9 strzałów wież i 3 kamienie, po 9 chwil.
   - `battle_projectiles_gen.mjs --check`: zgodne z pinem (rc 0).
   - 4 własne mutanty źródeł zabite: łuk 0.61, brak celowania, wysokość startu, łuk kamienia 3.4. Plik przywrócony z kopii.
3. Negatywy czerwone: spełnione, medium i high, po 20 przebiegów, wszystkie rc 1.
   - Usunięcie każdego z 7 pocisków: `frame=PASS roi=FAIL`, więc sam kadr nie widzi braku, a ROI widzi.
   - `shot-turned`, `shot-flat`, `other-moment` w obu scenach: `roi=FAIL`.
   - Te trzy z `WEB_COMPARE_BATTLE_DATA=1` oraz usunięcie kamienia procy: porównanie obiektów w stronie FAIL.
   - SSIM ROI po usunięciu (medium) zgadza się z raportem co do wartości: 0.31-0.75, 0.11-0.83, 0.02-0.53, 0.53, 0.04-0.59, 0.02-0.58, 0.56, cień 0.24.
4. Różnice w rendererze: nie dotyczy, różnic nie ma. Potwierdzają to przebiegi z punktu 1, porównanie obiektów w stronie i test danych.
5. Dotychczasowe sceny bajtowo jak baza: spełnione. Klatki bazy wyrenderowałem z osobnego worktree e17b46477 i porównałem SHA-256: medium 87/87 i high 87/87 identyczne, 2 sceny nowe.

## TESTY

- `cargo test --locked --all-targets`: 869 passed, 0 failed.
- To samo z `--features gpu --test-threads=1`: 1018 passed, 0 failed, zero SKIPPED.
- `cargo +1.100.1 clippy -D warnings` (bez cech, z gpu, engine_inputs): czyste. `fmt --check` (renderer i engine_inputs): czyste.
- `cargo +1.88 check --locked --all-targets --features gpu`: OK.
- `actionlint` (bez shellcheck): rc 0. `check-web-compare-high.mjs`: 89/89, rc 0.
- `bramki-przed-push.mjs`: 16 bramek zielonych, 0 czerwonych. Skrypt kończy rc 2 (NIEPEŁNY) tylko dlatego, że actionlint w jego środowisku nie ma shellcheck. Workflow zmienia listę scen, nazwę kroku i komentarz, bez zmian w skryptach powłoki.
- Nie uruchomione: src-tauri `--features gpu3d` i `rust-port/client`, bo dispatch wymaga ich po zmianie `src`, a jej nie ma. Natywnej aplikacji nie uruchamiałem.

## UWAGI (nie wymagają Obrony)

- Negatyw `shot-turned` obraca przez `rot_y(rotation.y + PI/2)` na kątach Eulera. Dla lotów poziomych daje to dokładnie 90 stopni, dla oszczepu z wieży około 70 stopni, a dla lotów z różnicą wysokości około 87 stopni (wyliczone poza testem na przybliżonych kierunkach). Nadal jest to zły obrót i ROI go wykrywa. Opis "turned by 90 degrees" w README i komentarzu YAML jest więc dla lotów nachylonych przybliżony.
- `battle_projectiles_gen.mjs --check` nie biegnie w CI (w `rust-renderer.yml` nie biegnie żaden taki generator). CI uruchamia test Rusta na zapisanych wektorach.
- Przy integracji możliwe konflikty na wspólnych listach scen, liczniku w nazwie kroku i rozmiarze `BOARDS`, gdy równoległe tematy dopisują do nich swoje sceny.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
