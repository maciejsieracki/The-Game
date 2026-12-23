# DISPATCH R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 8)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 8); zwolnił się slot po D3-6. Poz. 4 czeka na poz. 3 (bridge_contract); poz. 7 czeka na decyzję o formacie DTO zgłoszoną w D3-6.
BAZA: 3ee3b54341c29615ddc5485a54ec151070955978 (wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72, gra/src/map/deposit-era.ts: isDepositVisible (węgiel nigdy; inaczej currentEra >= zlozeMinEra, domyślnie z METAL_DEPOSIT_MIN_ERA), visibleZloze zwraca nazwę albo undefined. Nakładka złóż: syncResourceOverlayAtHex main.ts:3199 i dalej (overlayDepositEra).
- Port: HexDynDto.zloze (view-model/src/map.rs:148) to surowe zloze (engine/src/domain/map_view.rs:372). Luka G1 jest opisana w renderer/src/improvements/sync/mod.rs:31-34; renderer ma wejście ExternalInputs::zloze_hidden, a wyszukiwanie znalazło jego wypełnianie tylko w testach.
- Stan silnika ma deposit_min_era (playable.rs:362, playable_map_gen.rs:288-307). is_deposit_visible istnieje w mapgen::params; resource_access/active_access.rs:84 i 125 przekazuje zloze_min_era: None.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i odpowiedź z liniami: która epoka steruje widocznością w webie (czyja, dokładnie który odczyt w overlayDepositEra), kiedy obraz się odświeża po zmianie epoki, co widzi okno 3D portu dziś dla złoża ukrytego. Rejestr mówi "wg technologii gracza"; obowiązuje to, co robi web.

## GOAL
DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela reguły web -> port z liniami (metale, węgiel, zlozeMinEra z danych heksa, brak złoża, lama jeśli dotyczy: tylko opis, jeśli to inna reguła).
2. Regułę liczy silnik jedną funkcją (istniejącą is_deposit_visible); renderer nie dostaje własnej kopii reguły.
3. Test silnik -> DTO (-> renderer, jeśli da się w client): ta sama mapa przed i po zmianie epoki gracza komendami/turami silnika albo publicznym API stanu; złoże żelaza/miedzi ukryte, potem widoczne; węgiel nigdy; sąsiednie heksy bez zmian. Dwaj gracze w różnych epokach widzą różnie.
4. Inni odbiorcy pola zloze (podświetlenie budowy, plony, tooltip, front) nie tracą danych, których web im daje: lista odbiorców i wynik sprawdzenia.
5. Złoże ukryte nie wycieka w DTO innym polem mapy, o ile web też go nie pokazuje; jeśli wyciek istnieje i jest poza zakresem, opisz.
6. Test czerwienieje po mutacji; rozmiar DTO w istniejącym limicie; bridge_contract zielony; ewentualna zmiana drutu tylko addytywna.

## ALLOWLISTA
rust-port/engine/src/domain/render_frame.rs, map_view.rs, dto_bridge.rs (tylko widoczność złóż); rust-port/view-model/src/map.rs (gdy potrzebne pole); src-tauri/src/render_payload.rs i dekoder frontu tylko przy zmianie drutu; rust-port/renderer/src/** wyłącznie wczytanie gotowej wartości z DTO; testy engine, view-model, client, renderer; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223/.
NIE: rust-port/engine/src/domain/mapgen/** (D4), siege_* i bridge.rs (trwająca poz. 3), rust-port/client/tests/bunt_oblezenie_silnik.rs (poz. 5), src-tauri/src/gpu3d/** (D2), podświetlenie budowy render_frame.rs:1473/1516 (osobna poz. 23), zasady dostępu do zasobów (D6), gra/.

## BRAMKI
engine: testy dotknięte + bridge_contract + p4_364_render_frame + p4_1b_map_view; view-model, client, renderer (bez gpu i z gpu) jeśli dotknięte; src-tauri --lib jeśli render_payload; clippy, fmt, git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz przyjęcia, że okno 3D pokazuje lub ukrywa złoże, bez prześledzenia ścieżki sesji do rysowania. Zakaz testu, który wstrzykuje zloze_hidden zamiast wziąć je z silnika.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.
