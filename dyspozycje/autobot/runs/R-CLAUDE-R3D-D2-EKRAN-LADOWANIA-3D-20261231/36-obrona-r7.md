# 36 Obrona, runda 7/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania; w tej turze naprawa dwóch ustaleń Evaluatora.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. W 12 wskazanych plikach dodane `test.after(() => W.close());` (lub `dom.window.close()`) zaraz po utworzeniu okna jsdom, np. `main.mapView.test.mjs:27`. Asercje i limit 90 s w produkcie bez zmian. Czasy (pełny przebieg po 3 pliki naraz; poprzednio według Evaluatora ok. 91-106 s): mapView 2,7 s, nextArmy 13,0 s, cameraFocus 3,6 s, cameraKeys 4,7 s, cityList 7,4 s, diploList 15,1 s, saveKeys 12,6 s, mapState 15,7 s, cityAttack 12,4 s, cityPick 15,5 s, map3dBoard 3,0 s. cityPanel osobno: 130 s, a z `main.ts` z bazy 0b7ffe755f 122 s (27/27 w obu). Czerwony przebieg: po mutacji `reportMap3dBoard(true)` `main.map3dBoard` kończy się w 1,5 s z rc=1 (testy 9 i 10 czerwone); mutacja cofnięta z kopii pliku. Pozostałe pliki testów nie pokazały narzutu rzędu 90 s.
2. PRZYJMUJĘ. `src-tauri/src/gpu3d/mod.rs:112-113` i `src-tauri/frontend-v2/src/controller/mapView.ts:19-22` mówią teraz „payload `{ sessionGeneration }`”, zgodnie z `first_frame_payload` (`mod.rs`, `serde_json::json!({ "sessionGeneration": session_generation })`).

## ZMIANY/COMMIT

Commit 5670cf99d7432ce65d2293ef62ea3228c5503fe5: 12 plików `*.test.mjs`, `controller/mapView.ts` (komentarz), `gpu3d/mod.rs` (komentarz). Raporty 35 i 36 w następnym commicie.

## TESTY

| Bramka | Wynik |
|---|---|
| `node --test`, 102 pliki `*.test.mjs` (jawna lista) | 988: 981 pass, 0 fail, 7 skip |
| `cargo test --features gpu3d --lib` (1.100.1) | 455 pass, 0 fail, 14 ignored |
| clippy `--features gpu3d --lib --tests`, `--no-default-features --lib` (-D warnings) | 0 / 0 |
| `cargo fmt --check`, `git diff --check` | 0 |
| typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n | 0 |
| check-new-code-en `--base 0b7ffe755f --head 5670cf99d7` | 0 trafień (2 dopuszczone) |
| `bramki-przed-push.mjs --base 0b7ffe755f` | kod 0, szybkie bramki zielone |
| bridge_contract | nie dotyczy (`lib.rs` bez zmian) |

Pełny `node --test` przebiegł przed przełamaniem długiej linii komentarza w `mapView.ts`; bramki frontu (typecheck, check, bramki-przed-push) przebiegły po nim.

NIE URUCHOMIONO: bramki długie i tylko-CI (`--pelne`, harness w Chromium, MSRV, Windows).
NIE_ZMIERZONO: natywny z-order, fokus i widoczność planszy.

## BLOKADY

Brak.

## RUNDY

7/10.

## NASTĘPNY KROK

Final Control, potem integracja orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
