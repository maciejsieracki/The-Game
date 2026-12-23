STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223
GOAL: sceny web_compare dla ulepszeń, złóż, wiosek, wybrzeży, chmur i zaznaczenia; wejście identyczne po obu stronach, ROI, --require-roi, negatyw DROP_OBJECT rc=1, progi bez zmian.
ZMIANY/COMMIT: rust-port/renderer/tests/gpu_web_compare.rs, rust-port/renderer/tools/web_compare/{entry.ts,run.sh,README.md}, runs/<ID>/ (10-operator-r1.md, web_compare/: web/rust/diff/metrics/scene każdej z 12 scen, neg/<scena>/ dla 6 negatywów, run-all.log). SHA: commit operatora na claude-wip/r3d-sceny2 (w wyniku StructuredOutput). Poza allowlistą nic.

PRZED (baza 8246e4c1f): `run.sh --list-scenes` = `terrain rivers fog cities units large` (6 scen, ROI tylko cities/units); scen dla ulepszeń/złóż/wiosek/wybrzeży/chmur/zaznaczenia: 0.

ZMIANY:
- test: 6 nowych scen (`improvements`, `resources`, `villages`, `coast`, `clouds`, `selection`); lista scen jako jednolinijkowe `const SCENES` (`#[rustfmt::skip]`), czytane przez run.sh (wieloliniowa tablica po rustfmt łamała grep w run.sh);
  map.json niesie teraz `nakladka`/`ulepszenie`/`ulepszenia`/`wioska` z `hexState` (dla starych scen wynik identyczny: domyślne `brak`/false).
- entry.ts: port 1:1 funkcji main.ts (pin 07d2fbd72) `rebuildResourceOverlays` (+`compactDepositAtEdge`), `spawnImprovementMesh` (płaskie heksy, bez tarasów/ukrywania dekoru), `syncVillageMeshes` na modułach pinu; `selection` → `UnitRenderer.setSelectionHex/setHighlight/setPathRoute` w kolejności `syncPlayerUnitSelectionOnMap`.
- run.sh: ROI_SCENES rozszerzone o 6 nowych scen; parser listy scen na `const SCENES`.
- negatywy: improvements/villages/resources — pierwszy obiekt pominięty w klatce Rust; coast — pierwszy heks wybrzeża zalany (Morze) tylko w Rust; clouds — pierwszy kłąb chmury w kadrze usunięty; selection — bez pierścienia.

TESTY (PO, llvmpipe Vulkan + Chromium SwiftShader):
- `WEB_COMPARE_SCENES=all run.sh` rc=0, 12/12 scen PASS (frame + ROI), progi bez zmian (MAE≤8, BAD%≤12, SSIM≥0.9).
  Nowe sceny, klatka: improvements SSIM 0.9851 MAE 0.25; resources 0.9804/0.34; villages 0.9803/0.35; coast 0.9793/0.39; clouds 0.9903/0.33; selection 0.9782/0.46.
  ROI (liczba, min SSIM): improvements 4, 0.9829 (improvement@10,8 MAE 0.31); resources 3, 0.9928; villages 3, 0.9870 (village@12,5); coast 3, 0.9930; clouds 87, 0.9780 (cloud@2#0 MAE 0.42); selection 3, 0.9890 (route MAE 1.80).
  Stare sceny bez regresji: terrain 0.9903, rivers 0.9813, fog 0.9930, cities 0.9804, units 0.9841, large 0.9800.
- Negatywy `WEB_COMPARE_DROP_OBJECT=1`: improvements rc=1 (ROI SSIM 0.714), resources rc=1 (0.765), villages rc=1 (0.497), coast rc=1 (0.815), clouds rc=1 (0.818), selection rc=1 (0.649).
- `cargo test --features gpu --test gpu_web_compare` 1/1 ok; `cargo clippy --features gpu --tests -- -D warnings` czysto; `cargo fmt --check` czysto; `git diff --check` czysto.

KANDYDACI NA TEMATY (różnice Rust; nic nie przekracza progów, więc brak scen FAIL):
1. Bramka złoża gliny słaba: pominięcie samej gliny w klatce Rust daje ROI SSIM 0.905 / MAE 1.09 (pod progiem) — płaski, niskokontrastowy model; dlatego koń jest pierwszy w negatywie. Kandydat: węższy ROI dla złóż albo próg ROI per obiekt (decyzja liczbowa → ABC).
2. Trasa ruchu (selection/route): najwyższe MAE ROI w nowych scenach (1.80, SSIM 0.989) — przezroczyste rury/kropki; do obserwacji.
3. Nie pokryte: ulepszenia na wzgórzach (tarasy, ukrywanie dekoru `hideDecorAtHex` — w Rust nieportowane wg docs `improvements/sync`), złoża metali z erą (`visibleZloze`), złoża zwierząt (bydło/owce → implicit warstwa), obozy barbarzyńców (brak pola w DTO). Kandydat: scena „improvements-hills” po porcie hideDecorAtHex.
4. Sceny sprawdzone tylko w jakości medium (CI high obejmuje cities/units).

BLOKADY: brak. Uwaga integracyjna: R-CLAUDE-R3D-GRANICE-STREF dodaje scenę `borders` do tej samej listy scen w gpu_web_compare.rs — przy integracji konflikt tekstowy; po zmianie listy na `const SCENES` scenę `borders` trzeba dopisać do tej jednej linii.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
