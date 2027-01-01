STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.

ZMIANY/COMMIT: 55a995b494629f53f33738531c4661b7429cf22f (lokalnie, `claude-wip/d1-bitwa-wylom`; raport nieśledzony, niecommitowany).
Zmieniłem tylko testy, narzędzia web_compare i `rust-renderer.yml`. Kodu renderera (`src/**`) nie zmieniałem, bo port zgadzał się z webem.
- `rust-port/renderer/tests/gpu_web_compare.rs`: 3 sceny dopisane na końcu `SCENES`.
- `rust-port/renderer/tests/gpu_web_compare/battle.rs`: sceny, wyłom przez `BattlePlayback`, ROI, kontrola przed/po, negatywy.
- `rust-port/renderer/tools/web_compare/`: `battle_entry.ts`, `run.sh`, `reference.mjs`, `render-web.mjs`, `README.md` (sekcja "Breaches").
- `.github/workflows/rust-renderer.yml`: 3 sceny na końcu listy kroku high, komentarz, licznik 87 -> 90.

## Tabela NAJPIERW (web: pin 07d2fbd72, `gra/src/battle/battleScene.ts`)

| Zmiana w webie | plik:linia | Port robi | Okno gry wywołuje |
|---|---|---|---|
| `_breachWallTile`: kafel -> `Plains` | 7643-7645 | tak, `dynamics.rs:717` `breach_wall_tile` | tak, `WallBreach` (`playback.rs:1077`) |
| `wallTileHp.delete`, `wallEverBreached` | 7646-7647 | tak (`playback.rs` `wall_tile_hp.retain`; flaga w silniku) | tak |
| wieżyczka ukryta, wpis w dzienniku | 7648, 4194-4200 | tak, `siege_towers.rs:338` `destroy_tower_at_row` | tak, `TowerDestroyed` (`playback.rs:1068`), potem `Log` |
| napis "MUR WYBURZONY!" | 7649 | tak, `FloatLabel::wall` | tak, `battle_layer.rs:266` |
| segment muru/palisady `visible=false` | 7652-7657 | tak, `breach_wall_tile` | tak |
| gruz 7 brył (położenie, obrót, kolor, cienie) | 7661-7695 | tak, `breach_wall_tile` | tak |
| obrońcy na kaflu schodzą, katapulta znika | 7697-7743 | tak, `retreat_from_wall` (`dynamics.rs:812`), `kill_unit` | tak, `LeaveField` (`playback.rs:1123`) / `Kill` |
| morale i paski, ucieczka | 7745-7750 | logika w silniku; paski z klatki (`playback.rs:1310`) | tak, `push_frame` |
| `_breachGate`: `gateOpen`, HUD | 7758-7760 | silnik i `battle_panels.rs:150` | tak |
| kafle bramy -> `Plains` | 7762-7773 | tak, `dynamics.rs:833` `breach_gate` | tak, `GateBreach` (`playback.rs:1111`) |
| grupa bramy `visible=false` | 7778-7780 | tak, `breach_gate` | tak |
| mesh-e muru w paśmie bramy `visible=false` | 7782-7801 | tak, `breach_gate` | tak |
| morale po wyłomie bramy | 7803-7810 | silnik i klatka | tak |

Wejście okna: `src-tauri/src/gpu3d/siege_lead.rs:401` `open_siege` i `:410` `feed` -> `battle.rs:214` (`push_actions`, `play`).

## Sceny
- `battle_breach_wall`: mur kamienny, kafle 74, 81, 73, 82 (74 i 82 z wieżyczką).
- `battle_breach_gate`: mur kamienny, rozbita brama.
- `battle_breach_palisade`: palisada, te same cztery kafle i brama.
- ROI: `gap@`, `tower@`, `rubble@`, `gate-gone` (przycięte do kadru 2400x1200).

## Pomiar PRZED
- Żadna scena nie pokazywała wyłomu. Klatki rust.png wszystkich 87 scen z bazy zapisałem w medium i high przed zmianami.
- Renderer nie wymagał poprawek, więc pomiar PO nowych scen jest zarazem pomiarem różnicy portu względem weba.

## Pomiar PO (MAE / BAD% / SSIM klatki; najgorsze ROI wyłomu)

| scena | medium | high |
|---|---|---|
| `battle_breach_wall` | 0.36 / 0.01 / 0.9849; `tower@74` 0.9821 | 0.17 / 0.01 / 0.9901; `tower@74` 0.9845 |
| `battle_breach_gate` | 0.34 / 0.01 / 0.9854; `gate-gone` 0.9917 | 0.16 / 0.01 / 0.9907; `gate-gone` 0.9943 |
| `battle_breach_palisade` | 0.41 / 0.01 / 0.9843; `gap@82` 0.9755 | 0.22 / 0.01 / 0.9894; `gap@82` 0.9762 |

Porównanie danych strony (kafle przed i po, każdy rysowany obiekt: wierzchołki, materiał, kolor, macierze) zgodne; 11603 / 11585 obiektów w scenach wall / gate.

## Reguła przeciw samooszukiwaniu
- Obie strony rysują klatkę przed i po wyłomie. W każdym ROI wyłomu co najmniej 5% pikseli musi się zmienić o więcej niż 48 (`assert_breach_shows` w Rust, `breachShows` na stronie).
- Zmierzone udziały: wall 8.6-39% (najmniej `rubble@74`, częściowo za wieżyczką 78), gate 17%, palisade 15-57%.
- Obejrzałem klatki web_before, web, rust_before, rust dla wszystkich trzech scen: wyłom widać po obu stronach i wygląda tak samo.
- Próby kontrolne (cofnięte): web bez wywołań `_breach*` -> "breach does not show"; Rust bez akcji -> "no breach ROI"; Rust z klatką "po" równą "przed" -> "the breach does not show".

## TESTY
- Negatywy (tylko klatka Rust), medium i high, wszystkie rc=1 (klatka PASS, ROI FAIL): `no-rubble`, `rubble-seed`, `wall-kept`, `tower-kept` (wall i palisade), `gate-kept` (gate i palisade).
- Negatywy danych `WEB_COMPARE_BATTLE_DATA=1` (`rubble-seed`, `wall-kept`, `gate-kept`, `no-rubble`), medium i high: porównanie obiektów czerwone.
- Test danych bez przeglądarki (istniejące `battle3d_dynamics.rs`, `repin3d_a3.rs`), mutacje `dynamics.rs` cofnięte kopią pliku: inne ziarno gruzu, segment nieukryty, brama nieukryta, brak gruzu -> czerwone; po cofnięciu 5 + 18 + 3 zielone.
- `run.sh all`: medium rc=0 (90 scen), high rc=0 (90 scen).
- 87 dotychczasowych scen: rust.png identyczne bajtowo z bazą, medium 87/87, high 87/87.
- Renderer `cargo test --locked -- --test-threads=1`: 866 passed, 0 failed, 2 ignored; z `--features gpu`: 1015 passed, 0 failed, 3 ignored; 0 linii SKIPPED.
- `cargo +1.100.1 clippy -D warnings` (oba warianty), `fmt --check`, `cargo +1.88 check --features gpu`: rc=0. Po ostatnich zmianach samych komentarzy powtórzyłem fmt, clippy i 3 nowe sceny (strona Rust): zielone.
- `check-web-compare-high.mjs`: 90/90, rc=0; `actionlint` rc=0; `git diff --check` rc=0.
- `bramki-przed-push.mjs` (szybkie): 15 zielonych (w tym i18n-kod-en i frontend-v2), 0 czerwonych, `actionlint` niesprawdzony przez skrypt (brak `shellcheck`; sam `actionlint` uruchomiłem osobno); długie bramki zostają dla CI, stąd WYNIK: NIEPEŁNY.
- Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`; `src` bez zmian).

## Uwagi
1. Web ukrywa segment lustrzany. Grupa muru ma `rotation.y = PI/2` (`battleScene.ts:4095`), więc po wyłomie rzędu `r` gruz i przejezdny kafel są w rzędzie `r`, a dziura w murze pojawia się w okolicy rzędu `155 - r` (`siegeWall.ts:1264-1267`). Port robi to samo. Zgodnie z regułą "web rozstrzyga" przyjąłem bez pytania. To wygląda na błąd samego weba, do wiadomości właściciela.
2. Rzędy bez segmentu (np. 78, przy bramie) w webie nie dostają dziury; port tak samo. Sceny ich nie obejmują.
3. Sceny są bez jednostek. Cofanie obrońców i katapult trzymają istniejące testy `battle_playback_siege.rs`.
4. Palisada ma jedną scenę łączną (kafle i brama).
5. `drawOrder.rustOnly=1` w nowych scenach występuje też w dotychczasowych scenach bitwy; `wrong=0`.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
