# Operator r1: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.

## NAJPIERW: co web rysuje w fazie rozstawiania

Web: `gra/src/battle/battleScene.ts`, pin 07d2fbd72. „Okno” = czy okno gry to dziś wywołuje.

| element | web (linia) | port przed tematem | okno |
|---|---|---|---|
| jasna płaszczyzna połowy gracza, 0xc8e8ff, α 0.16 | :12485-12496 | rysowana (`field.rs build_deploy_zone`) | nie (1) |
| niebieskie kafle strefy, tylko przechodnie, 0x44bbff, α 0.28 | :12498-12518 | rysowane | nie (1) |
| mgła 0x0a0a12 α 0.58 i szara 0x606878 α 0.22 | :12520-12544 | rysowane | nie (1) |
| złota linia podziału 0xd4af37, krawędzie 0x3060c0 i 0xcc4030 | :12546-12571 | rysowane | nie (1) |
| etykiety połów HTML | :12577 | web je tylko usuwa, nic do zrobienia | n/d |
| pierścień zaznaczenia 0x00ffcc (w grupie 0xffd700) | :18876-18888 | rysowany | nie (2) |
| duch pod kursorem: dysk 0x44ffcc / 0xff5555 | :16845 (`_refreshDeployGhostsAt`) | rysowany | nie (2) |
| przeciąganie: dyski, pierścienie 0xd4af37 / 0xff8888, biała kotwica | :16750 (`_refreshDeployGhosts`) | rysowane | nie (2) |
| obrys przerywany 0x00ffcc pod kursorem | :16160-16189 (`_appendDeployCellOutline`) | dane tak, **nie rysowany** (naprawione) | nie (2) |
| obrys ciągły 0xffd700 przy przeciąganiu | :16160-16189 | dane tak, **nie rysowany** (naprawione) | nie (2) |
| jednostki, paski, flagi | :9245-9263 | rysowane | nie (1) |
| ramka grupy i numer (web sam grupuje od 2 jednostek jednego rodzaju) | :13929, :19950-19993 | dane (`dynamics.rs`), nie rysowane | nie; to poz. 71 ZNAKI |
| strzałki rozkazów | :9250-9252 (ukryte w tej fazie) | n/d | n/d |
| ramka zaznaczania i dymek (DOM) | :12253, `_showHoverTooltip` | HTML, poza rendererem | n/d |
| duchy ruchu `_refreshBattleMoveGhosts` | faza walki | nie dotyczy | n/d |

(1) Okno nie pokazuje dziś fazy rozstawiania: `open_siege` zeruje `setup.deploy` (`src-tauri/src/gpu3d/battle.rs:203`), a silnik nie wypełnia `battle` w ramce (`rust-port/engine/src/domain/render_frame.rs:367-369`).
(2) Poza testami nikt w `src-tauri` nie woła funkcji duchów ani zaznaczenia (`gpu3d/battle_camera.rs:18-19`: okno nie umie jeszcze wybierać jednostek).

Przyjęte z weba bez pytań: kolory, kolejność (`deployGhosts.renderOrder = 500` jako `groupOrder`, :16127-16136), kreski jak w shaderze `linedashed` three r169 (`mod(lineDistance, dash+gap) <= dash`), `dashSize = 0.22`, `gapSize = 0.14`.

## ZMIANY/COMMIT

`7bb2010a3f7df3d751ceb7cfff35f2a96a849e3f` (gałąź `claude-wip/d1-bitwa-rozstaw`).

- `src/gpu/battle.rs`: nowe `battle_line_batches` (obrysy z `deployGhosts`, cięcie na kreski), dołączone do `battle_batches`.
- `src/gpu/objects.rs`: `segment_batch`; `src/gpu.rs`: eksport.
- `tests/gpu_web_compare/battle.rs`: sceny `battle_deploy`, `_hover`, `_blocked`, `_drag`, `_def` (na końcu list), działania gracza, ROI, negatywy, linie w porównaniu obiektów.
- `tools/web_compare/battle_entry.ts`: prawdziwe zdarzenia `pointerdown/move/up` na canvasie klasy weba; typ i kreski linii w danych.
- `tools/web_compare/reference.mjs`, `run.sh`, `README.md`, `.github/workflows/rust-renderer.yml` (krok high).
- `tests/battle3d_deploy_lines.rs`: 3 testy linii bez GPU (rogi, kolor, kolejność, kreski, ukryte i wyczyszczone linie).
- `tests/gpu_web_compare.rs`: nazwy scen.

Układ formacji przy przeciąganiu to logika, nie renderer: scena podaje go jako dane, a strona weba porównuje z nim własny wynik `_computeDeployGhostLayout`.

## TESTY

### Pomiar PRZED (stary renderer, nowe sceny)
- `battle_deploy`: klatka identyczna z klatką po zmianie, PASS (strefy były już dobre).
- 4 sceny z duchami: cała klatka PASS, ROI krawędzi obrysów FAIL (SSIM: hover 0.69-0.85, blocked 0.71-0.87, drag 0.60-0.86, def 0.71-0.81), a strona weba zgłasza kolejność rysowania `webOnly: 1`.
- Pomiar PRZED liczony na ROI ze środka krawędzi; potem ROI przesunięto (jednostka zasłaniała środek dalszej krawędzi w `_blocked`). Dla końcowych ROI stan bez obrysów to negatyw `outline`: wszystkie krawędzie czerwone.

### Pomiar PO
- `run.sh all` medium: rc 0, 120/120 PASS. High: rc 0, 120/120 PASS. Progi bez zmian.
- Dotychczasowe klatki Rust: 115/115 medium i 115/115 high identyczne bajtowo z bazą (57f90fa57, `cmp`).
- Nowe sceny, cała klatka (maskowane MAE / BAD% / SSIM): medium 0.41-0.50 / 0.07 / 0.995; high 0.13-0.17 / 0.07 / 0.996-0.997. Po 30-41 ROI na scenę.
- Dane: obiekty (z liniami), ustawienia, jednostki i kolejność rysowania zgodne (`wrong: 0`, `webOnly: 0`).
- Klatki obejrzane: strefy, pierścienie, duchy i fazy kresek pokrywają się.

### Negatywy (czerwone)
- `WEB_COMPARE_DROP_LABEL` (medium): `zone-light`, `zone-tiles`, `zone-enemy-dark`, `zone-enemy-grey`, `zone-line-gold|blue|red`, `ring@`, `ghost-disc`, `ghost-ring`, `ghost-anchor`, `outline`. Każdy czerwieni ROI usuniętej części.
- To samo w high dla: `outline` (4 sceny), `ghost-disc`, `ring@`, `ghost-ring`, `ghost-anchor`, 7 części strefy.
- `WEB_COMPARE_BATTLE` (medium): `ghost-colour`, `ghost-shift`, `zone-shift`, `edge-swap`, `dash-solid`: ROI FAIL.
- `WEB_COMPARE_BATTLE_DATA=1`: `ghost-colour`, `dash-solid`, `edge-swap` padają na porównaniu obiektów, `ghost-shift` na kolejności rysowania.

### Bramki
- renderer `cargo test`: 874 passed, 2 ignored; z `gpu` (`--test-threads=1`): 1031 passed, 3 ignored.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez i z `gpu`), `fmt --check`, `cargo +1.88 check` (bez i z `gpu`): czyste.
- `src-tauri --features gpu3d`: clippy czysty, `test --lib` 457 passed, 14 ignored.
- `rust-port/client cargo test`: 182 passed.
- `actionlint` (rust-renderer.yml) rc 0; `check-web-compare-high.mjs` rc 0 (120/120); `git diff --check` czysty.
- `bramki-przed-push.mjs` (szybkie): zielone m.in. `i18n-kod-en`, `rust-testy-po-lint`, `ignorowane-testy`, `frontend-v2-szybkie`; **czerwona `frontend-v2-testy-node`** (niżej). „Nie sprawdzono”: `actionlint` i `shellcheck-sledzone` w tym skrypcie (brak `shellcheck`).

## BLOKADY / UWAGI

1. **Czerwony test spoza tematu:** `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` wymaga dwucyfrowego dnia (`\d{2}`), a dziś `pl-PL` daje „1.01.2027”. 1 z 1015 testów; diff tematu nie dotyka `src-tauri`. Poza allowlistą. Próba utworzenia karty zadania (spawn_task) nie dostała odpowiedzi aplikacji.
2. **Faza rozstawiania w grze nadal nie jest w pełni jak w webie:** ramki i numery grup (web pokazuje je od razu przy 2+ jednostkach rodzaju) nie są rysowane. To poz. 71. Sceny celowo mają po jednej jednostce każdego rodzaju.
3. **Okno gry nie uruchamia tej fazy** (tabela, przypisy 1 i 2). Podpięcie leży w `src-tauri` i silniku, poza allowlistą.
4. Najmniejsze zapasy ROI w medium: `zone-line-red` SSIM 0.918, `outline@4/edge0` w `_drag` 0.911 (próg 0.9). Wynik deterministyczny; w high co najmniej 0.94.
5. Obserwacja: na wzgórzu web pokazuje pojedyncze ślady 1 px złotej linii (wierzchołek wzgórza i wierzch linii leżą na tej samej wysokości), port ich nie ma. ROI linii w `_drag` leży na płaskim rzędzie.

## RUNDY
1/10.

## NASTĘPNY KROK
Evaluator.

## DEPLOY/PUSH: NIE WYKONANO
