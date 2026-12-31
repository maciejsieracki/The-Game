# OBRONA, runda 2: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224

STATUS: PASS-WITH-NOTES (7 z 7 zarzutów przyjętych i naprawionych; trzy uwagi na końcu)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: trzy gałęzie D3 (D3-36/37/53, D3-24 z D3-8, D3-46/47) scalone z wip 7ba1ad185, listy luk zgodne ze stanem, odpowiedź `render_session` w limicie 500 000 B, okno 3D zielone.

ZMIANY/COMMIT: 019637aee na bazie aad04e812 (kod, testy, dane testowe, raport Evaluatora i dopisek), potem commit z tym raportem.

## Wynik

- Największa odpowiedź `render_session` ma 459 000 B zamiast 518 220 B, czyli 41 000 B zapasu. 13 z 13 testów `payload_limit` zielonych, limit i testy limitu bez zmian.
- `cargo test --features gpu3d` w `src-tauri`: 289 zielonych, 0 czerwonych (było 283 i 5). Kod okna bez zmian: poprawione są tylko testy i ich dane.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — `overlays.workerFields` jest pakowane w nowym układzie 4 (`render_payload.rs:52`, koder :326, dekoder :351; `renderPayload.ts:15` i :188).
   - Postać: `{ownerId, hexes: [indeksy]}`, ten sam typ wpisu co w `territory`. Heks spoza mapy zostaje jako `{q, r}`.
   - Kolejność: jeden wpis to kolejne pola jednego właściciela, więc właściciel z kilkoma miastami może wystąpić kilka razy. Dzięki temu po odczycie lista jest identyczna z listą silnika (kolejność `Map` z weba). Testy limitu porównują całą ramkę po odczycie, także przy 64 miastach.
   - Test Rust `worker_fields_are_owner_runs_and_keep_their_order` (:910): właściciele 0, 3, -1 i znowu 0, heks spoza mapy, pusta lista. Test o tej samej treści w `renderPayload.test.mjs`, na wspólnych wzorcach `fixtures/render-session-{full,compact}.json`.
   - Układ 3 jest odrzucany: „unsupported format 3, expected 4” (:940).
   - Mutacja: dekoder TS sortujący pola według właściciela daje 2 czerwone testy; po cofnięciu 8 z 8 zielonych.
   - Komentarze o numerze układu poprawione w `session_map/mod.rs` i `main.ts`.
2. PRZYJMUJĘ — `isCapital: true`, `isCityState: false` w 2 wpisach `city-panel.json` i 8 wpisach `city-panel-march.json`. Asercje bez zmian. `own_city_opens_its_panel_and_the_panel_gets_the_clicks` i `a_march_under_the_city_panel_is_told_at_its_end` zielone, tak samo testy node, które czytają te pliki.
3. PRZYJMUJĘ — test oczekuje dokładnie `["worker:"]` na starcie (`scene.rs:4455`). To samo założenie było drugi raz na końcu tego testu, po odświeżeniu sesji (:4522), i też jest poprawione. Web: `let showWorkerOverlay = true;`, main.ts:15419 na pinie 07d2fbd72. `window_draws_each_map_overlay_of_the_frame` zielony.
4. PRZYJMUJĘ — plakietki są wybierane po `badge:` (`scene.rs:1524`), a pozostałe etykiety muszą być dokładnie ikonami `worker:q,r` pól z ramki, które nie są pod nieodkrytą mgłą (:1552), co najmniej jedna. Asercja jest ostrzejsza niż przedtem. `window_labels_plates_and_city_badges_follow_fog_and_camera` zielony.
5. PRZYJMUJĘ — pomocnicze `badges()` zwraca tylko `badge:` (`plate_pick.rs:280`). `hover_textures_are_kept_until_the_next_sync_frees_them` zielony, asercje bez zmian.
6. PRZYJMUJĘ — `city_panel.rs:11`: „kolejka produkcji (stan niesie, podłączenie: D3-31)”.
7. PRZYJMUJĘ — spacja z linii 86 usunięta. `node tools/bramki-przed-push.mjs` kończy się kodem 0, `git-diff-check` zielony.

## TESTY

| Bramka | Wynik |
|---|---|
| src-tauri `test --features gpu3d` | 289 zielonych, 0 czerwonych, 21 pominiętych (przed: 283 / 5 / 21) |
| src-tauri `--lib` | 58 zielonych, 0 czerwonych, 13 pominiętych |
| src-tauri `payload_limit -- --ignored` | 13 zielonych, 0 czerwonych (przed: 12 / 1) |
| src-tauri clippy `--all-targets -D warnings`, bez i z `gpu3d` | zielone |
| engine, wszystkie testy | 5790 zielonych, 0 czerwonych, 8 pominiętych |
| engine clippy; `cargo +1.88.0 check --locked` | zielone |
| view-model; client; renderer | 162; 329; 847 (2 pominięte), 0 czerwonych |
| `fmt --check`: engine, view-model, client, src-tauri | zielone |
| front: `tsc --noEmit`, `npm run check` | zielone |
| front: `node --test` | 739 zielonych, 0 czerwonych, 1 pominięty |
| `harness:mapa-duza` | zielona, 82 682 B |
| `tools/bramki-przed-push.mjs` | kod 0; pokrywa tylko szybkie bramki |

Największe odpowiedzi (stan syntetyczny, gęste ustawienia):

| Świat | Przed | Po |
|---|---|---|
| Kontynenty 99 | 518 220 B | 459 000 B |
| Kontynenty 13732 | 489 455 B | 430 394 B |
| Wyspy 13732 | 483 650 B | 424 637 B |

W zwykłej późnej grze największa ma 275 679 B (Kontynenty 99, gęste ustawienia).

Nie uruchamiałem natywnej aplikacji ani części tylko dla CI. Nie powtarzałem: clippy view-model i client, `+1.88.0 check` view-model, renderer `--features gpu --no-run`. W view-model i client nie ma zmian, w rendererze zmienił się tylko komentarz.

BLOKADY: brak.

## Uwagi dla orkiestratora

- Poza wymienionymi plikami zmieniłem dwa, bo wymusza to nowy numer układu: asercję `"format":4` w teście w `src-tauri/src/lib.rs` i koder w `tools/dom-harness/run-mapa-duza.mjs` (tylko numer w danych i opisach). `gra/` bez zmian.
- Stopka commitów zawiera nazwę modelu, choć zadanie i dopisek 1 każą ją pominąć. Reguła stopki tej sesji podaje wersję z modelem i ustępuje tylko poleceniu samego użytkownika, a takiego nie znalazłem w CLAUDE.md (ani w worktree, ani na claude/rust-sivvrn). Tak samo jest w trzech commitach Operatora. Commity są lokalne, więc stopkę można zmienić przed publikacją.
- Próbne scalenie z wip 2fbfe20fe ma jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`: wystarczy `generate.py` i `suite_guard`. Komentarz w `render_payload_limit_tests.rs:231` nadal podaje 446 226 B jako największy rozmiar; dopisek 1 zakazuje zmian w testach limitu, więc go nie ruszałem.

RUNDY: 2/5
NASTĘPNY KROK: Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
