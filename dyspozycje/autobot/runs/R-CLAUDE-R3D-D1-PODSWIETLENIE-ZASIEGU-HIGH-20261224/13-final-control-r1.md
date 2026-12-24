# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224
GOAL: Dyski zasięgu ruchu i ataku mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high, a pierścień zaznaczenia i trasa rysują się w kolejności three.
ZMIANY/COMMIT: d05dfe8a0436e155e03191f1b5148f216fda28f5 (kod 1ff0b8e1e + poprawka komentarza). merge-base z bazą = d329edf1c68d502d1fc0a4f44631b64a04f556f4. 24 pliki, wszystkie w allowliście: rust-renderer.yml, 00-dispatch.md, renderer/src (nakładki, pozycja sortowania i pole `sort_point` w konstruktorach partii), renderer/tests, tools/web_compare. gra/, engine i src-tauri bez zmian. Final Control nic nie zmienił w kodzie ani nie commitował.

## Zarzut
1. ODDAL (rozstrzygnięty; naprawiony w d05dfe8a0, nic do zrobienia). Zarzut był zasadny: w pinie `gra/src/units/setup.ts:940` to `if (occupied.has(nKey)) continue;`, a `refreshPlannedMarchPreview` zaczyna się w `main.ts:31146` (31145 pusty) i z `refreshHoverPathPreview` kończy w 31210. gpu_web_compare.rs:1790-1791 podaje teraz `setup.ts:940` i `main.ts:31146-31210`, tak jak README. `git diff 1ff0b8e1e d05dfe8a0` to tylko te dwa wiersze komentarza. fmt rc=0, testy się kompilują i przechodzą.

## Kryteria końca (pomiar własny na d05dfe8a0)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Scena z oznaczeniami ruchu i ataku, płasko i wzgórze, ROI z geometrii, medium i high; web własnymi funkcjami; na końcu list | `run.sh`, scena `move_range`: 11/11 ROI PASS w obu jakościach. Dyski: 5 płaskich, 4 na wzgórzach; cele 17,10 (płasko) i 17,8 (wzgórze). Kadr MASKED 0.18 / 0.09 / 0.9921 medium, 0.48 / 0.05 / 0.9906 high. entry.ts woła `UnitRenderer.setSelectionHex/setHighlight/setPathRoute` z pinu. ROI z `instance_boxes`. Ostatnia w SCENES, ROI_SCENES i liście high | spełnione, z uwagą 1 |
| 2. Negatywy FAIL z ROI w obu jakościach, referencja PASS, piksele i zapas | `WEB_COMPARE_DROP_LABEL=highlight`: rc=1, 8 z 9 ROI dysków FAIL; `=target`: rc=1, target@17,10 FAIL (SSIM 0.6141 / 0.6214); `WEB_COMPARE_WRONG_COLOR=1`: rc=1, 9 ROI FAIL; zawsze reference=PASS. Piksele weba (własny render bez dysków i bez torusa): dyski od 581 do 9147 medium, od 741 do 9298 high; target@17,10 184 / 211; target@17,8 0 / 0. Wszystkie 22 liczby równe README. Najmniejszy zapas SSIM do 0.90: 0.0849 medium, 0.0638 high | spełnione, z uwagą 2 |
| 3. Różnica ponad próg naprawiona u źródła | żaden ROI ani kadr nie przekracza progu; compare.mjs i progi bez zmian w diffie; kolejność naprawiona u źródła (`sort_point` f64, `sort_view_proj`) | spełnione |
| 4. checkDrawOrder bez pary pierścień/trasa; test czerwienieje po powrocie precyzji | move_range: overlaps 29, wrong 0, webOnly 0; 1 `ambiguous` to tubus i jego kropka o równym punkcie, nie ta para. `rivers` z `WEB_COMPARE_RIVER_OVERLAY=1`: 257 par, wrong 0, trasa włączona. Mutacja (`view_depth` pomija `sort_point`): `cargo test --test gpu_unit_overlays` rc=101, `ring_and_route_draw_in_the_web_order_on_flat_land` FAILED; move_range rc=1 w obu jakościach („web draws route#2 before selection#0”) | spełnione |
| 5. Klatki istniejących scen identyczne z bazą poza skutkiem poz. 39; czas listy partii | `run.sh all` na d329edf1c i na d05dfe8a0, porównanie bajtowe rust.png: 46/46 medium i 46/46 high identyczne, web.png też. Skutek poz. 39 w istniejących scenach: 0 px. Skutek widać w move_range (stara i nowa precyzja): 60 px medium, wszystkie bliżej weba; 74 px high, 72 bliżej, 2 dalej (suma różnic 6463 do 411). Czas, release, ponad 2000 partii, 500 prób, mediana: składanie 8871 us baza, 8641 us teraz; sortowanie 167 us baza, 104 us teraz (maszyna obciążona innymi tematami: brak wzrostu, przyspieszenia nie orzekam) | spełnione |
| 6. README, komentarze yml, liczby scen | `--list-scenes` = 47; lista high w yml to ten sam zbiór 47; brak pozostałych „46 scen”; tabela move_range i liczby par w README zgodne z pomiarem; sprawdzone odwołania do pinu poprawne; test głębi wyłączony na torusie: target@17,8 FAIL 0.7508 / 0.7188, jak w README | spełnione |

Niemierzone ponownie: zdanie README, że torus daje 0 px na każdym z 12 wzgórz wierszy 8, 9, 12 i 13. Wymaga osobnej, niedostarczonej sceny; żadne kryterium od niego nie zależy. Dla 17,8 zmierzyłem 0 px.

TESTY:
- fmt --check rc=0; clippy bez cech i z gpu rc=0; `git diff --check` rc=0; actionlint rc=0.
- cargo test --locked --all-targets: 840 passed, 0 failed, 2 ignored.
- to samo z gpu, --test-threads=1: 975 passed, 0 failed, 3 ignored, 0 SKIPPED.
- run.sh all medium rc=0 (47/47) i high rc=0 (47/47); webOnly 0 i wrong 0 we wszystkich; check-reference.sh rc=0.
- src-tauri, cargo test --locked --features gpu3d --lib: 201 passed, 0 failed, 4 ignored.
- Diagnostyka rivers z nakładkami: high rc=0; medium rc=1 na river@8,10 (SSIM 0.8962). To opisana w README strata SwiftShadera, nie bramka CI.

## Uwagi (bez poprawki przed integracją)
1. Mapa w pinie nie ma dysku celu ataku: `computeReachable` pomija zajęte heksy, a czerwone dyski są tylko w `battle/manualBattle.ts`, którego nic w pinie nie importuje. „Dyski ataku” z dispatchu są więc sprawdzane jako torus końca trasy. To zgodne ze źródłem prawdy i jawnie opisane w README.
2. Dwa ROI nie dowodzą nakładki, co README mówi wprost: `reach@16,9` przechodzi także bez dysku (pozostałe trzy dyski na wzgórzach dają FAIL), a `target@17,8` ma w webie 0 px i sprawdza tylko, że port też chowa torus za rzeźbą. Cel ataku jest dowiedziony pikselami wyłącznie na płaskim.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora (Obrona niepotrzebna)
DEPLOY/PUSH: NIE WYKONANO
