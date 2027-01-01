STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231
GOAL: Pocisk każdego rodzaju w ustalonej chwili lotu ma w porcie ten sam tor, obrót i model co w webie i pilnuje tego stała kontrola.

## Tabela pocisków (pin 07d2fbd72, gra/src/battle/battleScene.ts; port: rust-port/renderer/src/battle)

| rodzaj | model (web) | tor i obrót (web) | czas | port |
|---|---|---|---|---|
| strzała (łuk, rydwan, machina strzelająca w jednostkę, nieznane) | `projectileKind` :1661-1671, `makeProjectileMesh` :1684-1773 | `_doRangedAttack` :9179-9239, `_tickProjectiles` :9326-9342: z torsu do torsu (`tileTopY + 0.5`), łuk `sin(p*PI)*0.6`, +X ustawione raz na cel | 380 ms | jest: `projectile_kind` dynamics.rs:142, `make_projectile_mesh` :169, `ranged_shot_endpoints` :236, `launch_projectile` :268, `tick_projectiles` :307; `Shot` playback.rs:958 |
| oszczep | jak wyżej, grubszy i dłuższy | jak wyżej | 380 ms | jest (jak wyżej) |
| pilum (Legionista, Hastati) | jak wyżej, żelazny trzpień | jak wyżej | 380 ms | jest |
| kamień procy | kula 0.05, 8x6 | jak wyżej | 380 ms | jest |
| strzał wieży muru | rodzaj najmocniejszej jednostki dystansowej epoki | `_fireOneTower` :4223-4267: z `(x-0.5, 4.2, z)` | 380 ms | jest: `tower_projectile_kind` siege_towers.rs:420, `tower_shot_endpoints` :430, `fire_one_tower` :475; `TowerShot` playback.rs:843 |
| pocisk machiny (kamień katapulty w mur) | kula 0.32, 7x7 | `_attackWallTile` :7540-7568, `_spawnCatapultBoulder` :7571-7605: z `tileTopY + 0.8` na wysokość 1.5, łuk 3.5, bez obrotu | 700 ms | jest: `wall_shot_endpoints` dynamics.rs:630, `Boulder` :658/:678; `Boulder` playback.rs:1010 |

Port ma wszystkie rodzaje. Różnic w rendererze nie znalazłem (porównanie danych w stronie i porównanie obrazu), więc `rust-port/renderer/src` jest bez zmian. Kryterium 4 nie miało czego naprawiać.

Zachowania z webu przyjęte bez pytania (zasada "web rozstrzyga"):
- katapulta strzelająca w jednostkę wypuszcza strzałę, nie kamień (:1661-1671);
- wieża pochodzi od strzelca epoki obrońcy (w scenie oszczep), a cel ma w zasięgu `max(2, zasięg)`;
- blow i losowanie przychodzą po 380 / 700 ms, więc kadr zawsze jest przed nimi.

## ZMIANY/COMMIT

Commit: 1a8324fa1d57b9726d57df8950001e8c96b372d4 (gałąź claude-wip/d1-bitwa-pociski; bez push). Tylko allowlista, bez `src`.

- `tests/gpu_web_compare/battle.rs`: rozkazy `Shot` / `Stone` / `Tower`, sceny `battle_shots` i `battle_shots_siege`, ROI pocisków, negatywy `shot-turned` i `shot-flat`.
- `tools/web_compare/battle_entry.ts`: te same rozkazy po stronie webu (`_doRangedAttack`, `_attackWallTile`, `_fireOneTower`).
- `tools/web_compare/engine_inputs`: zwrot strzelca, `towerShooter`, pozycja po `place`.
- `reference.mjs` (MSAA jak inne sceny bitwy), `run.sh`, `README.md` (sekcja "Projectiles"), `gpu_web_compare.rs` i `rust-renderer.yml` (dwie sceny dopisane na końcu list; nazwa kroku 87 -> 89).
- `tests/battle_projectiles_web.rs`, `battle_projectiles_gen.mjs`, `battle_projectiles_vectors/vectors.json`: test danych z wektorami z metod pinu.
- `dyspozycje/.../dowody/roi-web-rust-bez-pocisku.png`: wycinki web / Rust / Rust bez pocisku.

Uwaga integracyjna: równoległe tematy dopisują do tych samych list (`SCENES`, `ROI_SCENES`, lista high, licznik scen w nazwie kroku, rozmiar tablicy `BOARDS`), więc spodziewane są konflikty przy scalaniu.

## TESTY

Pomiar PRZED (przed pierwszą zmianą): klatki Rusta wszystkich 87 scen w medium i high zapisane jako SHA-256. Scen z pociskami nie było.

Pomiar PO:
- `run.sh all` medium i high (osobne CARGO_TARGET_DIR): rc 0 w obu, po 89/89 PASS, zero SKIPPED, progi bez zmian.
- 87 dotychczasowych scen: klatki identyczne bajtowo z bazą, medium 87/87 i high 87/87.

Nowe sceny (masked MAE / BAD% / SSIM; najgorszy SSIM ROI pocisku):

| scena | medium | high |
|---|---|---|
| battle_shots (192 ms; strzała, oszczep, pilum, proca, strzała z katapulty) | 0.28 / 0.09 / 0.9938; 0.9852 | 0.17 / 0.08 / 0.9954; 0.9857 |
| battle_shots_siege (320 ms; kamień katapulty, oszczep z wieży) | 0.29 / 0.02 / 0.9912; 0.9836 | 0.12 / 0.02 / 0.9940; 0.9838 |

ROI: ogon, środek i grot każdego drzewca, obrys każdego kamienia oraz cień kamienia katapulty. Dane w stronie (kolejność i macierze wszystkich obiektów, jednostki, ustawienia) zgodne.

Negatywy (medium i high, wszystkie czerwone):
- usunięcie każdego z 7 pocisków osobno: za każdym razem cała klatka PASS, ROI FAIL;
- obrót o 90 stopni, tor bez łuku, chwila o 48 ms wcześniej (obie sceny): ROI FAIL;
- z `WEB_COMPARE_BATTLE_DATA=1` porównanie obiektów w stronie FAIL (3 warianty).

SSIM ROI po usunięciu pocisku (medium): strzała 0.31-0.75, oszczep 0.11-0.83, pilum 0.02-0.53, kamień procy 0.53, strzała z katapulty 0.04-0.59, oszczep z wieży 0.02-0.58, kamień katapulty 0.56, jego cień 0.24. Klatki i wycinki obejrzałem: pociski są widoczne i niczym niezasłonięte, po usunięciu ich nie ma.

Obrotu kamienia procy obraz nie wykrywa (kula). Pokrywa go test danych (kwaternion bit w bit).

Test danych `battle_projectiles_web`: 3 testy PASS. Obejmuje 25 lotów (5 strzelców x 5 geometrii: płasko, pod górę, w dół do rzeki, po skosie, na własny kafel), 9 strzałów wież i 3 kamienie, po 9 chwil lotu; położenie, kwaternion i model. 13 mutantów źródeł (łuk, celowanie, wysokości, czasy, wymiary siatek, klasyfikacja) - wszystkie zabite, pliki przywrócone z kopii. `battle_projectiles_gen.mjs --check`: zgodne z pinem (ręcznie; CI uruchamia sam test Rusta).

Bramki:
- `cargo test` renderera: 869 passed, 0 failed; z `--features gpu --test-threads=1`: 1018 passed, 0 failed.
- `cargo +1.100.1 clippy -D warnings` (bez cech, z gpu, engine_inputs) i `fmt --check`: czyste.
- `cargo +1.88 check --all-targets --features gpu`: OK.
- `check-web-compare-high.mjs`: rc 0 (89/89). `actionlint` 1.7.12 z shellcheck: rc 0. `git diff --check`: czysto.
- `bramki-przed-push.mjs`: 17 szybkich bramek zielonych (w tym i18n-kod-en).

Nie uruchomione: src-tauri `--features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił) oraz pozostałe długie i tylko-CI bramki z planu. Natywnej aplikacji nie uruchamiałem.

Środowisko: jedna moja komenda zawierała niepotrzebne `rm -rf` ze ścieżką względną (`../../../tmp-pociski`); zablokowała ją kontrola bezpieczeństwa i nic się nie wykonało. Usunąłem z niej to `rm` i nie ponowiłem go. Po bramkach skasowałem pełnymi ścieżkami własne duże katalogi (cele cargo, kopie buildów weba, venv, `node_modules` frontendu); katalog roboczy `tmp-pociski` z logami i klatkami został.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
