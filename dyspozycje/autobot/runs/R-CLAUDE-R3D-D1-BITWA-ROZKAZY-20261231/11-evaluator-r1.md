STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.
RUNDY: 1/10
OCENIANY COMMIT: d72c62e4efd0aea47c2614f7e02290f6d259f909 (baza a26134d5affa8e49a1000907a136f173d960b1f2)

Werdykt: kryteria końca spełniają się w moim pomiarze, poprawka kolejności jest poprawna. Zostały trzy wady w zakresie tematu do naprawy (dwie w stałej kontroli, jedna w dokumentacji), więc Obrona jest potrzebna.

## Ustalenia do naprawy

1. `rust-port/renderer/tests/gpu_web_compare/battle.rs:1639` i `:1659`: o tym, czy strona weba dostaje rozkazy i czy porównywane jest `arrowDraw`, decyduje wynik portu (`!arrows.is_empty()`). Sprawdziłem: po wyłączeniu w porcie `refresh_queued_order_visuals` scena `battle_orders` przechodzi (`RESULT frame=PASS roi=PASS reference=PASS`, 30 ROI samych jednostek, zero ROI strzałek). Z lektury kodu (bez uruchomienia): przy wyłączonych obu funkcjach tak samo przejdą dwie pozostałe sceny. Test danych i `battle_orders_preview` łapią dziś ten przypadek, ale sama scena nie.
   Poprawka: warunek oprzeć na `!b.commands.list.is_empty()` i dodać w `run` asercję liczby strzałek: `list.len()` plus `selected.len()`, gdy jest `hover` (7, 6, 5). Potem pokazać, że przy wyłączonej funkcji scena jest czerwona.
2. `rust-port/renderer/tests/order_arrows_fixtures/gen_orders.ts:185-192` i `tests/battle_order_arrows.rs`: każdy przypadek woła podgląd najwyżej raz. Mutacja usuwająca `clear_order_preview` przed ponownym rysowaniem w `update_order_preview` (`src/battle/units.rs`) przechodzi `battle_order_arrows`, `battle3d_units` i `repin3d_a1`. W grze podgląd liczy się przy każdym ruchu wskaźnika (web `:11583`, `:12138`), więc strzałki by się nawarstwiały.
   Poprawka: dodać przypadek z dwoma kolejnymi wywołaniami podglądu (np. ruch, potem atak) wygenerowany z weba; zaktualizować `orders.json`, `MANIFEST.sha256`, README i licznik przypadków.
3. `rust-port/renderer/tools/web_compare/README.md`, sekcja „Battle order arrows”, akapit „Equal depth”: liczby „MAE 14.07, 8 differences in `arrowDraw`” pochodzą z wcześniejszego układu sceny. Na końcowym kodzie bez poprawki `arrowDraw` w `battle_orders_preview` ma 4 różnice (zmierzone). MAE 14.07 też jest ze starych prostokątów ROI (raport Operatora to przyznaje); końcowy ROI `order@11:shaft` przy odwróconej kolejności daje 14.67. Poprawka: podać liczby dla końcowej sceny.

## Uwagi bez żądania poprawki

- Groty podglądu ataku nie mają ROI w żadnej scenie (wszystkie zbiegają się na jednym wrogu). Każda strzałka ma ROI trzonu, a grot pilnują porównanie obiektów i test danych. Operator to ujawnił.
- Okno gry nie woła funkcji strzałek (potwierdzone: brak wywołań w `src-tauri/src`; silnik zwraca `ManualModeNotPorted`). Poza zakresem tematu; propozycja osobnego tematu z raportu Operatora jest zasadna.

## Zakres diffu

15 plików, wszystkie w allowliście (`00-dispatch.md` z commita dispatchu). `gra/`, engine, view-model, client i `list_cache.rs` bez zmian. Progi bez zmian, sceny dopisane na końcu list. Kod: `gpu/battle.rs` (porządek tworzenia dla partii `orderLines`), w `battle/orders.rs` sam komentarz. Okno rysuje bitwę przez `battle_batches`, więc poprawka obejmuje też ścieżkę okna. Indeks węzła jest wiarygodnym porządkiem tworzenia (`Scene::push` tylko dokłada, usunięcie tylko odpina).

## TESTY (własne świeże worktree)

Kryterium 1 i 5:
- `run.sh` wszystkie sceny, medium i high: 107/107, rc 0.
- Klatki Rust 104 dotychczasowych scen wyrenderowane osobno z bazy: identyczne bajtowo, medium 104/104, high 104/104.
- Nowe sceny, MAE / SSIM: medium 0.35/0.9905, 0.32/0.9908, 0.31/0.9909; high 0.15/0.9941, 0.13/0.9943, 0.12/0.9944. ROI 44/31/23, w tym strzałek 14/10/5, wszystkie PASS.
- Każda z 18 strzałek usunięta osobno (`WEB_COMPARE_DROP_LABEL`), medium i high: wszystkie jej ROI czerwone, cała klatka PASS. Najmniejszy zapas: `battle_orders_target` `order@11:shaft`, MAE 8.71 (medium) i 8.44 (high) przy progu 8.
- Obejrzane pary klatek web/Rust trzech nowych scen (medium): zgodne.

Kryterium 2:
- `orders.json` wygenerowany od nowa z pinu 07d2fbd72: identyczny bajtowo (sha256 `cd7fd48f...e09f`), `sha256sum -c MANIFEST.sha256` OK.
- 25 własnych mutacji źródeł na `battle_order_arrows`: 24 czerwone (kolejność, kolory, cztery krycia, wymiary trzonu i grotu, wysokość, próg długości, atak-marsz, zakolejkowane, uciekający, martwy cel, brak czyszczenia strzałek stałych, nazwy, depthWrite), 1 przeżyła (ustalenie 2).
- Test kolejności jest za `feature = "gpu"`; CI go uruchamia (`cargo test --all-targets --features gpu`).

Kryterium 3:
- `order-color`: wszystkie 29 ROI strzałek czerwone (medium).
- `order-reversed`: `battle_orders_preview` i `battle_orders_target` czerwone (medium i high); `battle_orders` przechodzi, bo nic się tam nie nakłada.
- `WEB_COMPARE_BATTLE_DATA=1` (medium): brak strzałki i zły kolor czerwone we wszystkich trzech scenach, zła kolejność czerwona w dwóch z nakładaniem.

Kryterium 4: z wyłączonym `order_by_creation` sceny `battle_orders_preview` i `battle_orders_target` są czerwone; z poprawką zielone.

Bramki:
- renderer `cargo test`: 872 passed, 2 ignored; `--features gpu --test-threads=1`: 1025 passed, 3 ignored, 0 pominięć GPU.
- clippy 1.100.1 `-D warnings` (bez cech i gpu), `fmt --check`, `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `src-tauri --features gpu3d`: clippy rc 0, `test --lib` 440 passed, 14 ignored.
- `rust-port/client`: `cargo test` 293 passed, clippy rc 0.
- actionlint 1.7.12 na `rust-renderer.yml` (bez shellcheck): rc 0.
- `check-web-compare-high.mjs` 107/107, `git diff --check` rc 0.
- `bramki-przed-push.mjs` (szybkie): jedna czerwona, `clean-test-binaries-testy` (8 FAIL pod obciążeniem). Ponowne uruchomienie na tym samym commicie i na bazie: 85 ok, 0 FAIL. Temat nie rusza `tools/`, więc to niestabilność środowiska. `actionlint` i `shellcheck-sledzone` narzędzie zgłosiło jako niesprawdzone (brak narzędzi).
- Nie uruchamiałem: `frontend-v2-testy-node`, `bridge-contract-cjs`, natywnej aplikacji.

## ZMIANY/COMMIT
Brak (Evaluator nie poprawia i nie commituje). Worktree oceny i katalogi build usunięte.

BLOKADY: brak.
NASTĘPNY KROK: Obrona (ustalenia 1-3).
DEPLOY/PUSH: NIE WYKONANO
