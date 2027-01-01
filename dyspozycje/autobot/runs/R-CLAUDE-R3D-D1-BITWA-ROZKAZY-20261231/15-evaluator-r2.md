STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.
RUNDY: 2/10
OCENIANY COMMIT: 066347e1f1d69599962cdcaac53929b3ed89d2ff (scalenia a3a5349146 i 3cae01812f; commit 066347e1f1 to sam raport)

Werdykt: wszystkie kryteria końca spełniają się w moim pomiarze po scaleniu. Nie znalazłem wady do naprawy, Obrona nie jest potrzebna.

## Zakres diffu

- Próbne scalenie `HEAD` z wip `042b459c79` daje 20 plików ponad wip, wszystkie w allowliście. `rust-port/renderer` i `rust-renderer.yml` w wyniku są identyczne z `HEAD`. `gra/`, engine, view-model, client, `list_cache.rs` i progi bez zmian.
- Przeczytany `--remerge-diff` obu scaleń: konflikty w tych samych 7 plikach (wszystkie w allowliście), obie strony zachowane. `SCENES` i krok high po 124, `ROI_SCENES` 121, `BOARDS` 20.
- W kodzie gry (`src/`) temat wnosi porządek tworzenia partii `orderLines` (`gpu/battle.rs`) i sam komentarz w `battle/orders.rs`.
- `git fetch`: wip to teraz `7c583cc356`. `git merge-tree` z `HEAD`: rc 0, bez konfliktów; od `042b459c79` w `rust-port` zmienił się tylko silnik.

## Kryteria końca (własne świeże worktree)

| kryterium | pomiar | wynik |
|---|---|---|
| 1. Sceny z każdym rodzajem strzałki, ROI, run.sh | `run.sh all` medium i high: po 124 sceny, rc 0, każda `frame=PASS roi=PASS reference=PASS`. ROI w scenach rozkazów 44 / 31 / 23, w tym strzałek 14 / 10 / 5 | spełnione |
| 1. Każdy ROI czerwienieje po usunięciu strzałki | 18 strzałek usuwanych pojedynczo, medium i high (36 klatek): wszystkie ROI usuniętej strzałki czerwone, cała klatka PASS. Najmniejszy zapas: `battle_orders_target` `order@11:shaft`, MAE 8.71 (medium) i 8.44 (high) przy progu 8 | spełnione |
| 2. Test danych | `orders.json` wygenerowany od nowa z pinu 07d2fbd72: identyczny bajtowo (sha256 `645cba81...4882`), `sha256sum -c` 3/3. Mutacje źródeł 9/9 czerwone (brak porządku tworzenia, odwrócony, brak czyszczenia podglądu, kolor, krycie, zakolejkowana jak natychmiastowa, szerokość trzonu, kolor przy wrogu na polu, kolor podglądu grupy) | spełnione |
| 3. Negatywy: brak strzałki | jak w 1; z `WEB_COMPARE_BATTLE_DATA=1` (medium) strona czerwona w 3/3 scenach | spełnione |
| 3. Negatywy: zły kolor | `order-color` czerwony w 3 scenach, medium i high; z DATA=1 czerwony 3/3 | spełnione |
| 3. Negatywy: zła kolejność | `order-reversed`: `preview` i `target` czerwone (medium i high, DATA=1 też); `battle_orders` przechodzi, bo nic się tam nie nakłada | spełnione |
| 4. Poprawka w rendererze, przed i po | bez `order_by_creation`: `preview` 4 różnice `arrowDraw`, ROI MAE 14.67; `target` `wrong: 2`, ROI MAE 9.78. Z poprawką PASS | spełnione |
| 5. Dotychczasowe sceny identyczne bajtowo | baza wip `042b459c79`, 121 scen, pliki `rust*.png`, `map.json`, `scene.json`: medium 392 pliki / 0 różnic, high 424 / 0 | spełnione |

Obejrzane zestawienie web/Rust trzech scen rozkazów (medium): strzałki po obu stronach zgodne na oko.

## Ustalenia z rundy 1 po scaleniu

- Funkcje portu wyłączone na kopii: sam `refresh` daje 0/7, 3/6, 3/5; sam podgląd 3/6 i 2/5 (`battle_orders` przechodzi, bo nie ma podglądu); oba 0/7, 0/6, 0/5. Sceny czerwone.
- Usunięte `clear_order_preview` przed ponownym rysowaniem: czerwony test danych.
- Liczby w README „Equal depth” zgadzają się z pomiarem.

## Negatywy innych tematów po scaleniu (medium)

`ram-still`, `shot-flat`, `DROP_LABEL=tower`, `no-rubble`, `wrong-hp`: wszystkie rc 1, klatka PASS, ROI FAIL.

## TESTY (bramki)

- renderer `cargo test --features gpu -- --test-threads=1`: 1033 passed, 0 failed, 3 ignored; bez cech: 878 passed, 2 ignored.
- clippy 1.100.1 `-D warnings` (bez cech i gpu), `fmt --check`, `cargo +1.88 check --all-targets --features gpu`: rc 0. Brak `allow(clippy::chunks_exact_to_as_chunks)`.
- `src-tauri --features gpu3d`: clippy rc 0, `test --lib` 476 passed, 14 ignored.
- `rust-port/client` `cargo test`: 299 passed, 0 failed.
- `bramki-przed-push.mjs` (szybkie): 22 zielone, rc 0, w tym `i18n-kod-en`, `actionlint`, `shellcheck-sledzone`, `frontend-v2-testy-node`.
- `check-web-compare-high.mjs` 124/124; `web-compare-pin.test.mjs` 3/3; `git diff --check` (rust-port, .github) rc 0.
- Nie uruchamiałem: client clippy, `bridge-contract-cjs`, `gpu3d-lokalnie`, `check-reference.sh`, natywnej aplikacji.

## Uwagi (bez żądania poprawki)

1. Okno gry nie woła funkcji strzałek (brak wywołań w `src-tauri/src` i `rust-port/client/src`). Opisane w kodzie i README; poza allowlistą.
2. Groty pod wspólnym czubkiem nie mają ROI; każda strzałka ma ROI trzonu, a grot pilnują porównanie obiektów i test danych.
3. Integracja: kolejne tematy bitwy dopisują sceny na końcu tych samych list, więc po ich wejściu do wip trzeba ponownie sprawdzić scalenie i powtórzyć bramki.

## ZMIANY/COMMIT

Brak zmian w kodzie i brak commita. Dodany tylko ten raport (nieśledzony). Worktree oceny i bazy oraz katalogi build usunięte.

BLOKADY: brak.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
