# 35 Evaluator, runda 7/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania.
ZMIANY/COMMIT: oceniony 4776862a875b32206fd9fce5a00faa4b8d11a6d7; scalenie 70c2628dd9 (rodzice 018155ac42 i 0b7ffe755f). Nie poprawiałem kodu i nie commitowałem. Własny worktree usunięty.

## Scalenie i zakres
- `git show --remerge-diff 70c2628dd9`: jeden konflikt (`gpu3d/mod.rs`), obie strony zachowane, dodana tylko klamra zamykająca `notify_first_frame` i pusta linia.
- Diff względem 0b7ffe755f: `frontend-v2/src/**`, `src/gpu3d/{board_order.rs,mod.rs,runtime.rs}` i katalog runu. Zgodny z allowlistą. `lib.rs`, `rust-port/`, `.github/`, `gra/` bez zmian.
- Testy istniejące: tylko dodania (atrapy pomijają `boardUp`, sprzątanie DOM). Nic nie usunięte ani nie osłabione w treści.

## TESTY (moje pomiary)
| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 455 pass, 0 fail, 14 ignored |
| clippy z cechą (`--lib --tests`), `--lib`, `--no-default-features --lib` (-D warnings) | 0 / 0 / 0 |
| `cargo fmt --check`, `git diff --check` | 0 |
| `node --test`, 102 pliki `*.test.mjs` | 988: 981 pass, 0 fail, 7 skip; `duration_ms` 481385 |
| typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n | 0 |
| check-new-code-en `--base 0b7ffe755f --head HEAD` | 0 trafień (2 dopuszczone) |
| `bramki-przed-push.mjs --base 0b7ffe755f` | szybkie zielone; długie i tylko-CI nieuruchomione |
| bridge_contract | nie dotyczy (`lib.rs` bez zmian) |

Mutacje (wszystkie przywrócone):
- usunięte `beginMap3dBoard('create', …)`: 8 testów czerwonych;
- usunięte `reportMap3dBoard(true)`: testy 9 i 10 czerwone;
- usunięte przekazanie `showMap3dBoard` do przełącznika widoku: testy 3, 4, 6, 10 czerwone;
- usunięty filtr generacji: 1 czerwony;
- `stacking_order(true,true)` odwrócone i `first_frame.as_deref()` zastąpione `None`: 5 testów Rust czerwonych.

## Kryteria końca
- K1 (tabela.md): spełnione; numery linii main.ts w tabeli są nieaktualne (uwaga).
- K2 (test przez prawdziwy main.ts, czerwienieje): spełnione. Czerwony przebieg nie kończy się jednak od razu (ustalenie 1).
- K3 (testy nieosłabione, bramki zielone): spełnione; regresja czasu testów (ustalenie 1).

## Ustalenie 1: temat spowalnia 11 istniejących plików testów o ok. 90 s każdy
Plansza uzbraja `window.setTimeout(hideMap3dBoard, 90_000)` (`main.ts:208`, `:236`). Testy jsdom, w których pierwsza klatka nie przychodzi, zostawiają ten timer i interwał licznika (`ui/mapLoadingOverlay.ts:227`). Proces testu żyje do upływu limitu. Usunięcie elementu z DOM w `boot()` ich nie zatrzymuje.

Czas pojedynczego pliku: z `main.ts` z bazy 0b7ffe755f → ze stanem tematu:

| Plik | Baza | Temat |
|---|---|---|
| main.mapView | 1,3 s | 91,7 s |
| main.nextArmy | 11,0 s | 100,7 s |
| main.cameraFocus | 5,3 s | 92,7 s |
| main.cameraKeys | 6,5 s | 91,1 s |
| main.cityList | 7,4 s | 93,3 s |
| main.diploList | 14,4 s | 98,2 s |
| main.saveKeys | 13,8 s | 98,5 s |
| main.mapState | 15,4 s | 105,7 s |
| controller/cityAttack | 12,8 s | 95,6 s |
| controller/cityPick | 15,6 s | 102,6 s |
| main.cityPanel | 125,4 s | ponad 200 s (przerwane moim limitem; w pełnym przebiegu przeszedł) |

Próba naprawy (tymczasowa, cofnięta): dopisane `test.after(() => W.close());` daje `main.mapView` 2,2 s (8/8) i `main.nextArmy` 11,4 s (8/8). Pozostałych 9 plików z tą poprawką nie mierzyłem.

Ten sam mechanizm sprawia, że przy czerwonym `main.map3dBoard` proces nie kończy się w 90 s (rc=124 po wypisaniu `not ok`).

## Uwagi (bez wymaganej poprawki)
- `notify_first_frame` stosuje `Event::FirstFrame` bez sprawdzenia generacji (wniosek statyczny z rundy 6, NIE_ZMIERZONO).
- `tabela.md`: nieaktualne numery linii main.ts; próbne scalenie z `claude-wip/d2-gen-ekran` opisane w raporcie 34 (nie powtarzałem).
- Natywny z-order, fokus i widoczność planszy, także z oknem paneli i komunikatu z wip (należy do okna 3D): NIE_ZMIERZONO.

## BLOKADY
Brak.

## RUNDY
7/10.

## NASTĘPNY KROK
Obrona: ustalenia 1 i 2, potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO

## Ustalenia do naprawy
1. Testy w `src-tauri/frontend-v2/src/` (`main.mapView.test.mjs:16`, `main.nextArmy.test.mjs:18`, `main.map3dBoard.test.mjs:18`, `main.cityPanel.test.mjs:19`, `main.cityList.test.mjs:17`, `main.cameraFocus.test.mjs:16`, `main.cameraKeys.test.mjs:18`, `main.diploList.test.mjs:17`, `main.mapState.test.mjs:17`, `main.saveKeys.test.mjs:20`, `controller/cityAttack.test.mjs:18`, `controller/cityPick.test.mjs:18`): zamknąć okno jsdom w `test.after` (`window.close()`), żeby timer 90 s i interwał planszy nie trzymały procesu. Bez zmiany asercji i bez zmiany limitu w produkcie. Oczekiwane: czasy jak w bazie, a czerwony przebieg `main.map3dBoard` kończy się od razu.
2. `src-tauri/src/gpu3d/mod.rs:112` („payload: none”) i `src-tauri/frontend-v2/src/controller/mapView.ts:19` („no payload”): komentarze są nieprawdziwe. Zdarzenie niesie `{ sessionGeneration }`; poprawić po angielsku.
