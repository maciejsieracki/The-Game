# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225

STATUS: PASS-WITH-NOTES (defenseNeeded=false)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

ZMIANY/COMMIT: stan końcowy 585859efcb. Merge-base z bazą a9afba44e2 to a9afba44e2. Scalenie eef308016d (rodzice 16d92745c0 i 8806a6b28f); drzewo identyczne z `git merge-tree` obu rodziców, więc bez ręcznych zmian w scaleniu. Po scaleniu: 22d3d49c9f (rejestr, +15 linii), 585859efcb (raport). Zakres tematu względem scalonego wip (`git diff 8806a6b28f HEAD`, 32 pliki) mieści się w allowliście (z dopiskiem rundy 2 o rejestrze). `runtime.rs` nie jest zmieniony; nowy plik w gpu3d jest jeden (`battle_layer.rs`). Nie poprawiałem kodu i nie commitowałem.

## Orzeczenie per zarzut

1. **ODDAL** (nic do naprawy). Polecenie z dopisku „RUNDA 2/5” jest wykonane, a każda teza odpowiedzi sprawdziła się na żywo:
   - scalenie `--no-ff`: eef308016d ma dwóch rodziców; 8806a6b28f był lokalnym `origin/rust-port-wip/civ3-claude-20261220` w chwili scalenia (reflog 12:52:12, scalenie 12:52:29);
   - wpis w rejestrze prawdziwy: `gen-battle-layer.mjs` na świeżych szturmach z `CIV_BATTLE_LAYER_WRITE` dał `battle-layer.json` identyczny bajt w bajt (`cmp`, 140315 B); z samego zatwierdzonego JSON generator nie działa (kod 1, brak wejścia z Rust), więc tryb `excluded` z podanym powodem jest właściwy;
   - zdanie o tym, co porównuje test Rust (kursory, znalezione oddziały, karty portu, strona portu w przeglądzie kafli), zgadza się z `siege_tests.rs`;
   - test rejestru z wpisem kod 0, bez wpisu kod 1 („battle-layer.json ... (0 found)”); plik przywrócony z kopii;
   - `testdata-gen.test.mjs` bez zmian względem wip.

## Kryteria końca (pomiar na 585859efcb, świeży worktree)

Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-fc-c-r2/`.

### Dispatch

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela warstwy | `tabela-warstwa-c.md` (czytany jako wytwór): elementy, pola karty, warunki pokazania i ukrycia, web plik:linia, port plik:linia, ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA. Wyrywkowo `git show 07d2fbd72:...battleScene.ts` :693, :10922-10927, :12130-12166 zgodne z portem | spełnione |
| K2 pauza (P i przycisk), oba znaczniki w tej samej klatce | `cargo test --features gpu3d --lib` 373/0 (w tym `the_page_hears_of_the_layer_only_when_it_changes`: pauza w tej samej klatce); test strony „both signs of the pause” zielony, czerwony po usunięciu `drawPause` (2 błędy). Przycisk: `tempoMinimap.ts:83` wysyła `do: pause`, ten sam stan `tempo.paused` steruje oboma znacznikami | spełnione |
| K3 liczby: wartość, kolor, miejsce, czas, ruch, pauza, prędkości, przewijanie, kamera | `every_blow_has_its_number_for_two_seconds` w 373/0; Chromium obok pinu: 4 rozmiary i DPI, po 42 liczby, największa różnica położenia 0.0000 px, różnice 0, błędy stron 0. Mutacje LABEL_MS 1900 i koloru: czerwone | spełnione; znana RÓŻNICA z tabeli: przy ruchu kamery liczby za polem o ok. 1 klatkę (osobne okno), nie mierzyłem ponownie |
| K4 karta: 300 ms, za kursorem, zamykanie, dane silnika, PL/EN | `the_card_opens_follows_and_closes_like_in_the_web` i `..._after_a_resize` w 373/0; stała `HOVER_TOOLTIP_MS = 300` (web :693); bez `follow_cursor` test czerwony; przesunięcie +13 px: test strony czerwony; „brak danych” i teksty EN w `page.layer.test.mjs` | spełnione (uwaga 1) |
| K5 mysz i klawisze przechodzą | Chromium: mysz nad kartą i znacznikiem trafia w tło strony (true, true; pointermove, pointerdown, wheel); `pointerEvents: auto` na karcie czerwieni test strony; test `a_window_without_a_shape_has_the_mouse_only_over_its_panels` w 373/0 | spełnione w Chromium i testach; realne okna systemu niemierzone |
| K6 wybór oddziału jak w web | `the_unit_under_the_cursor_is_the_one_of_the_web` (ruch kamery, marsz, ucieczka) w 373/0; strona web w JSON odtworzona z kodu pinu bajt w bajt | spełnione |
| K7 wysyłka tylko po zmianie, koszt, sprzątanie | test „only when it changes”; `perf_battle_layer --ignored`: liczby i kamera mediana 0,3-1,6 us, oddział pod kursorem mediana ok. 7,6 ms (kompilacja testowa bez optymalizacji); Chromium do 60 liczb: mediana 0,1-0,4 ms, maks. 5,2 ms na klatkę; maszyna Xeon 2,30 GHz, 4 rdzenie, bez GPU. Koniec bitwy i nowa sesja w teście karty; „a long battle leaves nothing on the page” zielony, czerwony po usunięciu `el.remove()` | spełnione |
| K8 testy Rust, fixture, jsdom i Chromium; czerwienieją; nic nie usunięte | `node --test` z jawną listą 88 plików: 831, pass 825, fail 0, skip 6; `chromium-warstwa.mjs` kod 0; 6 mutacji frontu czerwonych, mutacja `follow_cursor` czerwona; `#[test]` w siege_tests 48 -> 55; usunięte linie tematu tylko w `page.ts` i `panel_window.rs` (kod, nie testy) | spełnione (uwaga 1) |
| K9 bramki zielone; Windows NIESPRAWDZONE z krokiem CI | tabela niżej; tabela warstwy wskazuje `tauri-windows-check.yml` | spełnione |
| Izolacja: próbne scalenie z równoległymi | `git merge-tree`: D2-24+25+87 (f12f0f55ab) już w HEAD; D2-18+86 (`...d2-awaria-gpu-fc` 55572e35a5) rc=0; D2-92+23 (`claude-wip/d2-pixelratio` 2ab80ef44b) konflikty `runtime.rs`, `siege_tests.rs` | zmierzone (uwaga 2) |
| W katalogu runu brak `Cargo.toml` | `find ... -name Cargo.toml`: pusto | spełnione |

### Dopisek rundy 2

| Kryterium | Pomiar | Wynik |
|---|---|---|
| scalenie `--no-ff` bez przebazowania, commity nieprzepisane | rodzice eef308016d; 16d92745c0 w historii | spełnione |
| oba pliki opisane w rejestrze zgodnie ze stanem | patrz zarzut 1 | spełnione |
| testdata-gen zielone z wpisem, czerwone bez | kod 0 / kod 1 | spełnione |
| `node tools/bramki-przed-push.mjs` kod 0 | kod 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutate), newgame-rust-path, ci-sciezki-testy, testdata-gen-testy; czerwone i niesprawdzone: brak | spełnione |
| gpu3d --lib, front, clippy, KOD-EN na scalonym drzewie (1.100.1) | lib 373/0/12 ignored; node 825/0; tsc 0; check 0; `npm run build` poza repo 0; clippy z gpu3d i bez: kod 0, 0 ostrzeżeń; `cargo fmt --check` 0; `check-new-code-en --base a9afba44` kod 0 (0 trafień, 7 ostrzeżeń nieblokujących) | spełnione |
| merge-tree z wip bez konfliktu | z 93e2e77363 (bieżący) rc=0 | spełnione |
| żaden test nie usunięty ani osłabiony | jak K8; test rejestru bez zmian | spełnione |
| stopka bez nazwy modelu | trailery: `Co-Authored-By: Claude`, `Claude-Session` | spełnione |
| kod gry bez zmian | runda 2 poza scaleniem: tylko rejestr i raport | spełnione |

### Niezmierzone (z powodem)

- Opóźnienie liczb za obrazem 3D (`proba/opoznienie.sh`): wymaga zbudowania i uruchomienia aplikacji Tauri, czego to zadanie zabrania.
- Zachowanie na Windows (w tym wątek `watch_cursor`) i na pulpicie gracza: brak systemu; CI `tauri-windows-check.yml` sprawdza tylko kompilację.
- Zdjęcie karty przy przejściu kursora z okna 3D na okno minimapy: zdarzenie `cursorLeft` przetestowane, samo przejście między oknami systemu nie.

## Uwagi (nie wymagają poprawki przed integracją)

1. Wartość 300 ms nie jest przypięta testem: po zmianie `HOVER_TOOLTIP_MS` na 200.0 (`src-tauri/src/gpu3d/battle_layer.rs:47`) wszystkie testy `gpu3d::siege_tests` są zielone (51/0), bo `siege_tests.rs:3727` liczy czasy z tej samej stałej. Zachowanie jest dziś zgodne z web, a usunięcie działania karty czerwieni testy. Przy okazji można dodać `assert_eq!(HOVER_TOOLTIP_MS, 300.0)` z odnośnikiem do `battleScene.ts:693`.
2. Dla orkiestratora: konflikt z `claude-wip/d2-pixelratio` w `runtime.rs` i `siege_tests.rs` występuje już między samym wip 8806a6b28f a tą gałęzią, więc nie wnosi go ten temat; trzeba go rozwiązać przy integracji drugiego z nich.
3. Wip przesunął się w trakcie kontroli do 93e2e77363 (m.in. integracja D2-18+86). Próbne scalenie bez commita: auto-merge `mod.rs`, `cargo test --features gpu3d --lib` 388/0/12, test rejestru kod 0. Clippy i front na tym scaleniu nie były uruchamiane.

BLOKADY: brak.
RUNDY: 2/5.
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-warstwa-c-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
