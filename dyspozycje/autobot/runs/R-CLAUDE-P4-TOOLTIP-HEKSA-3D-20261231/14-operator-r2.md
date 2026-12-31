STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: panel heksu na mapie 3D jak w webie (pin 07d2fbd72); runda 2: karta w języku angielskim bez polskich etykiet, polska bez zmian.
ZMIANY/COMMIT: kod w 992de9624659b1c6a23596fa597b9ce5a0412e5e (rodzic 57e80087e), 5 plików:
- locales/en/data.ftl
- locales/en/session.ftl
- locales/pl/session.ftl
- src-tauri/frontend-v2/src/ui/hexContextText.ts
- src-tauri/frontend-v2/src/controller/hexContext.test.mjs
Ten raport i 13-final-control-r1.md (dotąd nieśledzony) idą osobnym commitem w katalogu tematu.

## Ustalenia Final Control z rundy 1

1. Warunek dla orkiestratora (`locales/**` w allowliście): NIE DOPISANE w `00-dispatch.md`. W pliku jest tylko wersja z commita 5f67b59e5, a sam allowlisty nie rozszerzałem. Pliki w `locales/**` zmieniłem, bo punkty 2 i 3 zadania rundy 2 wskazują je wprost. Do zrobienia przez orkiestratora przed Evaluatorem: dopisek w dispatchu albo odrzucenie tych zmian.
2. NAPRAWIONE. `locales/en/data.ftl`: `data-resource-ruda_miedzi` = Copper ore, `data-resource-las_drewno` = Forest (wood), `data-resource-trzoda_krowa_swinia` = Livestock (cow/pig), `data-resource-konie` = Horses, `data-resource-bydlo` = Cattle.
3. NAPRAWIONE. `hexContextText.ts`, `dataLabelText`: rozpoznaje podpowiedź o ukrytym złożu, tłumaczy nazwę złoża i epokę (`valueLabel`, klucze `val-stone`, `val-bronze`, `val-iron`). Nowe klucze w `locales/{pl,en}/session.ftl`: `hex-hidden-deposit` i `hex-hidden-deposit-era-number`.
4. NAPRAWIONE. Nowy test w `hexContext.test.mjs`: pięć etykiet i trzy podpowiedzi (cyna, żelazo, węgiel). Sprawdza dokładne teksty PL, dokładne teksty EN, brak polskich liter i słów w całej karcie EN oraz powrót do PL bez zmian. Przed poprawką test był czerwony (9 pass, 1 fail), po poprawce 10/10.

## Uwaga o parytecie

Węgiel ma w danych `metal_deposit_min_era.wegiel = 8`, epoka 8 nie ma nazwy, a węgiel jest na liście `nigdy_widoczne`. Web (`gra/src/game/resource-access.ts:114-115`) i silnik (`active_access.rs:128-129`) składają wtedy tekst "widoczne od epoki epoki 8". PL zostawiłem 1:1 jak w webie (podwójne "epoki"). EN brzmi "Coal — hidden (visible from era 8)". Czy ten tekst poprawiać w webie, to osobny temat R-WEB dla orkiestratora.

TESTY:
- `npm run typecheck`, `typecheck:harness`, `check`, `harness:i18n`: rc 0. Pierwszy `typecheck` wykazał 2 błędy typów w moim nowym kodzie, poprawione przed commitem.
- `node --test` wszystkie `*.test.mjs` w `frontend-v2/src` i `frontend-v2/tools`: 907 testów, 901 pass, 0 fail, 6 skipped (runda 1: 906 / 900 / 0 / 6).
- `node --test tools/*.test.mjs`: 593/593.
- `cargo fmt --check` w `src-tauri` i `rust-port/engine`: rc 0.
- `cargo test --no-fail-fast --features gpu3d` w `src-tauri`: 404 passed, 0 failed, 14 ignored. Pierwsze uruchomienie przerwał mój limit czasu w trakcie budowy (rc 124), powtórka przeszła.
- `cargo test` w `rust-port/engine`: NIE_URUCHOMIONE w tej rundzie. Od 57e80087e nie zmienił się żaden plik `.rs`, a Rust osadza z katalogów tylko `common.ftl` i `menu.ftl`, których nie ruszałem (`rust-port/i18n/src/lib.rs`). Final Control na 57e80087e zmierzył 5992 passed, 0 failed.
- `node tools/i18n/check-new-code-en.mjs --base 5f67b59e5 --head 992de9624`: 0 trafień, 3 ostrzeżenia w plikach z rundy 1.
- `git diff --check`: rc 0. Brak zmian w `gra/`, `Cargo.toml` i `Cargo.lock`.
- Widok na prawdziwym Windows/GPU: NIE_ZMIERZONO.
- `.target` usunięty po bramce.

BLOKADY: brak dla kodu. Otwarte formalnie: brak `locales/**` w allowliście dispatchu (punkt 1).
RUNDY: 2/10.
NASTĘPNY KROK: orkiestrator dopisuje allowlistę, potem Evaluator i Final Control. Z rundy 1 zostaje do osobnej rejestracji ryzyko, że `hex_context.rs` nie podnosi okna `main` nad `map3d` (natywnie NIE_ZMIERZONO).
DEPLOY/PUSH: NIE WYKONANO
