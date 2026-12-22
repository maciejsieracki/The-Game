STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222
GOAL: jedna natywna próba #4 gpu3d pod Xvfb+openbox wg PLAN-PROBY-4.md na bieżącym wip.
ZMIANY/COMMIT: tylko dowody w runs/R-CLAUDE-R3D-NATYWNA-PROBA-4-20261222/ (proba/: log.txt, wynik.json, app-stderr.log, wm.log, xvfb.log, 8 PNG, MD5SUMS.txt). Zero zmian kodu gry i harnessu.
TESTY:
- PRZED: baza 11086e73b zawiera 51f437acb, 9ed28d5f3, c8d6d3907 (merge-base OK); openbox, Xvfb, tauri-driver, WebKitWebDriver, import obecne; dry-run: wm=openbox.
- Build: frontend-v2 `npm run build` rc=0; `cargo build --release --locked --features gpu3d,tauri/custom-protocol` rc=0 (9m24s); .target usunięty po próbie.
- Jeden przebieg run-gpu3d-proba.sh, rc=0.

| Kryterium | Wynik | Dowód |
|---|---|---|
| P1 okno map3d, fokus pod WM | PASS | wm=openbox; klik->2D mapped=false/przycisk 2d; klik->3D mapped=true focused=true/3d; WM_DELETE -> mapped=false, przycisk 2d, map-view://changed=["2d"], get_map_view.view=2d |
| P2 wejście -> gpu3d_input (LoopStats>0) | PASS | js delta sent=29 ok=29 err=0; rust inputs_accepted delta=14 (próbkowane, dolna granica); dDrag=14472, dWheel=13783 px; reasons=[] |
| P3 powierzchnia | PASS | `surface of map3d created (Ready)`, 1280x800 Bgra8UnormSrgb Fifo path=Readback; 0 linii Failed/disabled |
| P4 nadawca/capability | PASS | map3d keyDown/keyUp {ok:null}; event.listen z map3d = "not allowed by ACL"; z main = `input from window "main" rejected`; inputs_rejected=1 |
| Okno pokazuje mapę sesji, nie tło morza | PASS z uwagą | 02-map3d.png: odkryty heks lądu (zielony, las) + chmury na ciemnym tle mgły/deepOcean; teren lądu ma własny kolor |
| Start Nowej gry przez UI | NIE_ZMIERZONO | harness tworzy sesję przez engine_command create_session (IPC), nie klikiem kreatora |
| Zaznaczenie jednostki -> nakładki | NIE_ZMIERZONO | harness #4 nie ma kroku zaznaczenia; na 02-map3d.png brak widocznej jednostki na odkrytym heksie |
| Zmiana jakości bez restartu | NIE_ZMIERZONO | harness #4 nie ma kroku set_quality |
| Rzeki | NIE_ZMIERZONO wizualnie | widoczny tylko 1 odkryty heks, bez rzeki |

MD5 zrzutów: proba/MD5SUMS.txt (02-map3d bbce587f… crop, 00-przed.png 95df11db8b6d0f5520f39cdf5f5e26f1).
BLOKADY: brak technicznych. Uwagi/ustalenia (bez naprawy): (1) sesja create_session z params domyślnymi odsłania 1 heks; jednostka startowa nie widoczna w oknie 3D na zrzucie 02 — do sprawdzenia w temacie jednostek/okna; (2) po kółku -5 odkryty heks wypada z kadru (zoom do kursora), 04-map3d.png pokazuje tylko chmury; (3) 3 kryteria dispatchu wymagają rozszerzenia harnessu (Nowa gra przez UI, select_unit, set_quality) -> proponowany temat R3D-PROBA-5-PLAN/harness.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
