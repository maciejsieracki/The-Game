STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w `SiegeBattleErrorDto`.
ZMIANY/COMMIT: commit tematu z tą rundą (baza: 8f33fcbbda, gałąź claude-wip/d6-zajecie-miasta, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie). Zmienione pliki:
- src-tauri/frontend-v2/src/controller/cityAttack.ts: po `start_siege_storm` odpowiedź z `siegeBattle.noBattleCapture` kończy szturm komunikatem o zajęciu miasta (`showCaptureReportNotice`, tytuł `ccn-city-captured`), bez sprawdzania 3D, bez `focus3d` i bez `abort_siege_battle`. Web: `captureCityWithoutBattle` (gra/src/main.ts:36368 @07d2fbd72) i `showCityCaptureNoticeDeferred` (main.ts:12760, wywołanie :36376-36379).
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs: fake silnika zwraca `noBattleCapture` przy `rust.noBattle`; nowy test „a city taken without a battle…"; oczekiwany tekst `storm-no-defenders` zaktualizowany w obu językach.
- locales/pl/city-attack.ftl i locales/en/city-attack.ftl: `storm-no-defenders` bez fałszywego zdania „zajęcia miasta bez bitwy jeszcze nie ma w tej wersji gry".
Uwaga o ścieżce: pliki ftl leżą w katalogu `locales/` na korzeniu repo, nie w `src-tauri/frontend-v2/locales` jak w dopisku dispatchu. Zmieniono te pliki, bo czyta je test i main.ts; nie dodano żadnych nowych plików. Brak zmian w Rust, gra/, DTO klatki, rendererze i main.ts.
Nie zmieniano: ui/cityCaptureNotice.ts (tylko import), main.ts.
TESTY:
- `node --test src/controller/cityAttack.test.mjs` (w src-tauri/frontend-v2): 21/21 ok, w tym nowy test (ok 15) i test tekstów STORM_TEXTS (ok 21).
- `npx tsc --noEmit` (src-tauri/frontend-v2): EXIT 0.
- `cargo +1.100.1 test --locked -p civ-engine --test bridge_contract` (rust-port/engine, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): 66 passed / 0 failed, EXIT 0. Target usunięty po teście.
- `node tools/i18n/check-new-code-en.mjs --base 3b5257c767`: 0 trafień, 367 linii w zakresie (stan zatwierdzonych commitów; nowe linie tej rundy po commicie do sprawdzenia ponownie).
- `git diff --check`: EXIT 0.
- NIE SPRAWDZONO: harness DOM (`npm run harness`), clippy, fmt, pełny cargo test silnika, testy klienta, bramki-przed-push, weryfikacja w przeglądarce/natywnym oknie (zakaz uruchamiania Tauri). Brak zmian w Rust, więc pełny test silnika nie był potrzebny do tej poprawki.
BLOKADY:
- Komunikat nie ma przycisku „Wejdź do miasta" (web: `onEnterCity: openCityPanelForPlayer`). Wymaga przekazania `openCityPanel` z main.ts, które jest poza allowlistą tej rundy. Dlatego użyto wariantu z jednym przyciskiem „Zamknij" (`showCaptureReportNotice`). Otwarte: D2-53 (SZTURM-PODSUMOWANIE-MAPA) albo rozszerzenie allowlisty o main.ts.
- Komunikat nie niesie bilansu zdobycia (`reportRows` w webie z `buildCityCaptureReportRows`): DTO `CityCaptureResultDto` nie zawiera gotowych wierszy, a front nie ma ich odpowiednika. Otwarte: D2-53.
- Gdy zdobycie bez bitwy eliminuje cywilizację (`capture.eliminatedOwnerId`), komunikat pokazuje zwykły tytuł „Miasto zdobyte", a nie „ELIMINACJA!" z nazwą cywilizacji (web: `eliminatedCivLabel`). Front nie ma etykiety cywilizacji w tej odpowiedzi. Otwarte: D2-53 lub D6-30 zależnie od decyzji.
- Odświeżenie mapy 3D po zajęciu bez bitwy (web: `refreshMapAfterCityCapture`, main.ts:36270) nie zostało dodane i nie zweryfikowano, czy istniejący sygnał `state-changed` wystarcza. Poza allowlistą (gpu3d). Otwarte: D2-53.
- Pozostałe ustalenia Evaluatora z rundy 1 (tabela K1, syncStackRuchLeft D6-53, religia, playerEverOwnedCityByOwner, zawężenie właściciela spoza players D6-30) NIE były przedmiotem tej rundy i pozostają otwarte zgodnie z raportem obrony 12-obrona-r1.md.
RUNDY: 2/10; poprzedni werdykt Evaluatora: FAIL (runda 1); decyzja wymagana w r1 dla zarzutu 2 (allowlista) rozstrzygnięta przez dopisek dispatchu RUNDA 2, wykonana w tej rundzie.
NASTĘPNY KROK: Evaluator i Final Control na nowym commicie (ocena punktu 1 dopisku oraz ustaleń 1, 3, 5 rundy 1 jako otwartych); decyzja orkiestratora o pozostałych blokadach UI (przycisk „Wejdź do miasta", bilans, eliminacja, odświeżenie mapy).
DEPLOY/PUSH: NIE WYKONANO
