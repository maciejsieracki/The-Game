STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).
ZMIANY/COMMIT: 585f79329bd4e4719acc341dc76af45c38a29cbb. Merge-base z 84bef02256986285d7963ea759a5a1bac8b1e146 to ta baza. 24 pliki, wszystkie w allowliście (rejestr testdata dopisany do niej dispatchem). Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## Werdykt w skrócie

Na stanie 585f79329b kryteria K1-K5 są spełnione, a zarzut 1 jest naprawiony. Wymagana jest jeszcze jedna runda, bo po scaleniu z aktualnym `origin/rust-port-wip/civ3-claude-20261220` (7fe290dc01, zawiera D2-52C) gałąź się nie kompiluje w testach i pokazuje nieaktualny napis pauzy obok komunikatu.

## Zarzut 1: ODDAL (zasadny przed obroną, już naprawiony, nic więcej do zrobienia w tym punkcie)

| Teza | Pomiar | Wynik |
|---|---|---|
| Przed poprawką mutacja domknięcia `show_hint` daje 389 passed, 0 failed | fb9c549191 z `panel_window::update(..)` zastąpionym przez `let _ = panels;` (w tamtym stanie obie drogi szły przez to domknięcie komunikatu i paneli) | 389 passed, 0 failed, 11 ignored: potwierdzone |
| Po poprawce bez mutacji 392 passed | `cargo test --locked --features gpu3d --lib` na 585f79329b | 392 passed, 0 failed, 11 ignored: potwierdzone |
| Mutacja z zarzutu czerwieni testy | `show_hint` w `ways_to_windows` nic nie robi | 390 passed, 2 failed (`a_refused_click_reaches_the_window_over_the_map`, `a_message_and_the_panels_reach_the_window_over_the_map`): potwierdzone |
| Dalsze mutacje drogi też czerwienią | a) `show_hint: Box::new(drop)` w `create_and_spawn`; b) domknięcie okna bez `panel_window::update`; c) pętla nie pokazuje komunikatu (`runtime.rs`); d) `thread_main` gubi `show_hint` | a) 391/1; b) 391/1; c) 386/6; d) testy nie startują, `clippy -D warnings` pada na `unused variable: show_hint` (czerwone tylko w clippy) |

Zmian ani usunięć istniejących asercji w diffie nie ma; testy są wyłącznie dodane.

## Kryteria końca (pomiar na 585f79329b)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: `tabela-podpowiedzi.md` z kolumnami przypadek, web, port przed i po, status | Plik istnieje. Porównany z listą `git show 07d2fbd72:gra/src/main.ts \| grep -n "showHintMessage("` dla ścieżek kliknięcia (31216-33412, 16447): 19 wierszy i dwie tabele wyłączeń | spełnione (uwaga A) |
| K2: teksty PL identyczne z web, EN przez locales | `node src/gpu3d/testdata/gen-map-hint.cjs` i `cmp` z `map-hint.json`: kod 0. `page.hint.test.mjs`: 7/7 (tekst i `innerHTML` jak `showHintMessage` z pinu, klucze w pl i en) | spełnione |
| K3: nad oknem 3D, bez klików, klawiszy i fokusu, czas z weba, drugi zastępuje pierwszy | `page.hint.test.mjs`: styl identyczny z web, `pointer-events: none`, rect `input: false`, znika po `ms` (granica ms-1 i ms), drugi kasuje timer pierwszego. `panel_window.rs`: `.focusable(false)`, `.focused(false)`; kształt wejścia tylko z rectów `input` | spełnione w zakresie mierzalnym (natywne okno: niżej) |
| K4: zrzuty Chromium port i web w dwóch rozmiarach, różnice wypisane | `zrzuty.mjs` uruchomiony ponownie z wyjściem poza repo: 1280x800 i 640x480, `identicalPixels: true` w 4/4, `pomiar.json` i 4 PNG bajtowo identyczne z commitem. Różnice warstwy są w tabeli | spełnione |
| K5: test przez prawdziwą pętlę i silnik, czerwienieje po cofnięciu | Testy `map_click` (`a_refused_*`, `a_march_that_cannot_move_says_why`); po wyłączeniu pokazywania w `send_to_main`: 386 passed, 6 failed | spełnione |
| K5: istniejące testy nie usunięte ani nie osłabione | `git diff 84bef02256..585f79329b`, usunięte linie w `map_click.rs`: tylko kod produkcyjny, komentarze i importy | spełnione |
| K5: bramki zielone | patrz TESTY | spełnione |

Kryteria niezmierzone: natywne okno nad `map3d` (widoczność nad wgpu, fokus, przepuszczanie myszy na X11 i Windows). Powód: zakaz uruchamiania aplikacji natywnej; NIE_ZMIERZONO.

## TESTY (Rust 1.100.1, świeży worktree)

- `cargo test --locked --features gpu3d --lib`: 392 passed, 0 failed, 11 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`, z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check`, `git diff --check 84bef02256..HEAD`: kod 0.
- `check-new-code-en.mjs --base 84bef02256..`: kod 0 (0 trafień, 10 ostrzeżeń nieblokujących).
- frontend-v2: `tsc`, `npm run check`, `npm run harness:i18n`, `npm run typecheck:harness`, `npm run harness:i18n:mutate`: kod 0. `node --test` z jawną listą plików: 453/453. `testdata-gen.test.mjs`: 11 pass, 4 skip.
- `node tools/bramki-przed-push.mjs --base 84bef02256..`: kod 0, szybkie bramki zielone; długie i tylko CI przez to narzędzie nieuruchomione (osobno wykonane: testy node, clippy `src-tauri`, `rust-port/i18n` 6 passed). `bridge-contract` nieuruchomiony (`lib.rs` bez zmian).

## Scalenia próbne

| Gałąź | Wynik |
|---|---|
| `origin/rust-port-wip/claude-d2-pixelratio-fc` (d41fbb2289) | czyste |
| `origin/rust-port-wip/claude-d2-esc-nakladki-fc` (2bc8bf483e) | czyste |
| `origin/rust-port-wip/claude-d2-warstwa-c-fc` (a9618b9a04) | konflikt `page.ts` |
| lokalny `rust-port-wip/civ3-claude-20261220` (017eafde09) | czyste |
| `origin/rust-port-wip/civ3-claude-20261220` (7fe290dc01) | konflikt `page.ts`, do tego niżej |

Na drzewie scalonym z 7fe290dc01 (tymczasowy worktree, bez commita, usunięty):

- `cargo check --features gpu3d --lib --tests`: `error[E0063]: missing fields camera, card, cursor and 2 other fields in initializer of Panels` w `src-tauri/src/gpu3d/mod.rs:1159` (test z tej gałęzi). Git scala ten plik bez konfliktu, więc błąd jest ukryty.
- Sonda jsdom na scalonej stronie: bitwa z `tempo.paused = true`, potem stan z pustymi kluczami bitwy i komunikatem (tak go buduje `Overlay`). Widoczne teksty: `|| PAUZA (P)`, `|| PAUZA`, `Cel niewidoczny (mgła).`. Droga w grze (z czytania kodu, nie uruchamiana): pauza w bitwie, wczytanie innej gry (`SiegeLead::session_changed` zamyka bitwę bez zdjęcia pauzy na stronie), odrzucony klik w mapę.
- Po rozwiązaniu konfliktu, dopisaniu 5 pól i ukryciu `pauseHud` oraz `pauseBadge` w `layer.reset()`: `tsc` 0, testy `battlePanels` 35/35, sonda pokazuje sam komunikat, `cargo test --features gpu3d --lib` 404 passed, 0 failed, 13 ignored.

## Do naprawy (runda 2)

1. Scalić aktualny `origin/rust-port-wip/civ3-claude-20261220` do `claude-wip/d2-podpowiedzi`. W `src-tauri/frontend-v2/src/battlePanels/page.ts` zachować obie strony konfliktu: importy i pola `Panels` z obu; w `report()` `if (known.tempo) panels.push(minimap.element, ...layer.shown());` oraz `panels.push(...hint.shown());`; w `draw()` `hint.translate()` i `hint.update(..)` oraz blok `minimap.reset(); layer.reset();`; oba montowania (`hint`, `layer`).
2. `src-tauri/src/gpu3d/mod.rs:1159` (po scaleniu), test `a_message_and_the_panels_reach_the_window_over_the_map`: dopisać `turn`, `labels: Default::default()`, `camera: None`, `card: None`, `cursor: None`.
3. `src-tauri/frontend-v2/src/battlePanels/battleLayer.ts`, `reset()` (po scaleniu): ukryć `pauseHud` i `pauseBadge`. Dodać w `page.hint.test.mjs` przypadek "bitwa w pauzie, koniec bez stanu, komunikat: widać tylko komunikat", czerwony bez poprawki.

## Uwagi bez poprawki

A. Tabela nie wymienia `main.ts:16454`, `:16462`, `:16480` (`tryFoundPlayerCityAt`). Dla pierwszego miasta są nieosiągalne (warunek sprawdzony chwilę wcześniej, koszt 0); `:31610` ma ten sam tekst co wiersz 11.

BLOKADY: brak (decyzja właściciela niepotrzebna).
NASTĘPNY KROK: runda 2 (Obrona: punkty 1-3), potem Final Control i integracja.

Uwaga o zakresie czytania: raportów etapów (10, 11, 12) nie czytałem; z katalogu runu czytałem tylko wytwory wymagane przez K1 i K4 (`tabela-podpowiedzi.md`, `zrzuty/`).
