# Final Control, runda 1: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: stan po wyłomie muru i po rozbitej bramie (mur, palisada) wygląda w porcie jak w webie (pin `07d2fbd72`) i pilnuje tego stała kontrola.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać. Uwagi własne są niżej; żadna nie wymaga poprawki przed integracją.

## ZMIANY/COMMIT

- Stan oceniany: `55a995b494629f53f33738531c4661b7429cf22f`. Merge-base z bazą: `ea830e90812dad0d618f6cfe6c821a3c3ff6fa00` (równy bazie z dispatchu). Commity: `0ac03a59b` (dispatch) i `55a995b49` (sceny).
- Zakres (9 plików) mieści się w allowliście: `.github/workflows/rust-renderer.yml`, `00-dispatch.md`, `rust-port/renderer/tests/gpu_web_compare.rs`, `tests/gpu_web_compare/battle.rs`, `tools/web_compare/{README.md, battle_entry.ts, reference.mjs, render-web.mjs, run.sh}`.
- Zero zmian w `rust-port/renderer/src`, `src-tauri`, `gra/`, engine i client. `compare.mjs` (progi) bez zmian.
- Ja niczego nie poprawiałem ani nie commitowałem. Jedyny nowy plik to ten raport.

## Sposób pomiaru

Świeży worktree na `55a995b49`, usunięty po pomiarach; `.target` usunięty. To przebieg wznowiony po przerwanej wcześniejszej próbie Final Control na tym samym commicie i w tym samym worktree. Z tamtej próby użyłem: `run.sh` nowych scen, negatywów, mutacji `dynamics.rs` i pierwszych 3 porównań K5. Przed użyciem sprawdziłem, że worktree jest czysty i `dynamics.rs` przywrócony. Pozostałe bramki uruchomiłem po wznowieniu. Skrypt K5 zatrzymał limit czasu zadania w tle przy 168/174; wznowiłem go i dokończył.

## Kryteria końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Sceny po wyłomie i rozbitej bramie z ROI na gruz, brakujący odcinek, ukrytą bramę i zniszczoną wieżyczkę; `run.sh` medium i high, rc 0, progi bez zmian | `tools/web_compare/run.sh` dla `battle_breach_wall`, `_gate`, `_palisade`: medium rc 0, high rc 0, wszystkie `frame=PASS roi=PASS reference=PASS`. ROI: `gap@74/81/73/82`, `rubble@74/81/73/82`, `tower@74/82`, `gate-gone`. Medium 0.34-0.41 / 0.9843-0.9854, high 0.16-0.22 / 0.9894-0.9907 (MAE / SSIM). Najgorsze ROI zniszczonej części `gap@82` 0.9755. `compare.mjs` poza diffem. | spełnione |
| 2. Test danych: gruz (liczba, położenie, obrót, kolor) i ukryte elementy zgodne z webem | Strona web porównuje kafle przed i po oraz każdy rysowany obiekt (hash wierzchołków, materiał, kolor, hash `matrixWorld`): 0 różnic w 6 przebiegach. `battle3d_dynamics` i `repin3d_a3` zielone w `cargo test`. Mutacje `dynamics.rs` (liczba, ziarno, obrót, kolor, segment zostawiony, brama zostawiona): każda czerwona w obu plikach testów; po cofnięciu plik równy HEAD. | spełnione |
| 3. Negatywy czerwone: brak gruzu, segment muru nieukryty, brama nieukryta, inne ziarno | `WEB_COMPARE_BATTLE=no-rubble\|rubble-seed\|wall-kept\|tower-kept\|gate-kept`, medium i high: 20/20 rc 1, `frame=PASS roi=FAIL`. Z `WEB_COMPARE_BATTLE_DATA=1` (5 trybów, medium): 5/5 rc 1, różnice `objects` (29, 28, 910, 279, 673). | spełnione |
| 4. Różnice naprawione w rendererze z pomiarem przed i po | Różnic nie znaleziono: 0 różnic danych, klatki w progach, `src` bez zmian. Nie ma czego naprawiać, więc pomiar "przed i po" nie dotyczy. | spełnione (brak różnic) |
| 5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Binarka testowa bazy `ea830e908` i HEAD, eksport `web_compare_scene_exports` dla 87 scen bazy w medium i high, suma SHA-256 plików `rust*.png`: 174/174 SAME, 0 DIFF. | spełnione |
| Reguła przeciw samooszukiwaniu: różnica przed/po po obu stronach i obejrzane klatki | Asercja w Rust i w stronie web: co najmniej 5% pikseli każdego ROI zniszczonej części się zmienia (najmniej 0.086, `rubble@74` na murze). Obejrzałem montaże high (web przed, web po, Rust przed, Rust po) dla 3 scen: wyłom i brak bramy widoczne po obu stronach, klatki web i Rust wizualnie zgodne. | spełnione |

Kryteriów niemierzalnych brak.

## Zmiany sceny: web, port, okno gry

Tabelę z sekcji "NAJPIERW" sprawdziłem samodzielnie w kodzie.

| web (pin, `battleScene.ts`) | port | okno gry |
|---|---|---|
| kafel `Plains` (`_breachWallTile`, `:7638`) | `dynamics.rs` `breach_wall_tile` | silnik emituje `WallBreach` (`siege_tactics_loop.rs`), playback w `gpu3d/battle.rs` (`push_actions`, `play_until`) |
| wieżyczka ukryta (`_destroyTowerAtRow`, `:4194`) | `siege_towers.rs` `destroy_tower_at_row` | `TowerDestroyed` przed `WallBreach` |
| napis "MUR WYBURZONY!" | `playback.rs` `wall_labels` | `gpu3d/battle_layer.rs` |
| segment `rowWallMeshes` ukryty i 7 odłamków gruzu | `breach_wall_tile` | jak wyżej |
| brama i jej elementy ukryte, kafle bramy `Plains` (`_breachGate`, `:7757`) | `dynamics.rs` `breach_gate` | `GateBreach` |

Cofnięcie obrońców i morale to skutki logiki (akcje silnika). Te sceny nie mają jednostek i ich nie obejmują.

## TESTY

- `cargo +1.100.1 fmt --check`: rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`, bez cech i z `gpu`: rc 0, rc 0.
- `cargo test --locked -- --test-threads=1`: 866 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1`: 1015 passed, 0 failed, 3 ignored.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `actionlint` (rc 0), `node tools/check-web-compare-high.mjs` (90/90, rc 0), `git diff --check` (rc 0).
- `node tools/bramki-przed-push.mjs`: 13 zielonych, 0 czerwonych. Trzy pozycje "nie sprawdzono" domknąłem ręcznie: `actionlint` (binarka ze scratchpada, bez shellcheck), `frontend-v2-szybkie` (rc 0) i `frontend-v2-newgame-rust-path` (rc 0, 24 przypadki, 0 niespełnionych) po `npm ci`. `i18n-kod-en`: zielona.
- `run.sh` na HEAD dla 8 dotychczasowych scen bitewnych oraz `terrain` i `cities`: medium 10/10 PASS, high 10/10 PASS.
- Nie uruchomiłem pełnego `run.sh all` po stronie web. Klatki portu wszystkich 87 dotychczasowych scen są bajtowo zgodne z bazą, a kod porównania scen niebitewnych po stronie web się nie zmienił (`render-web.mjs` dodaje tylko zapis klatki "przed"). Pełny zestaw robi CI.
- `src-tauri --features gpu3d` i `rust-port/client`: pominięte, bo dispatch wymaga ich po zmianie `src`, a takiej nie ma.

## Uwagi (bez poprawki przed integracją)

1. `rubble@74` na murze kamiennym: ten jeden ROI nie czerwienieje przy `no-rubble` (stos w dużej części za murem). Scena i tak jest czerwona przez `rubble@81/73/82`, a porównanie danych łapie brak gruzu.
2. `breach_rois` pomija pustą część bez błędu (gdyby krok wyłomu nic nie ukrył, ROI po prostu by nie powstał). Zabezpiecza to porównanie kafli i obiektów.
3. Web ukrywa segment lustrzany: wyłom w rzędzie `r` kładzie gruz na `r`, a dziurę otwiera około rzędu `155 - r`, choć przechodni staje się kafel `r`. Port robi to samo (reguła "web rozstrzyga", opisane w README). Wygląda to na błąd gry webowej i warto to przekazać właścicielowi informacyjnie; w tym temacie nic się nie zmienia.
4. CI `web-compare`: dwa ostatnie zielone przebiegi trwały 30 i 27 minut przy limicie 45. Trzy nowe sceny 2400 x 1200 zajęły lokalnie około 5 minut (medium i high razem).

## BLOKADY

Brak.

## NASTĘPNY KROK

Integracja przez orkiestratora. `origin/rust-port-wip/civ3-claude-20261220` poszedł od bazy o 162 commity i próbne scalenie (`git merge-tree`) daje konflikty w 4 plikach: `rust-renderer.yml`, `gpu_web_compare.rs`, `web_compare/README.md`, `run.sh`. Po obu stronach dopisywano do tych samych list. Po rozwiązaniu trzeba poprawić liczbę scen w komentarzu i nazwie kroku high, uruchomić `check-web-compare-high.mjs` i ponownie 3 sceny wyłomu. Na wip od bazy nie zmienił się `rust-port/renderer/src`.

DEPLOY/PUSH: NIE WYKONANO
