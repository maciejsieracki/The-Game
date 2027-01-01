STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.

## Tabela strzałek (web: pin 07d2fbd72, `gra/src/battle/battleScene.ts`)

Kształt wspólny: `_makeOrderArrow` :11374-11416 (trzon Box 0.34 x 0.05, grot Cone r 0.26, długość grotu min(0.48, 0.24 len), brak strzałki przy len < 0.08), stałe :710-714.

| Rodzaj | Web (plik:linia) | Kolor, krycie trzon/grot | Port (`renderer`) | Okno gry wywołuje |
|---|---|---|---|---|
| Ruch | `_refreshQueuedOrderVisuals` :11520-11531 | 3080ff, 0.30/0.42 | tak, `units.rs` `refresh_queued_order_visuals` | nie |
| Atak (jednostka do jednostki) | :11532-11539; `_issueBattleAttack` :18635 | e04040, 0.45/0.55 | tak, jw. | nie |
| Atak-marsz | :11527-11531; `_issueBattleAttackMove` :18682 | e04040, 0.45/0.55 | tak, `PlayerOrder::AttackMove`, `orders.rs` | nie |
| Zakolejkowane (ruch, atak, atak-marsz) | :11526, :11375-11385 (styl podglądu, nazwa `orderArrowPreview`) | kolor rodzaju, 0.38/0.50 | tak, `orders.rs` `QueuedOrders` | nie |
| Podgląd ruchu (z duchami pól) | `_updateOrderPreview` :11616-11645, duchy :18715; wywołanie `_onCanvasHoverMove` :12130-12138 | 3080ff, 0.38/0.50 | tak, `update_order_preview` | nie |
| Podgląd ataku | :11591-11615 | e04040, 0.38/0.50 | tak, jw. | nie |
| Czyszczenie i ukrycie | :3580-3582, :3619-3620, :9251-9252, :11418-11439 | - | tak, `dispose_*`, `dynamics.rs` `deploy_phase_frame` / `end_deploy_phase` | nie |

Okno: w `src-tauri` nie ma żadnego wywołania tych funkcji. Silnik odrzuca bitwę ręczną (`SessionError::ManualModeNotPorted`, `engine/src/domain/siege_battle_session.rs:99, :119`).

## Różnica znaleziona i naprawiona

Gdy dwie strzałki leżą dokładnie na sobie (podgląd nad celem atakuj-marszem albo marszu pod najechanym wrogiem), three.js rysuje najpierw obiekt utworzony wcześniej (`a.id - b.id`). Port rozstrzygał remis kolejnością drzewa, a grupa `orderPreview` stoi tam przed strzałkami stałymi. Skutek: niebieski podgląd lądował pod czerwoną strzałką zamiast na niej.

Poprawka: `rust-port/renderer/src/gpu/battle.rs` (`battle_batches`) układa partie grupy `orderLines` w kolejności tworzenia węzłów. Kształt, kolory i krycie były zgodne i nie wymagały zmian.

| Pomiar | PRZED | PO (medium i high) |
|---|---|---|
| `battle_orders_preview`, porównanie kolejności rysowania | 8 różnic (web `e04040 0.45` przed `3080ff 0.38`, port odwrotnie) | 0 |
| `battle_orders_preview`, ROI `order@11:shaft` | MAE 14.07, FAIL | PASS |
| `battle_orders_target`, kontrola kolejności | 2 złe pary | 0 |
| `battle_orders` (bez nakładania) | PASS | PASS |

Pomiar PRZED wykonano na rendererze bazy z wcześniejszymi prostokątami ROI i układem scen. Wartości pikselowe PRZED uzyskano z `WEB_COMPARE_BATTLE=order-reversed`, który bez poprawki niczego nie zmienia w klatce portu, a tylko wyłącza porównanie danych.

## ZMIANY/COMMIT

Commit `d72c62e4efd0aea47c2614f7e02290f6d259f909` (gałąź `claude-wip/d1-bitwa-rozkazy`), tylko allowlista.

- `src/gpu/battle.rs`: poprawka kolejności. `src/battle/orders.rs`: komentarz (strzałki zakolejkowane nie są przerywane).
- Nowe sceny na końcu list: `battle_orders`, `battle_orders_preview`, `battle_orders_target` (`tests/gpu_web_compare.rs`, `tests/gpu_web_compare/battle.rs`, `battle_entry.ts`, `run.sh`, `reference.mjs`, `README.md`, krok high w `rust-renderer.yml`; nazwa kroku 104 na 107 scen).
- Strona porównuje dodatkowo siatki strzałek w kolejności narysowanej przez three.js (kolor, krycie, punkt sortowania). Dotychczasowa kontrola kolejności nie rozróżnia remisów.
- Nowy test `tests/battle_order_arrows.rs` i wektory `tests/order_arrows_fixtures/` wygenerowane z uruchomionego kodu weba (pin) oraz `WebGLRenderLists` three r169.

## TESTY

Sceny:
- `run.sh all` medium i high: 107 scen, rc 0, progi bez zmian.
- 104 dotychczasowe sceny: klatki portu identyczne bajtowo z bazą, medium 104/104 i high 104/104 (baza: `tmp-rozk/base/frames/SHA256SUMS`).
- Po przebiegu `all` zmieniłem jeszcze ROI i układ nowych scen (oraz dwa komentarze). Trzy nowe sceny puściłem ponownie na końcowym kodzie: medium i high rc 0.
- Nowe sceny, MAE / SSIM z maską: medium 0.35/0.9905, 0.32/0.9908, 0.31/0.9909; high 0.15/0.9941, 0.13/0.9943, 0.12/0.9944. ROI: 44, 31, 23 prostokąty, w tym strzałek 14, 10, 5.
- Obejrzane klatki: `tmp-rozk/po/medium/*/rust.png` i `web.png`.

Negatywy scen (cała klatka przechodzi, łapią ROI):
- Każda z 18 strzałek usuwana osobno: wszystkie jej ROI czerwone w medium i high (`tmp-rozk/roi-medium.txt`, `roi-high.txt`). Najmniejszy zapas: `battle_orders_target` `order@11:shaft` MAE 8.44 (high) i 8.71 (medium) przy progu 8.
- `order-color`: wszystkie 29 ROI strzałek czerwone, medium i high.
- `order-reversed`: `battle_orders_preview` ROI jednostki 11 MAE 14.67 FAIL; `battle_orders_target` FAIL na kontroli kolejności; `battle_orders` przechodzi, bo nie ma tam nakładania.
- Z `WEB_COMPARE_BATTLE_DATA=1` (medium) brak strzałki, zły kolor i zła kolejność padają na porównaniu danych (przy złej kolejności `battle_orders` przechodzi, jak wyżej).

Test danych:
- Mutacje na kopii crate'a: 10/10 czerwonych (brak porządku tworzenia, porządek odwrócony, kolor, dwa krycia, długość grotu, szerokość trzonu, brak strzałki atak-marsz, zakolejkowana jak natychmiastowa, depthWrite). Po przywróceniu zielono.
- Test sam sprawdza, że brak strzałki, zły kolor i zła kolejność nie przechodzą.

Bramki:
- renderer `cargo test`: 872 passed, 2 ignored. Z `--features gpu --test-threads=1`: 1025 passed, 3 ignored, 0 pominięć GPU.
- clippy 1.100.1 `-D warnings` (bez cech i gpu), `fmt --check`, `cargo +1.88 check --features gpu`: zielone.
- `src-tauri --features gpu3d`: `test --lib` 440 passed, 14 ignored; clippy rc 0.
- `rust-port/client` `cargo test`: 293 passed.
- actionlint 1.7.12 (zbudowany ze źródeł, CI bierze binarkę z wydania) z shellcheck 0.12.0: rc 0.
- `check-web-compare-high.mjs`: rc 0 (107/107). `git diff --check`: czysto.
- `bramki-przed-push.mjs`: szybkie bramki zielone, w tym `i18n-kod-en`. Długich i tylko-CI narzędzie nie uruchamiało (z nich puściłem ręcznie to, co wyżej; client clippy, `frontend-v2-testy-node`, `bridge-contract-cjs` nie były puszczane).

## Uwagi

1. Okno gry nie rysuje strzałek. Wymaga to bitwy ręcznej w silniku, DTO i oknie, poza allowlistą i GOAL tego tematu; proponuję osobny temat. Z lektury kodu (nie z uruchomienia): domyślna bitwa AUTO weba (doktryna `steady`, :18022) nie ustawia `playerOrder`, więc tam strzałek też nie widać; pojawiają się po rozkazach gracza albo doktrynach, które ustawiają `playerOrder` (:18072, :18112).
2. Remisu niebieska na niebieskiej (marsz pod identycznym podglądem) ROI nie łapie: usunięcie dolnej strzałki dawało w high MAE dokładnie 8.00 i PASS. Usunąłem ten układ ze sceny; zostaje w teście danych.
3. Groty pod więcej niż jedną inną warstwą nie mają ROI (groty podglądu ataku w `battle_orders_target` oraz groty jednostki 11 pod duchem w `battle_orders_preview`), bo usunięcie jednej strzałki mieści się tam w progach. Kształt i położenie pilnują porównanie obiektów i test danych; trzon każdej strzałki ma ROI.
4. Poprawka porządku tworzenia dotyczy tylko grupy `orderLines`. Innych remisów głębokości nie badałem.
5. Sceny ustawiają na stronie prywatne pole `started = true` (bez `_startBattle`, który zaplanowałby tury).

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
