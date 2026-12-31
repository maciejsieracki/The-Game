STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231
GOAL: Taran w uderzeniu i katapulta z głazem w locie w ustalonych chwilach wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Tabela animacji taranu i katapulty (pin 07d2fbd72, gra/src/battle/battleScene.ts)

| animacja | web (plik:linia, kto woła) | ruch | port ma | okno gry wywołuje |
|---|---|---|---|---|
| uderzenie taranu | `_animateRam` :7339-7361; woła `_attackGate` :7323, a tę `_siegeRamTowerStep` :8028 | cała grupa jednostki 0.25 w stronę kafla bramy i z powrotem, 320 ms, trójkąt; paski zostają | tak: `RamAnim` (`battle/dynamics.rs`), akcja `Ram` w `BattlePlayback` (`playback.rs`) | tak: silnik emituje `Ram` (`siege_tactics_loop.rs:8127`), `siege_lead.rs` `StepSiegeBattle` co klatkę, `gpu3d/battle.rs` `feed` -> `play_until` |
| głaz katapulty w mur | `_spawnCatapultBoulder` :7571-7605; woła `_attackWallTile` :7552, a tę `_activateUnit` :6209 | kula 0.32 (7x7), 700 ms, `tileTopY + 0.8` -> wysokość 1.5, łuk 3.5, bez obrotu, rzuca cień | tak: `Boulder`, `wall_shot_endpoints`, akcja `Boulder` | tak: `siege_tactics_loop.rs:8202`, ta sama droga |
| ramię katapulty | brak animacji; model `buildCatapult` (`render/units.ts:3356`, poza spoczynkowa "napięta i załadowana") nie jest ruszany | stoi | port też nie rusza | nie dotyczy |
| strzał katapulty w jednostki (pocisk, nie głaz) | `_doRangedAttack` :9179-9240; woła `_doAttack` :8795, gdy `canShoot` :1457; `projectileKind` :1661 daje katapulcie `arrow` | obrót strzelca do celu, pocisk `arrow` z wysokości +0.5 do celu | tak: akcja `Shot` (`playback.rs:958`), `projectile_kind` (`dynamics.rs:142`) | tak: `siege_tactics_loop.rs:5757` emituje `Shot` (ta sama droga `feed`); te sceny tego nie porównują |
| wypad wręcz (taran, katapulta bez pocisków) | `_doMeleeAttack` :9096-9175; woła `_doAttack` :8796 | obrót do celu, wypad 0.6 połowy drogi i powrót | tak: akcja `Melee` (`playback.rs:815`) | tak: `siege_tactics_loop.rs:3597` emituje `Melee`; te sceny tego nie porównują |
| marsz | `_doMove` :8685; woła m.in. tura auto :5955 i ruch :6408 | grupa jedzie między kaflami, wysokość kafla | tak: akcja `Move` (`playback.rs:914`) | tak: `siege_tactics_loop.rs:3317` emituje `Move`; te sceny tego nie porównują |
| dźwięki uderzeń | `_sfxRamImpact` :7366, `_sfxCatapultImpact` :7608 | dźwięk, nie obraz | nie znalazłem w `rust-port` ani `src-tauri` | poza rendererem i allowlistą |

Zasada "web rozstrzyga", przyjęte bez pytania:
- ramię katapulty nie ma ruchu w webie, więc port też go nie animuje; scena i test pilnują jego pozy;
- taran przesuwa się cały (nie sama kłoda) i przy pełnym wychyleniu grot chowa się częściowo w bramie (:7343-7357);
- ani taran, ani katapulta nie obracają się przy ataku (:7310-7335, :7540-7567).

## Wynik

W rendererze nie znalazłem różnic (dane w stronie i obraz zgodne), więc `rust-port/renderer/src` jest bez zmian. Kryterium 4 nie miało czego naprawiać. Temat dodaje stałą kontrolę.

## ZMIANY/COMMIT

Commit kodu: `fce4464230efd059fd9bc225cd6f205ab18ba162` (gałąź `claude-wip/d1-bitwa-machiny`, baza 68d0f354f + commit dispatchu d2eb8172b; bez push). Raport i dowody w osobnym commicie po nim.

- `tests/gpu_web_compare/battle_machines.rs` (nowy): dwie sceny, ROI, negatywy `ram-still` i `stone-still`.
- `tests/gpu_web_compare/battle.rs`: rozkazy `Ram` i `Stone`, zaczepy na nowy moduł.
- `tools/web_compare/battle_entry.ts`: `_attackGate` i `_attackWallTile` po stronie webu.
- `tools/web_compare/engine_inputs`: `ram` i `stone` nikogo nie obracają.
- `reference.mjs`, `run.sh`, `README.md` (sekcja "Siege machines in motion"), `gpu_web_compare.rs`, `rust-renderer.yml` (sceny dopisane na końcu list; nazwa kroku 101 -> 103).
- `tests/battle_machines_web.rs`, `battle_machines_gen.mjs`, `battle_machines_vectors/vectors.json`: test danych.
- `dyspozycje/.../dowody/`: dwa zestawienia wycinków web / Rust, strike i recoil (po obronie r1 wygenerowane na nowo).

Uwaga po obronie r1 (`12-obrona-r1.md`): sekcje "Sceny" i "TESTY" niżej opisują poprawioną planszę i pomiary po poprawce.

### Sceny

Jedna plansza oblężenia, dwa tarany w kolumnie 38, jeden kafel przed kolumną bramy (drugi startuje 64 ms później), i trzy katapulty, których głazy wyleciały w 64, 256 i 512 ms. Gra atakuje bramę z kolumny 39 (`_siegeRamTowerStep` :8027-8028); tam grot w pełnym wychyleniu wchodzi w bramę i żadne sprawdzone położenie kamery (kółko i przesunięcie) nie pokazało obu grotów w obu scenach. Położenia z gry porównuje test danych.

| scena | chwila | taran 11 / 15 (faza ruchu 0..1) | głazy 12 / 13 / 14 (postęp lotu) |
|---|---|---|---|
| `battle_machines_strike` | 608 ms | 0.5 (pełne wychylenie) / 0.3 (idzie w przód) | 0.78 / 0.50 / 0.14 |
| `battle_machines_recoil` | 672 ms | 0.7 (wraca) / 0.5 (pełne wychylenie) | 0.87 / 0.59 / 0.23 |

ROI (41 na scenę): plansza, każda jednostka, grot kłody (`head@`), ramię z procą (`arm@`), każdy z trzech głazów i każdy z trzech cieni na ziemi.

Uwaga integracyjna: poz. 65 (`claude-wip/d1-bitwa-pociski`) dodaje w `battle.rs` i `engine_inputs` wariant `Order::Stone` i klucz `stone: [id, row]`. Użyłem tej samej nazwy i kształtu, więc przy scalaniu zostaje jedna kopia. Konflikty będą też na listach scen, liczniku scen w nazwie kroku i w `battle.rs` (`play`, `rois`, `spoil`). Kodu poz. 65 nie scalałem.

Co już było przed tematem: `tests/battle3d_dynamics.rs` i `battle_playback_siege.rs` porównują położenia taranu i głazu z wektorami `dynamics.json` (pin edb8fb56). Nowy test dokłada pin 07d2fbd72, kwaternion, kilka maszyn naraz przez playback okna i nieruchomość części modeli.

## TESTY

PRZED: scen z machinami w ruchu nie było. Klatki Rusta wszystkich 101 scen bazy (68d0f354f, eksport `git archive`) zapisane jako SHA-256 w medium i high.

PO:
- `run.sh` wszystkie sceny medium: rc 0, 103/103 PASS; high: rc 0, 103/103 PASS; zero SKIPPED; progi bez zmian.
- 101 dotychczasowych scen: klatki identyczne bajtowo z bazą, medium 101/101, high 101/101.

| scena (masked MAE / BAD% / SSIM) | medium | high | najgorszy SSIM ROI machiny (medium / high) |
|---|---|---|---|
| `battle_machines_strike` | 0.30 / 0.03 / 0.9909 | 0.14 / 0.03 / 0.9945 | 0.968 / 0.970 |
| `battle_machines_recoil` | 0.30 / 0.03 / 0.9908 | 0.14 / 0.03 / 0.9945 | 0.968 / 0.970 |

Różnica między chwilami po obu stronach (high, piksele różniące się o ponad 48 w złączonych ROI obu scen, web / Rust): taran 11 2288 / 2296, taran 15 1834 / 1839, głaz 13 25488 / 25478, cała klatka 43176 / 43178; obrońca i ramię katapulty 0 / 0.

Negatywy w obrazie: 44 przebiegi (każdy z 11 negatywów w każdej z dwóch scen, medium i high), wszystkie rc 1, ramka PASS, ROI czerwone:

| negatyw | czerwone ROI (SSIM) |
|---|---|
| `DROP_LABEL=head@11`, `head@15` | ten `head@` (0.33-0.48) |
| `DROP_LABEL=stone@12/13/14` | ten `stone@` (0.53-0.69) i jego `shadow:` (0.15-0.71) |
| `DROP_LABEL=arm@12/13/14` | ten `arm@` (0.63-0.69) i jego `unit@` |
| `other-moment` | oba `head@`, wszystkie głazy i cienie |
| `ram-still` | oba `head@` i `unit@` taranów |
| `stone-still` | wszystkie głazy i cienie |

Z `WEB_COMPARE_BATTLE_DATA=1` czerwone jest też porównanie danych w stronie (sprawdzone: strike, medium, `other-moment`, `ram-still`, `stone-still`).

Test danych `battle_machines_web`: 3 testy PASS, położenie i kwaternion bit w bit. Trzy tarany po 12 chwil, snap po końcu bitwy, trzy głazy po 11 chwil; części wewnątrz modeli (w tym ramię) i paski bez ruchu; web czyta z katapulty tylko `q`, `r`, `bu`, nigdy `group`. `battle_machines_gen.mjs --check`: zgodne z pinem (ręcznie; CI uruchamia sam test Rusta). Mutanty źródeł czerwone 5/5 (zasięg taranu 0.2, taran bez ruchu, łuk 3.4, brak głazu, obracane ramię), pliki przywrócone z kopii.

Bramki:
- `cargo test --locked --all-targets` renderera: 872 passed, 0 failed, 2 ignored; z `--features gpu -- --test-threads=1`: 1023 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy -D warnings` (bez cech, z gpu, engine_inputs) i `fmt --check`: czyste. `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `check-web-compare-high.mjs`: rc 0 (103/103). `git diff --check`: czysto.
- `bramki-przed-push.mjs`: wszystkie 18 szybkich zielone, w tym `actionlint` z shellcheck, `i18n-kod-en` i frontend-v2 po `npm ci` (potem usunąłem `node_modules`).
- `i18n-kod-en`: 0 trafień, 5 ostrzeżeń (słowo "BITW" z identyfikatora tematu w komentarzach).

Nie uruchomione: src-tauri `--features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił), długie i tylko-CI bramki z planu. Natywnej aplikacji nie uruchamiałem.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
