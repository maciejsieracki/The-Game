STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej te same dane. Cel rundy: scalona gałąź D3-8 r4 + D3-24 ma zielone bramki tematu i kroki frontend-v2.yml.
ZMIANY/COMMIT: ocena 20d2605d49c352a5d816c14933905a72b7369cd2. Evaluator nie zmienia kodu i nie commituje.

## Wniosek

Cel rundy jest osiągnięty: wszystkie uruchomione bramki są zielone, a największa zmierzona odpowiedź ma 446 226 B (zapas 53 774 B). Do poprawy przed Final Control zostają komentarze w jednym pliku testów, bo zmiana `dense_wizard()` zostawiła w nim nieprawdziwy opis.

## USTALENIA

1. `src-tauri/src/render_payload_limit_tests.rs:29`: komentarz `181 248, continents 7, dense wizard, synthetic` nie zgadza się już z kodem. „Dense wizard" oznacza od tej rundy `relief: low`, a z nim ten stan ma 173 868 B. Wartość 181 248 B daje tylko `relief: high` (oba warianty zmierzone). Poprawka: dopisać `relief high`. Limit 230 000 bez zmian.
2. `src-tauri/src/render_payload_limit_tests.rs:27-28`: komentarz odsyła do „the sweep of wizard settings described at [`dense_wizard`]", ale runda 2 usunęła ten opis znad `dense_wizard()`. Poprawka: usunąć odsyłacz albo wskazać raport tematu.
3. `src-tauri/src/render_payload_limit_tests.rs:7`: „62-64 with [`dense_wizard`]". Teraz `dense_wizard()` daje w testach 64 miasta, a 62 daje `dense_wizard_earth()`. Poprawka: wymienić obie funkcje.

Ustalenia 1-3 dotyczą kryterium rundy 3 („komentarz mówi tylko to, co zmierzono"). Nie wpływają na działanie ani na asercje.

## Odstępstwo dla Ziemi: przyjęte

Ziemia z `relief: low` stawia 61 z 64 miast, a asercja wymaga co najmniej 62; asercji nie wolno zmieniać. Pomiar w teście tymczasowym z poluzowaną asercją: stan syntetyczny 207 105 B dla „low" wobec 214 375 B dla „high". Test Ziemi mierzy więc większy z dwóch wariantów i niczego nie ukrywa.

## KRYTERIA RUNDY

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | PRZED (plik z f40834f20): rc=2, `unsupported format 2, expected 3`. PO: rc=0, 11/11 asercji. Pięć mutacji dekodera (`zlozeUkryte`, `kind`, indeks rzeki, `territory`, `fog`): każda rc=1 na asercji głębokiej równości. `--mutate`: rc=1. Atrapa pełna zakodowana prawdziwym `encode_session` równa się atrapie kompaktowej (porównanie wartości JSON; `seed` porównany liczbowo) |
| 2 | PRAWDA | tabela kroków niżej |
| 3 | CZĘŚCIOWO | `relief: "low"` ustawione, limity i asercje bez zmian, zapas 53 774 B. Wszystkie osiem liczb low/high z komentarza nad `dense_wizard()` powtórzone co do bajta. Komentarze z ustaleń 1-3 do poprawy |
| 4 | PRAWDA | własne wyszukanie: `main.ts`, `foundFirstCity.ts`, `saveLoad.ts`, `mapWindowKeys.ts` i `cameraFocusPanels.ts` dostają dane przez `decodeRenderSession`; `run-newgame.mjs` (natywny) nie był uruchamiany; `run-mapa-duza.mjs` poprawiony. Nie znalazłem odbiorcy układu 2. `format: 2` w wywołaniach to argument prośby, nie numer układu |
| 5 | PRAWDA | `git diff a4b95aec3 20d2605d4` dla `render_payload.rs`, `lib.rs` i `frontend-v2/src/rendering` jest pusty |
| 6 | PRAWDA | scalenie z wip c102d6819, szczegóły niżej |

## KRYTERIA Z CZĘŚCI PIERWSZEJ

| Nr | Wynik | Pomiar |
|---|---|---|
| 1, 2 | PRAWDA | `cargo test --lib` i `node --test` zielone, w tym test nieznanego formatu i złych indeksów oraz wspólny wzorzec |
| 3 | PRAWDA | Kontynenty i Wyspy na seedach 13732, 99, 7, 2026; Pangea i Ziemia na 13732 |
| 4 | PRAWDA | stan późny z komend silnika, mgła wyłączona; stan z ulepszeniami i drogami oznaczony SYNTHETIC |
| 5 | nie zaszło | żaden zmierzony stan nie przekracza limitu |
| 6 | PRAWDA | bez słownika hexState: oba testy limitu czerwone (Wyspy 1 689 898 B). Bez indeksów heksów: oba czerwone (rzeki na Wyspach 169 682 B przy limicie 90 000 B; ten sam koder obsługuje terytorium). Zgubione `zloze_ukryte` w słowniku: 8 testów czerwonych |
| 7 | bez nowego pomiaru PRZED | koder nie zmienił się od r1, gdzie Final Control zmierzył czasy przed i po. Teraz `--lib` trwa 125,5 s na obciążonej maszynie |
| 8 | PRAWDA | runda nie zmienia DTO ani komend |

Największe stany (późna gra, SYNTETYCZNY, B). „Low" i „high" to `relief` w gęstym kreatorze:

| Świat | low | high |
|---|---|---|
| Kontynenty 99 | 446 226 | 436 729 |
| Kontynenty 7 | 430 359 | 429 340 |
| Kontynenty 13732 | 417 577 | 421 745 |
| Kontynenty 2026 | 412 282 | nie mierzono |
| Wyspy 99 | 417 971 | nie mierzono |
| Wyspy 13732 | 411 615 | 387 813 |
| Pangea 13732 | 360 347 | 381 263 |
| Ziemia 13732 | 207 105 | 214 375 |

## TESTY

Świeży worktree na 20d2605d4:

| Bramka | Wynik |
|---|---|
| src-tauri `cargo test --lib` | 48 zaliczonych, 0 błędów, 13 ignorowanych |
| src-tauri `payload_limit -- --ignored` | 13/13 (498 s) |
| src-tauri `--features gpu3d --lib`, REQUIRE_GPU=1 | 205 zaliczonych, 0 błędów, 17 ignorowanych |
| renderer `cargo test` | 839 zaliczonych, 0 błędów, 2 ignorowane |
| renderer `--all-targets --features gpu`, REQUIRE_GPU=1 | 962 zaliczone, 0 błędów, 3 ignorowane |
| engine: r3d_sejw_stan_3d, bridge_contract, p4_364_render_frame | 162 zaliczone, 0 błędów |
| client `cargo test` | 266 zaliczonych, 0 błędów |
| clippy `--all-targets -D warnings`: src-tauri i renderer, bez GPU i z GPU | rc=0, cztery przebiegi |
| fmt: src-tauri, renderer | czyste |

Kroki frontend-v2.yml (wersja z ocenianego commita):

| Krok | Wynik |
|---|---|
| npm ci | wykonany, testy na nim działają |
| Piny web | 5 z 5 w repo, bez `git fetch` |
| node --test | 506 testów: 505 zaliczonych, 0 błędów, 1 pominięty |
| check, harness:i18n, typecheck:harness, harness:i18n:mutate, typecheck | rc=0 |
| Instalacja Playwright | nie uruchomiona, użyty zestaw z kontenera |
| harness:mapa-duza | rc=0 |
| harness:newgame | rc=0: 139 oczekiwanych, 6 known_bug, 0 nieoczekiwanych |
| Dowód rozbieżności zrzutu | krok tylko przy porażce |

Zakres: względem dispatchu rundy (8629c623b) trzy pliki, wszystkie na allowliście (harness, test limitu, raport Operatora). Diff przeczytany w całości, `git diff --check` czysty.

Scalenie z wip c102d6819 (nowszy niż w raporcie Operatora): bez konfliktów. Na scalonym drzewie:
- renderer `--features gpu --no-run` rc=0, `view_frame_objects` 1 zaliczony i 1 ignorowany;
- src-tauri `--features gpu3d --lib` 231 zaliczonych, 0 błędów, 19 ignorowanych;
- node --test 535 testów, 534 zaliczone, 0 błędów; check, typecheck i harness:mapa-duza rc=0.

Potem wip przesunął się na bb4ca534e, zmieniony tylko `ZADANIA-DZIALOW.md`; merge-tree nadal bez konfliktów.

Raport Operatora: liczby bramek zgadzają się z moimi.

Worktree kontroli, katalog `.target` i pliki tymczasowe usunięte.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona poprawia komentarze z ustaleń 1-3, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
