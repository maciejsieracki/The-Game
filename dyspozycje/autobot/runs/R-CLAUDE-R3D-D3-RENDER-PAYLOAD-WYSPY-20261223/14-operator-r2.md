STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej te same dane. Cel rundy: scalona gałąź D3-8 r4 + D3-24 ma zielone bramki tematu i kroki frontend-v2.yml.

## ZMIANY/COMMIT

Commit kodu: 55ce8b5f2286895c6d6aa370e4b0244fdadf1a88 (na 8629c623b), dwa pliki z allowlisty. Ten raport jest w osobnym, następnym commicie.

1. `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs`: domyślny heks atrapy ma `zlozeUkryte: null`; odpowiedź kompaktowa ma `format: 3`, `riverEdges` i `hexState` jako `{dict, hexes}`, a rzeki i ścieżki jako indeksy heksów. Poprawione też opisy „format 2".
2. `src-tauri/src/render_payload_limit_tests.rs`: `dense_wizard()` ma `relief: "low"`, a komentarz podaje tylko zmierzone liczby. Nowa funkcja `dense_wizard_earth()` (patrz Uwaga 1). Limit 500 000 B, limity części i asercje bez zmian.

Koder, dekodery, wspólne wzorce i drut bez zmian względem r1: `git diff a4b95aec3 HEAD` dla `render_payload.rs` i `frontend-v2/src/rendering` jest pusty.

## UWAGI

**1. Odstępstwo od dosłownego brzmienia kryterium 3: Ziemia zostaje przy `relief: "high"`.** Po zmianie na „low" test `payload_limit_earth_dense_wizard` był czerwony: generator postawił 61 z 64 miast, a asercja dopuszcza brak najwyżej dwóch. Nie był to problem rozmiaru. Asercji nie wolno zmieniać, więc test Ziemi używa ustawienia z r1 (62 miasta). Rozmiar Ziemi z „low" zmierzyłem testem tymczasowym z poluzowaną asercją, bez commita: start 50 807, późna 127 499, syntetyczna 207 105 B. To mniej niż syntetyczna z „high" (214 375 B).

**2. `relief: "low"` nie jest największe wszędzie.** Komentarz mówi to wprost. Stan późny SYNTETYCZNY (nie stan z gry), oba warianty zmierzone na tym drzewie:

| Świat | low | high |
|---|---|---|
| Kontynenty 99 | **446 226** | 436 729 |
| Wyspy 13732 | 411 615 | 387 813 |
| Kontynenty 13732 | 417 577 | 421 745 |
| Pangea 13732 | 360 347 | 381 263 |

Skutek: testy Kontynentów 13732 i Pangei z gęstym kreatorem mierzą teraz stan nieco mniejszy niż w r1. Największy zmierzony stan (Kontynenty 99) jest pokryty.

**3. Atrapa harnessu ma puste słowniki `hexState` i `riverEdges`.** Harness sprawdza domyślny heks, rzeki jako indeksy, teren, mgłę i terytorium bez właścicieli. Wpisy słowników sprawdzają `renderPayload.test.mjs` i wspólny wzorzec, nie ten harness.

**4. Nieaktualne komentarze poza allowlistą, nieruszone.** `rust-port/renderer/src/session_map/mod.rs` opisuje rzadki `hexState` i `format: 2`; `main.ts` pisze „odpowiedź bez formatu 2 przechodzi bez zmian". Nie wpływają na działanie.

## KRYTERIA RUNDY

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | sekcja „Harness mapa-duza" |
| 2 | PRAWDA | sekcja „Workflow frontend-v2.yml"; dwa kroki instalacyjne zastąpione zasobami kontenera |
| 3 | PRAWDA z odstępstwem | najmniejszy zapas 53 774 B (446 226 B); odstępstwo dla Ziemi w Uwadze 1 |
| 4 | PRAWDA | sekcja „Odbiorcy render_session" |
| 5 | PRAWDA | koder, dekodery i drut bez zmian |
| 6 | PRAWDA na stan wip 97671f26c | sekcja „Scalenie ze świeżym wip"; do powtórzenia, jeśli wip zmieni kod przed Final Control |

## HARNESS MAPA-DUZA

- PRZED (8629c623b): rc=2, `compact render payload: unsupported format 2, expected 3`. Dekoder odrzuca układ 2, zanim dojdzie do porównania pól, więc brak `zlozeUkryte` nie był w tym przebiegu widoczny osobno.
- PO: rc=0, 11/11 asercji. Pełna odpowiedź 5 349 271 B, kompaktowa 82 682 B.
- Zgodność atrapy z koderem Rust: test tymczasowy (bez commita) wczytał pełną odpowiedź atrapy do DTO, zakodował ją `encode_session` i porównał tekst JSON z kompaktową odpowiedzią atrapy. Teksty równe, 82 682 B. Jedyna normalizacja: `seed` zapisany jako `1.0` w Rust i `1` w JS.
- Mutacje dekodera frontu, cofane z kopii pliku; każda daje rc=1 na asercji „decodeRenderSession(format 3) == pełne DTO":
  - usunięte `zlozeUkryte` z `defaultHex()`;
  - zgubione `kind` rzeki;
  - zgubione `territory` ramki.
- Wbudowane `--mutate` (dodatkowa ścieżka terenu): rc=1.

## WORKFLOW FRONTEND-V2.YML

| Krok | Wynik |
|---|---|
| npm ci | rc=0 |
| Piny web | 5 z 5 obiektów i `newGameFlow.ts` z pinu 86d510c są w repo; `git fetch` pinów niepotrzebny |
| node --test, 58 plików | 506 testów: 505 zaliczonych, 0 błędów, 1 pominięty (pomiar na żądanie, „measurement: one refresh on the largest map") |
| npm run check | rc=0 |
| harness:i18n | PASS |
| typecheck:harness | rc=0 |
| harness:i18n:mutate | rc=0 (wszystkie mutacje wykryte) |
| Instalacja Playwright | nie uruchomiona: kontener ma Playwright 1.63.0 (ta sama wersja co w CI) w /opt/node-tools i Chromium w /opt/pw-browsers |
| typecheck | rc=0 |
| harness:mapa-duza | rc=0 |
| harness:newgame | rc=0: 139 oczekiwanych różnic, 6 known_bug, 0 nieoczekiwanych |
| Dowód rozbieżności zrzutu | nie dotyczy, krok tylko przy porażce |

## ODBIORCY RENDER_SESSION

Wyszukane: `render_session`, `decodeRenderSession`, `riverEdges`, `format` we froncie i narzędziach; `render_session`, `decode_session`, `encode_session` w Rust.

- `main.ts`: start gry oraz wspólna funkcja `renderSession` przekazywana do `createEndTurn` (`mapWindowKeys.ts`) i `cameraFocusPanels.ts` przechodzą przez `decodeRenderSession`.
- `controller/foundFirstCity.ts:114` i `controller/saveLoad.ts:111`: dostają surową odpowiedź i same wołają `decodeRenderSession`.
- `tools/native-harness/run-newgame.mjs`: czyta tylko `sessionGeneration`, `map.width`, `map.height` i `frame.turn`, których układ 3 nie zmienia. Nie uruchamiałem, bo wymaga natywnej aplikacji.
- `tools/dom-harness/run-mapa-duza.mjs`: poprawiony w tej rundzie. Inne harnessy DOM nie zawierają kompaktowej odpowiedzi.
- `src-tauri/src/gpu3d/state_event.rs`: test pomiarowy, mierzy długość tekstu odpowiedzi.
- Renderer: `CompactSessionMap` to osobna struktura w pamięci bez serde; nie czyta drutu.
- Testy frontu z atrapą transportu zwracają pełne DTO albo własne ramki, nie układ 2.

## TESTY

Baza kompilowała się od razu po scaleniu, bez poprawek.

| Bramka | Wynik |
|---|---|
| src-tauri `cargo test --lib` | 48 zaliczonych, 0 błędów, 13 ignorowanych (76,6 s; wcześniejszy przebieg pod obciążeniem 119,4 s) |
| src-tauri `payload_limit -- --ignored` | 13/13 (552 s); wcześniej 12/13, patrz Uwaga 1 |
| src-tauri `--features gpu3d --lib`, REQUIRE_GPU=1 | 205 zaliczonych, 0 błędów, 17 ignorowanych |
| renderer `cargo test` | 839 zaliczonych, 0 błędów, 2 ignorowane |
| renderer `--all-targets --features gpu`, REQUIRE_GPU=1 (llvmpipe) | 962 zaliczone, 0 błędów, 3 ignorowane |
| engine: r3d_sejw_stan_3d, bridge_contract, p4_364_render_frame | 162 zaliczone, 0 błędów |
| client `cargo test` | 266 zaliczonych, 0 błędów |
| clippy `--all-targets -D warnings`: src-tauri (też gpu3d), renderer (też gpu) | rc=0, cztery przebiegi |
| fmt: src-tauri, renderer | czyste |
| `git diff --check` | czysty |

Po przebiegu 13/13 zmieniły się tylko cztery liczby w komentarzu (wartości „high" po ponownym pomiarze różniły się od r1 o 1-3 B). Pełnego zestawu testów na wt-wyspy2 po tej zmianie nie powtarzałem; ten sam commit przeszedł `--features gpu3d --lib` na drzewie scalonym z wip.

Stanu PRZED dla zestawów Rust w tej rundzie nie mierzyłem; PRZED zmierzone jest tylko dla harnessu mapa-duza. Maszyna była dzielona z innymi tematami, więc czasy są orientacyjne.

## SCALENIE ZE ŚWIEŻYM WIP

- `git merge-tree` commita 55ce8b5f2 z wip 97671f26c: bez konfliktów.
- Na tym scalonym drzewie, w tymczasowym worktree (już usuniętym): renderer `cargo test --features gpu --no-run` rc=0; `view_frame_objects` 1 zaliczony, 2 ignorowane; src-tauri `--features gpu3d --lib` 225 zaliczonych, 0 błędów, 18 ignorowanych; node --test 519 zaliczonych, 0 błędów; check, typecheck i harness:mapa-duza rc=0.
- Potem wip przesunął się na 09ee50f8a: trzy commity, zmieniony tylko `ZADANIA-DZIALOW.md`; merge-tree nadal bez konfliktów.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2, z oceną odstępstwa dla Ziemi (Uwaga 1); potem Final Control i integracja razem z D3-8 r4.
DEPLOY/PUSH: NIE WYKONANO
