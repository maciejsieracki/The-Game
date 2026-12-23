STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223
GOAL: mapa 3D domyślnie przy gpu3d; gracz przełącza 2D/3D w trakcie gry w obie strony, wybór przetrwa restart.
ZMIANY/COMMIT: 85128744ade6d0b6cc35b7befa009426ab59fde5 (gałąź claude-wip/d2-przelacznik-b, rodzic 8a0abe606, baza d2d838efc)
- main.ts: ten sam przycisk z części A montowany w sekcji Ustawienia widoku sesji (luka 1: w grze go nie było); po zdarzeniu map-view://changed ponowne get_map_view (luka 2: przycisk oferował 3D po awarii okna); jedno get_map_view po podpięciu nasłuchu (luka 3: zgubione zdarzenie przy starcie).
- main.mapView.test.mjs: 8 nowych testów na faktycznym main.ts (jsdom, atrapa Tauri).
- settings.rs: tylko nowy test zapisu wyboru i odczytu z pliku; kod produkcyjny Rust bez zmian.
- runs/R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223/tabela-przelacznik.md: 12 wierszy z dowodami i mutacjami.
TESTY (PRZED -> PO):
- node --test (find src tools): 209/209 -> 217/217; tsc --noEmit: 0 -> 0 błędów
- cargo test --features gpu3d --lib: 96 passed, 1 ignored -> 97 passed, 1 ignored
- cargo test --lib: 21 -> 22 passed
- PO: clippy --all-targets -D warnings -A clippy::incompatible_msrv z gpu3d i bez: 0; cargo fmt --check: 0; git diff --check: czysto
- test:i18n pominięty: locales bez zmian
- mutacje: main.ts z bazy 8/8 czerwone; bez montażu w grze 7 czerwonych; stary nasłuch: T5; bez odczytu po listen: T6
BLOKADY: brak
UWAGI:
- Zachowanie w natywnym oknie: NIE_ZMIERZONO (zgodnie z dispatchem).
- Miejsce w grze: Ustawienia, bo dispatch A wskazał „pasek mapy/ustawienia". Panel jest domyślnie zwinięty, więc przycisk widać po jego rozwinięciu.
- focus_map3d nadal nieużywane przez front. Do decyzji właściciela, jeśli ma tak być: czy po starcie gry okno 3D ma samo wychodzić na wierzch (zabrałoby fokus oknu main).
- Komentarz w ui/languageSwitch.ts („language is its only entry") jest nieaktualny; plik poza allowlistą.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
