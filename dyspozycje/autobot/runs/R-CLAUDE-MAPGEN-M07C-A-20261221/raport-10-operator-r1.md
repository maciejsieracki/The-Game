STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M07C-A-20261221
GOAL: wierny port 1:1 pierwszej polowy M07C (gen-helpers.ts pin 07d2fbd72) w rivers_c
ZMIANY/COMMIT: fcfbd3fb6311b6fc1e279555e137ab7c7bd8e4c8 (gałąź claude-wip/m07c-a). Pliki: rust-port/engine/src/domain/mapgen/rivers_c.rs (+ rivers_c/path.rs, perp.rs, wrap.rs), tests/p6_m07c_a.rs, tests/p6_m07c_vectors/{gen_c_a_vectors.mjs, web-rivers-c-a.json}.
PODZIAL A/B (wg nazw funkcji; numery linii z dispatchu nie pasują do pinu - przesunięcie ok. +150 względem komentarzy M07B):
 - Już w porcie (nie ruszane): :7273-7404 (rivers_b::edges), trimMediumTailAlongMain/trimMediumRenderPathAtMain (rivers_a::render_trim).
 - A (zrobione, 22 funkcje): syncRiverEdgeBonusHexes, markRiverPath, riverSegmentEdgeMarks, trimRiverPathRings, finalizeMainRiverPath, appendJunctionDownstreamHex, tributaryTouchesOceanReachable, pathTouchesMainNetwork, isMediumJoinTargetHex, isHexWrapTriplet, riverPathHasJoinHexWrap, riverPathHasBranchHexWrap, trimMediumJoinHexWrap, trimMediumBranchHexWrap, pickPerpDirTowardLandCenter, mainFlowDirIndex, perpendicularHexDirections, localMainFlowDirAt.
 - B: finalizeTributaryPath (:7580; zależy od networkDownstreamNeighbor :8249 i buildOceanReachableRiverHexKeys :8594 - M07D), od mediumPathEndHasRiverJunction (:7789) do :8337.
TESTY: PRZED - brak kodu w rivers_c (szkielet 3 linie). PO - p6_m07c_a: 31972 przypadków z weba (3 ziarna x 40 map + mapa 168x120 z 40 ścieżkami/pick_perp), wszystkie zgodne 1:1. cargo test --locked --test 'p6_m07*': wszystkie zielone (brak regresji M07A/B). cargo clippy --all-targets -D warnings: czysto. rustfmt --check na zmienionych plikach: OK. git diff --check: OK.
 Mutacje ręczne (5): 2 zabite (limit pierścieni 3->4, >= -> >); 3 przeżyły jako równoważne (guard 8->7 w trim wrap - nieosiągalne geometrycznie; próg +10 -> +11 - różnice score nigdy = 10; max_passes.min(1) - drugi przebieg idempotentny).
BLOKADY: brak. Uwaga: zbiory mainKeys/networkKeys to HashSet<RiverCoord> (konwencja render_trim); sideToggle jako usize (web: nieujemny licznik). JSON wektorów 6,2 MB.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
