STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.
RUNDY: 1/10
BAZA RUNDY: d72c62e4efd0aea47c2614f7e02290f6d259f909

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — `rust-port/renderer/tests/gpu_web_compare/battle.rs:1644` (`has_orders = !b.commands.list.is_empty()`) decyduje teraz o `orders` i `arrowDraw`; `:1611-1613` asertuje liczbę strzałek z planszy (`list.len()` plus `selected.len()` pod wskaźnikiem: 7, 6, 5). Dowód na czerwono przez `run.sh` (medium), funkcje portu wyłączane na kopii pliku: sam `refresh` daje `left: 0 right: 7` (`battle_orders`), 3/6 (`_preview`), 3/5 (`_target`), rc 101; sam `update_order_preview` daje 3/6 i 2/5; obie dają 0/7, 0/6, 0/5. Po dodatkowym usunięciu asercji (sam nowy warunek) sceny nadal czerwone (rc 1, `run.sh`: web render failed), sprawdzone w tych samych 8 układach; w obejrzanych logach (refresh: `battle_orders`; obie funkcje: trzy sceny) przyczyną jest `web_compare draw order ... webOnly 14 / 15 / 10`, czyli strona rysuje strzałki, których port nie ma.
2. PRZYJMUJĘ — dodany przypadek `preview-moved` (`gen_orders.ts:199`: `rest`, `move-preview`, `attack-preview`), wygenerowany z kodu weba (pin 07d2fbd72). Kroki nazywają teraz podgląd, a wskaźnik ustawia `point()` (`gen_orders.ts:102`). `orders.json` sha256 `645cba81...4882`, `sha256sum -c MANIFEST.sha256` OK; pięć dotychczasowych przypadków ma identyczne `arrows` i `drawOrder`. README fixtures `:32`, licznik `tests/battle_order_arrows.rs:325` (6). Mutacja usuwająca `clear_order_preview` przed ponownym rysowaniem (`src/battle/units.rs:1536`, na kopii): oba testy czerwone (`preview-moved: 16 arrows, 12 in the web` i `preview-moved: draw order`); po przywróceniu 2/2 zielone.
3. PRZYJMUJĘ — `rust-port/renderer/tools/web_compare/README.md:2790-2796` podaje liczby dla końcowych scen, zmierzone z wyłączonym `order_by_creation` (medium i high): `battle_orders_preview` ma 4 różnice `arrowDraw`; klatka (bajtowo ta sama co z `order-reversed`) ma FAIL na `order@11:shaft` i `preview@11:shaft`, MAE 14.67; `battle_orders_target` pada na kontroli kolejności (`wrong: 2`). Usunięte stare „14.07” i „8 differences”.

## ZMIANY/COMMIT

Commit `931570d21fd3173bcfec2d2f37cbaa62854f13b9` (gałąź `claude-wip/d1-bitwa-rozkazy`), 7 plików w allowliście: `tests/battle_order_arrows.rs`, `tests/gpu_web_compare/battle.rs`, `tests/order_arrows_fixtures/{MANIFEST.sha256,README.md,gen_orders.ts,orders.json}`, `tools/web_compare/README.md`. Kod `src/` bez zmian, progi bez zmian. Poza poprawkami do README web_compare dopisane jedno zdanie o liczbie strzałek z planszy.

## TESTY

- `run.sh`, wszystkie 11 scen `battle_*` (w tym 3 sceny rozkazów), medium i high: rc 0, każda `frame=PASS roi=PASS reference=PASS`. ROI 44/31/23, w tym strzałek 14/10/5.
- renderer `cargo test`: 872 passed, 2 ignored; `--features gpu -- --test-threads=1`: 1025 passed, 3 ignored, bez pominięć GPU.
- clippy 1.100.1 `-D warnings` (bez cech i gpu), `fmt --check`, `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `check-web-compare-high.mjs`: rc 0 (107/107). `git diff --check`: rc 0.
- `bramki-przed-push.mjs --plan` rc 0. Szybkie: jedna czerwona, `clean-test-binaries-testy` (77 ok, 8 FAIL). Przyczyna to środowisko: `TMPDIR` wskazywał katalog w `/tmp/claude-0` (0700 root), do którego użytkownik `nobody` z testu T12 nie wejdzie. Bez `TMPDIR` ten sam test: 85 ok, 0 FAIL. Temat nie rusza `tools/`.

Nie uruchamiałem w tej rundzie:
- `run.sh` dla scen spoza `battle_*`: zmieniony kod testowy `tests/gpu_web_compare/battle.rs` rysuje tylko sceny bitwy, `src/` bez zmian.
- `src-tauri` i `rust-port/client`: `src/` bez zmian.
- actionlint: workflow bez zmian.
- `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` (brak `node_modules`, narzędzie zgłosiło jako niesprawdzone); natywna aplikacja.

Katalog `.target` i robocze katalogi generatora oraz strony weba usunięte.

## Uwagi

Bez zmian względem raportu Operatora: okno gry nie rysuje strzałek (port nie prowadzi bitwy ręcznej); groty podglądu ataku nie mają ROI.

BLOKADY: brak.
NASTĘPNY KROK: Evaluator / Final Control.
DEPLOY/PUSH: NIE WYKONANO
