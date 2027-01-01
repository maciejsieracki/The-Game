STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231
GOAL: Pocisk każdego rodzaju w ustalonej chwili lotu ma w porcie ten sam tor, obrót i model co w webie i pilnuje tego stała kontrola.
ZMIANY/COMMIT: 1a8324fa1d57b9726d57df8950001e8c96b372d4 (claude-wip/d1-bitwa-pociski). Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10

# Final Control, runda 1

## Stan i zakres
- `git merge-base 1a8324fa1 e17b46477` = `e17b46477ad8d2c8fbfbb34940cabe09bbbf1fe7` (baza z dispatchu).
- `git diff --stat e17b46477..1a8324fa1`: 13 plików, wszystkie w allowliście (rust-renderer.yml, renderer/tests, renderer/tools/web_compare, katalog runu). `rust-port/renderer/src`, `gra/`, engine, view-model, client bez zmian.
- Świeży worktree `fc-1-BITWA-POCISKI-20261231-r1` na 1a8324fa1 oraz drugi na bazie do porównania klatek; oba usunięte po pomiarach.

## Zarzuty
Brak zarzutów i odpowiedzi w tej rundzie, więc nie ma nic do orzeczenia per numer.

## Kryteria końca (pomiary własne na 1a8324fa1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| NAJPIERW: tabela rodzajów pocisków (model, tor, obrót, czas lotu, plik:linia, czy port ma) | README web_compare, sekcja "Projectiles". Porównane z `git show 07d2fbd72:gra/src/battle/battleScene.ts` (:1661-1773, :4223-4266, :7540-7605, :9179-9345): arrow, javelin, pilum, sling, strzał wieży, kamień katapulty; `git grep` w gra/src/battle nie pokazał innych pocisków | spełnione |
| 1. Scena z każdym rodzajem pocisku w ustalonej chwili, ROI na każdy, run.sh medium i high rc 0, progi bez zmian | `WEB_COMPARE_SCENES="battle_shots battle_shots_siege" + 8 dawnych scen battle_*`, `run.sh`, medium rc 0, high rc 0 (llvmpipe). Cała klatka: battle_shots 0.28/0.09/0.9938 (medium), 0.17/0.08/0.9954 (high); siege 0.29/0.02/0.9912, 0.12/0.02/0.9940. Najgorszy ROI pocisku SSIM: 0.9852 / 0.9836 (medium), 0.9857 / 0.9838 (high). compare.mjs bez zmian w diffie | spełnione |
| 2. Test danych: położenie i obrót jak w webie w kilku chwilach lotu | `cargo test --test battle_projectiles_web`: 3 passed (25 strzałów, 9 strzałów wieży, 3 kamienie; 9 chwil lotu). `battle_projectiles_gen.mjs --check` (three 0.169.0 i typescript z własnego katalogu roboczego): "vectors match the pin", rc 0. Czułość: 5 mutacji w src (PROJECTILE_ARC 0.6001, BOULDER_ARC 3.5001, promień drzewca 0.00901, obrót startowy, TOWER_SHOT_Y 4.21), każda daje FAILED; pliki przywrócone | spełnione |
| 3. Negatywy czerwone: brak pocisku, zły obrót, zły punkt toru | run.sh medium, każdy rc 1, czerwone ROI przy zaliczonej klatce. Drop: arrow:11, javelin:12, pilum:13, sling:14, arrow:15, tower, stone, każdy wywala dokładnie swoje ROI. shot-turned: wszystkie ROI drzewców i wieży oraz kamienia katapulty (kula procy bez zmian, jak opisano). shot-flat i other-moment: wszystkie ROI pocisków. `WEB_COMPARE_BATTLE_DATA=1` (3 warianty, battle_shots): porównanie obiektów w stronie zgłasza 12 różnic, rc 1 | spełnione |
| 4. Różnice naprawione w rendererze z pomiarem przed i po | Różnic nie ma: test danych zgodny, porównanie obiektów w stronie przechodzi, ROI zielone, `git diff` dla renderer/src pusty. Nie ma czego mierzyć przed i po | spełnione (bez przedmiotu) |
| 5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Klatki Rust wyrenderowane binarką testową bazy e17b46477 i binarką 1a8324fa1, `cmp` po plikach: medium 87 porównanych, 0 różnych; high 87 porównanych, 0 różnych | spełnione |
| Reguła przeciw samooszukiwaniu: ROI po usunięciu pocisku i obejrzane klatki | Negatywy drop jak w kryterium 3. Obejrzane powiększenia web i rust (high) dla wszystkich 7 pocisków: ten sam tor, obrót i model. Obejrzany dowód `dowody/roi-web-rust-bez-pocisku.png` | spełnione |

## Bramki

| bramka | wynik |
|---|---|
| `cargo test -- --test-threads=1` (renderer, bez cech) | rc 0; 869 passed, 0 failed, 2 ignored |
| `cargo test --features gpu -- --test-threads=1` | rc 0; 1018 passed, 0 failed, 3 ignored |
| `cargo +1.100.1 clippy --all-targets -- -D warnings` (bez cech i gpu) oraz engine_inputs | rc 0 |
| `cargo fmt --check` (renderer i engine_inputs) | rc 0 |
| `cargo +1.88 check --locked --all-targets` (renderer) | rc 0 |
| `actionlint .github/workflows/rust-renderer.yml` | rc 0 |
| `node tools/check-web-compare-high.mjs` | rc 0; 89 scen w SCENES, 89 w kroku high |
| `node tools/bramki-przed-push.mjs` (szybkie) | czerwonych brak (i18n-kod-en, git-diff-check, rust-testy-po-lint zielone); wynik NIEPELNY: actionlint (sprawdzony osobno wyżej) i dwie bramki frontend-v2 bez node_modules (temat nie dotyka frontendu) |
| `git diff --check e17b46477..1a8324fa1` | rc 0 |

## Czego nie mierzono
- src-tauri (gpu3d) i rust-port/client: dispatch wymaga ich po zmianie src, a src jest bez zmian.
- Pełny `run.sh all` z porównaniem do weba: uruchomiony dla 10 scen bitewnych. Dla pozostałych scen klatki Rust są identyczne z bazą, a zmiany w narzędziach dotyczą tylko scen bitewnych; pełny zestaw sprawdzi CI.

## Uwagi informacyjne (bez poprawki przed integracją)
- `origin/rust-port-wip/civ3-claude-20261220` przesunął się o 28 commitów od bazy; `git merge-tree` z 1a8324fa1 bez konfliktów. Inne tematy dopisują do tych samych list scen, więc przy integracji ponowić `check-web-compare-high.mjs` i liczbę w nazwie kroku high ("89 scenes").

BLOKADY: brak
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
