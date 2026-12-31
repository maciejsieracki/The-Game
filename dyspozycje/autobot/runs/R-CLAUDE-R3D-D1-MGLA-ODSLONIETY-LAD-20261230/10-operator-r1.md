# 10 OPERATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230
GOAL: w stanie "cały ląd odkryty" i przy odsłoniętych rzekach klatka portu zgadza się z webem (ocean, rzeki, mgła) i pilnuje tego stała scena.

## Wynik

Tor okna w rendererze rysuje oba stany jak web. W zmierzonych klatkach nie znalazłem różnicy do naprawy, więc `rust-port/renderer/src` bez zmian. Doszły dwie stałe sceny web_compare (`reveal_land`, `reveal_rivers`) i krok high w CI.

Uwaga: w porcie nic nie włącza `reveal_all_land` (brak skrótu M). To miejsce poza allowlistą, opisane niżej.

## (a) Luki L1 (landReveal) i L2 (riverRevealKeys): web kontra port

Web: pin 07d2fbd72, `gra/src`. Port: ścieżki od `rust-port/`, o ile nie podano inaczej.

| Zachowanie web | Web | Port | Stan |
|---|---|---|---|
| Skrót M / przycisk przełącza `revealAllLand` (i `fogOn = true`) | main.ts:13592-13603, :13617, :43971-43976 | `engine/src/domain/playable.rs:1831` (pole), `:1887` (reset); żadnej komendy ani klawisza | BRAK (poza allowlistą) |
| `useFogRender = fogOn \|\| revealAllLand` | main.ts:13485 | `engine/src/domain/state.rs:1456`; `renderer/src/view/fog.rs:186` (`RevealWithoutFog`) | wpięte |
| `exploredForRender` = explored + każdy heks poza `Morze` | visibility.ts:215-251, main.ts:12864-12866 | `engine/src/domain/state.rs:1001-1009`, `:1453-1455` | wpięte |
| `setFog(…, {landReveal, riverRevealKeys})`; mgła wyłączona: bez opcji | main.ts:13489-13494, :13506 | `engine/src/domain/dto_bridge.rs:377`; `renderer/src/view/fog.rs:186-225`; `view/frame.rs:445` | wpięte |
| `showOceanBackdrop = !anyHidden \|\| landReveal`: tafla, ramka, tło, `scene.fog` | scene.ts:3548, :3643-3652 | `renderer/src/terrain/mod.rs:770`; `gpu/fog_of_war.rs:91,125,163,186`; `src-tauri/src/gpu3d/scene.rs:1175,1369` | wpięte |
| Pod taflą pryzmy wody = ZERO_MATRIX (roblox) | scene.ts:3632-3640 (blok po pętli mgły) | `renderer/src/terrain/mod.rs:822` | wpięte |
| Rzeki: `lastAnyHidden = anyHidden && !landReveal`, `riverHidden = isHidden && !reveal` | scene.ts:3431-3433, :3495, :3654 | `renderer/src/gpu/rivers.rs:87,196`; `src-tauri/src/gpu3d/scene.rs:1500` | wpięte |
| Klucze kręgu startowego | main.ts:13074-13080 | `FogRevealDto.river_reveal_keys` → `view/fog.rs` → `MapScene::last_river_reveal_keys` | wpięte |
| (tor sesyjny rendererze, nie okno) | jak wyżej | `renderer/src/gpu/session_map.rs:253` (`fog_of_war_from_sets(fog, false)`), `:181` (bez opcji) | nie przenosi flag; okno go nie używa (tylko testy), zostawiony |

## (b) Pomiar PRZED i PO

PRZED w repo nie było sceny z opcjami `setFog`: `entry.ts` wołał `setFog` bez nich. Po dodaniu scen pierwszy pomiar (web obok Rust, niezmieniony `src`) przeszedł progi, więc dla rendererze PRZED = PO. Jak wyglądałby port ignorujący flagi, pokazuje negatyw `off`: ROI oceanu MAE 45.6-62.2, SSIM 0.28-0.37.

Obejrzane klatki web obok Rust (medium): w `reveal_land` widać jasny krąg, przygaszony ląd, taflę i ramkę nad nieznanym morzem oraz całe rzeki. W `reveal_rivers` widać wstęgę na czerni w kręgu startowym i brak wstęgi poza nim. W obu kadrach są jednocześnie heksy odsłonięte i nieznane.

| scena | medium: MAE / SSIM, najgorsze ROI SSIM | high: MAE / SSIM, najgorsze ROI SSIM |
|---|---|---|
| reveal_land | 0.12 / 0.9934, 0.9751 | 0.30 / 0.9928, 0.9752 |
| reveal_rivers | 0.06 / 0.9981, 0.9810 | 0.10 / 0.9980, 0.9635 |

Po 18 ROI na scenę: `ocean@q,r` (3), `edge_visible_explored`, `edge_explored_unknown`, `river@q,r`, `mouth@q,r` (także miejsca, których oba silniki nie mogą narysować).

Test danych (kryterium 2): `scene.json.revealData` z klatki Rust kontra żywa scena webowa po `setFog` (`checkRevealData` w `entry.ts`): instancje terenu per heks (240 / 19), liczba siatek tafli i ramki, kolor tła, obecność `scene.fog`, liczba rysowanych indeksów każdej z 8 wstęg. Równość dokładna, `wrong: 0`. Zbiory mgły i klucze w obu stanach sprawdza już bit w bit `tests/reveal_l12.rs` (wektory z wykonania pinu).

## Negatywy

| negatyw | scena | wynik |
|---|---|---|
| `WEB_COMPARE_REVEAL=off` (odsłonięcie wyłączone) | obie, medium i high | czerwony: reveal_land 13/18 ROI, reveal_rivers 2/18 |
| `WEB_COMPARE_REVEAL=no-ocean` (ocean ukryty: bez tafli i ramki, tło mgły) | reveal_land, medium i high | czerwony: 3 ROI oceanu + edge_explored_unknown |
| `WEB_COMPARE_NO_RIVERS=1` (rzeka ukryta) | obie, medium i high | czerwony: reveal_land 13/18, reveal_rivers 6/18 |
| `off` + `WEB_COMPARE_REVEAL_DATA=1` | obie, medium | porównanie danych czerwone (219 i 1 różnic) |
| `NO_RIVERS` + `REVEAL_DATA=1` | obie, medium | porównanie danych czerwone (8 i 1) |
| `no-plane` (sama płaszczyzna tafli) | reveal_land, medium | **ROI przechodzą** (ocean MAE 6.0-6.7, próg 8) |
| `no-plane` + `REVEAL_DATA=1` | reveal_land, medium | porównanie danych czerwone: `backdrop meshes: web 5, Rust 4` |

Sama płaszczyzna tafli ma prawie ten sam kolor co tło `palette.deepOcean` za nią, więc progi jej braku nie widzą (progów nie zmieniałem). W zwykłym przebiegu porównanie danych jest włączone, więc regresja w torze okna gubiąca taflę i tak daje FAIL.

## Poza allowlistą (nie zmienione)

- Skrót M / przełącznik "odkryj ląd": w porcie brak odpowiednika `toggleDevRevealAllLand` (main.ts:13592-13603; klawisz :43971-43976; baton minimapy :13617). Pole `reveal_all_land` (`rust-port/engine/src/domain/playable.rs:1831`) ustawiają tylko testy. Potrzebne: komenda w silniku/kliencie (`fog_session`, ustawia też `fog_on = true`, wyłączenie mgły zeruje flagę jak main.ts:13580) i wejście z okna `src-tauri`. Web ma to rozwiązane, więc nie jest to pytanie o decyzję, tylko osobny temat.

ZMIANY/COMMIT: 9b11965c86515450e96c3bfcc182b0c95bb27c77 (gałąź claude-wip/d1-mgla-lad). Pliki: `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tests/gpu_web_compare/reveal.rs` (nowy), `rust-port/renderer/tools/web_compare/entry.ts`, `rust-port/renderer/tools/web_compare/run.sh`, `.github/workflows/rust-renderer.yml` (dwie sceny na końcu listy high, licznik 68).

## TESTY

- `cargo test -- --test-threads=1` (renderer, bez cech): 854 PASS, 0 FAIL, 2 ignored.
- `cargo test --features gpu -- --test-threads=1`: 999 PASS, 0 FAIL, 3 ignored.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` bez cech i z gpu: rc 0; clippy stable z gpu: rc 0; `cargo fmt --check`: rc 0.
- `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `run.sh` all (68 scen): medium 68/68 PASS (rc 0), high 68/68 PASS (rc 0); progi bez zmian. Dotychczasowe klatki: źródła rendererze bez zmian, zmiany w `entry.ts` działają tylko dla `sc.reveal` / `sc.revealData`.
- `node tools/check-web-compare-high.mjs`: rc 0 (68/68); testy `tools/*web-compare*.test.mjs` i straznika: 83 PASS.
- `actionlint` (z shellcheck): rc 0.
- `node tools/bramki-przed-push.mjs`: 13 szybkich zielonych (w tym i18n-kod-en, git-diff-check), czerwonych brak; WYNIK NIEPELNY: `frontend-v2-*` nie sprawdzone (brak node_modules, temat nie dotyka frontendu), `actionlint` w bramce bez shellcheck na PATH (uruchomiony osobno).
- Nie uruchamiane: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie src; src bez zmian).

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator. Osobny temat (poza tą allowlistą): przełącznik "odkryj ląd" (M) w silniku i oknie.
DEPLOY/PUSH: NIE WYKONANO
