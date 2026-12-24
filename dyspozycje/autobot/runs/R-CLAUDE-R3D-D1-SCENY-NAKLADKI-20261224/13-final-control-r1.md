# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224
GOAL: znacznik i obóz oblężenia, podświetlenie heksów budowy, warstwa kopalni i duchy budowli mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.
ZMIANY/COMMIT: 92b4ad5a17d96ea2c018ac0bfa430cde7619bfb4; merge-base z bazą = e1283ead8a419b55a23717733508424a931ad23d; 16 plików, wszystkie w allowliście. FC nie zmienił kodu.

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca
Pomiary własne w świeżym worktree na 92b4ad5a1. Dispatch nie ma dopisków rund.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Dwie nowe sceny na końcu list; web rysuje funkcjami z pinu; cień obozu w high | diff: `siege build_highlight` dopisane na końcu `SCENES`, `ROI_SCENES` i listy high w yml. `entry.ts` importuje z pinu `SiegeMarkerRenderer`, `siegeCampSync`, `setHighlight` (przez `UnitRenderer`), `buildRangeOverlayGroup`, `buildSettlementModel`, `buildImprovementSectored`. `applyGhostMaterial`, `refreshSiegeMarkers` i pokazywanie duchów są domknięciami w `main.ts` bez eksportu, więc przepisano je w `entry.ts`; porównane z `git show 07d2fbd72:gra/src/main.ts` (15712-15725, 15816-15863, 16351-16396, 17492-17530): zgodne. ROI `shadow:camp@16,10` i `shadow:camp@18,9` w high | spełnione |
| 2. ROI na każdy znak, PASS w medium i high, progi bez zmian, checkDrawOrder czysty, lista high CI | `run.sh` all medium rc=0, all high rc=0, po 49 scen, żadna nie przekracza progu. `siege` 0,29/0,9885 i 0,50/0,9906 (MAE/SSIM), najgorsze ROI high `camp:18,9` 0,9607. `build_highlight` 0,21/0,9905 i 0,70/0,9840, najgorsze ROI high `mine-border#10` 0,9428. `wrong: 0` i `webOnly: 0` w 49 z 49 scen high. `compare.mjs` bez zmian w diffie. Lista high w yml = `--list-scenes` | spełnione |
| 3. Negatywy w obu jakościach; niewykrywalne wypisane i przypilnowane liczbowo | `DROP_LABEL` disc, ring, sprite, camp, build, found, mine-tint, mine-border, ghost-improvement, ghost-city, a także `WRONG_COLOR` (obie sceny), `NO_PULSE`, `EXTRA_HEX`: każdy rc=1 w medium i high, z ROI własnego znaku. `SHADOW=off` w high rc=1: oba ROI cienia, SSIM 0,3055 i 0,1921. `WRONG_OPACITY` rc=0 w obu, zgodnie z README; krycia pilnują `repin3d_b1.rs`, `overlays_units_q6.rs` i `build_ghost.rs` | spełnione |
| 4. Skala znaku przy obu granicach zoomu | `siegeZoom` ze strony web: dist 2,667, największa różnica 0,00061 px; dist 320, 0,0000024 px; tolerancja 0,02 px. Rozbieżność przerywa scenę błędem | spełnione |
| 5. Wada portu naprawiona u źródła, test czerwienieje po mutacji | Miecze: Chromium zmierzony ponownie 1700,08 px tuszu (bold) i 1041,48 (bez), port 1702,88. Sześć mutacji, każda rc=101: brak pogrubienia, zamienione krycia, inny emissive, brak uniesienia, duch rzuca cień, duch nie przyjmuje cienia | spełnione |
| 6. Klatki dotychczasowych scen identyczne z bazą; README, yml i liczby zgodne | Klatki bazy e1283ead8 wygenerowane ponownie, `cmp`: 47 scen x 2 jakości, 106 z 106 PNG, 94 z 94 `map.json` i 94 z 94 `scene.json` identyczne. Liczba scen (49) zgodna w README i yml. Dwie drobne nieścisłości liczb w README, uwagi 1 i 2 | spełnione z uwagą |
| Reguła przeciw samooszukiwaniu: piksele weba na znak | Własny pomiar z ukrywaniem każdego znaku po stronie web. Zgadza się z README dla wszystkich ROI `siege`, dysków, duchów i skrajnych krawędzi kopalni; np. `disc:1` 10627/10760, `camp:16,10` 128/962, `camp:15,9` 0/0, `ghost-farma` 214/254, `mine-border#10` 73/140 | spełnione |

Kryteria niemierzalne: brak.

## TESTY
- `cargo fmt --all -- --check`, clippy bez cech i z gpu (`-D warnings`), actionlint, `git diff --check`: rc=0.
- `cargo test --locked --all-targets`: 846 passed, 0 failed, 2 ignored.
- To samo z `--features gpu`, `--test-threads=1`: 983 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `cargo +1.88 test --locked --all-targets --features gpu --no-run`: rc=0 (sama kompilacja).
- `check-reference.sh`: rc=0.
- `src-tauri`: `cargo test --locked --features gpu3d --lib`: 238 passed, 0 failed, 6 ignored. `frontend-v2/dist` był zaślepką w worktree FC.
- Aplikacji natywnej nie uruchamiano.

## Uwagi (nie wymagają poprawki przed integracją)
1. README, „What the picture does not show”: „`WEB_COMPARE_WRONG_OPACITY=1` passes (MAE at most 6.5)”. Zmierzone maksimum po wszystkich ROI to 7,21 (`mine-border#5`, medium); 6,45 to najwyższa wartość samych ROI dysków. Wniosek (negatyw przechodzi pod progiem 8) się nie zmienia.
2. README, dopisek pod tabelą `build_highlight`: pokazana ma być krawędź o najniższym SSIM w klatce pozytywnej (`#10`, 0,9706 w medium). To prawda w high; w medium najniższa jest `#6`, 0,9629. Też wysoko nad progiem 0,90.
3. Mały zapas: `sprite:1` bez znaku ma w high 0,8997 przy progu 0,90, a w medium przechodzi (0,9067). README podaje to wprost. Rodzaj znaku jest pilnowany przez `sprite:2` (0,8206 i 0,8168).
4. Okno nie rysuje jeszcze duchów budowli ani warstwy kopalni. Dispatch zostawia podpięcie poza zakresem; do osobnego tematu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; uwagi 1 i 2 można poprawić przy najbliższej zmianie README.
DEPLOY/PUSH: NIE WYKONANO
