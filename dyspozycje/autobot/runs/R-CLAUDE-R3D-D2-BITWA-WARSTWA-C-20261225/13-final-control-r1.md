# FINAL CONTROL R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

ZMIANY/COMMIT: oceniony stan `e8fd58f1b89240da726123c34bbd62acaa99d70d` w świeżym worktree (usunięty po pracy). Merge-base z bazą = `a9afba44e2`, czyli baza z dispatchu. Gałąź zawiera dwa scalenia wip, więc własny zakres liczę względem scalonego wip `819244c75f`: 29 plików, wszystkie na allowliście (jeden nowy plik w `gpu3d/`: `battle_layer.rs`; w `mod.rs` jedna linia; `runtime.rs` bez zmian). `gra/`, `rust-port/`, `.github/` bez zmian. Istniejące testy w Rust i froncie: żadna linia nie usunięta. Final Control nie zmienił kodu.

## Zarzuty

1. **ODDAL (naprawione).** Zarzut był słuszny, poprawka z `5de1aafa50` go zamyka. `the_page_has_the_turn_of_the_engine` (`siege_tests.rs:3770`) porównuje w każdej klatce dwóch prawdziwych szturmów `board["turn"]` z ostatnią akcją `Turn` i wymaga co najmniej 3 różnych tur. Na stanie końcowym zielony. Po zamianie `self.turn = round_no` na pusty odczyt czerwony jako jedyny: „ram @0.1, left: Number(0), right: Number(1)”.
2. **ODDAL (naprawione).** Zarzut był słuszny, poprawka z `5de1aafa50` go zamyka. `the_card_names_the_unit_under_the_cursor_after_a_resize` (`siege_tests.rs:3728`) zmienia rozmiar i skalę okna i sprawdza nazwę oraz miejsce karty dwóch oddziałów. Na stanie końcowym zielony. Po mutacji `self.canvas.get_or_insert(*canvas)` czerwony jako jedyny: „unit 1, 1280 x 400 at 1, left: None, right: Some(("Wojownik", …))”.

Obie odpowiedzi są zgodne ze stanem faktycznym.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela elementów, pól i warunków | `tabela-warstwa-c.md` przeczytana w całości; 27 odnośników do portu sprawdzonych `sed -n`, wszystkie trafiają; główne odnośniki web (pauza, liczby, karta) porównane z `git show 07d2fbd72:gra/src/battle/battleScene.ts`. Każdy wiersz elementu, pola i warunku ma stan ZROBIONE, RÓŻNICA albo BRAK ŹRÓDŁA z powodem | spełnione |
| 2. Oba znaczniki pauzy w tej samej klatce | `cargo test --features gpu3d --lib`: `the_page_hears_of_the_layer_only_when_it_changes` (stan pauzy idzie do strony w klatce klawisza P); `page.layer.test.mjs` „both signs of the pause…” zielony; mutacja „znacznik zostaje po pauzie” czerwona. Klawisz i przycisk ustawiają ten sam `Tempo::paused` | spełnione (stan i strona; patrz uwaga 1) |
| 3. Liczby jak w web, także w pauzie, przy każdej prędkości i za kamerą; brak przy przewijaniu | `every_blow_has_its_number_for_two_seconds` zielony: trzy szturmy, V × 0, 1 i 3, z pauzami (wartość, rodzaj, miejsce, 2000 ms, nic po końcu). Chromium obok pinu: 4 okna po 42 liczby, największa różnica położenia 0,0000 px. Mutacje zegara, ruchu, czasu, koloru i kamery czerwone | spełnione, z uwagą 1 |
| 4. Karta: 300 ms, za kursorem, znikanie, treść z silnika, PL i EN | `the_card_opens_follows_and_closes_like_in_the_web` i nowy test rozmiaru okna zielone; testy strony kart, terenu i tekstów EN zielone; klucze `battle-panels.ftl` PL i EN zgodne (`diff`); mutacje 100 ms, przeciągania, wyjścia z okna i 10 px czerwone | spełnione, z uwagą 2 |
| 5. Nic nie zabiera myszy ani klawiszy | `chromium-warstwa.mjs`: mysz nad kartą i znacznikiem trafia w tło (true, true), przechodzą pointermove, pointerdown, wheel; mutacja „karta bierze mysz” czerwona; prostokąty karty i znaczników bez wejścia (test `takes_mouse`) | spełnione na Linuksie; Windows NIESPRAWDZONE |
| 6. Wybór oddziału jak w web | `the_unit_under_the_cursor_is_the_one_of_the_web` zielony. Fixture odtworzony od zera: `CIV_BATTLE_LAYER_WRITE` + `gen-battle-layer.mjs` (kod pinu), `cmp` z plikiem w repo = 0. Obejmuje ruch kamery, marsz i ucieczkę | spełnione |
| 7. Koszt, najwyżej jedna wiadomość na klatkę, sprzątanie | `perf_battle_layer` (bez optymalizacji): liczby i kamera mediana 0,3–1,7 µs, p99 do 4,7 µs; szukanie oddziału przy ruchu kursora mediana 8,3–8,4 ms. Strona, 60 liczb: mediana 0,1 ms, a 0,4 ms przy ruchu kamery. Intel Xeon 2.30GHz, 4 rdzenie, bez karty graficznej. Koniec bitwy i nowa sesja czyszczą warstwę w tej samej klatce (test); „a long battle leaves nothing on the page” zielony | spełnione, z uwagą 3 |
| 8. Prawdziwy szturm → fixture → strona w jsdom i Chromium obok web; testy czerwienieją | jsdom zielony; Chromium: błędy stron 0, różnice 0. Mutacje powtórzone: front 15 z 15 czerwonych, Rust 10 z 10, zarzuty 2 z 2. Istniejące testy nienaruszone | spełnione |
| 9. Bramki zielone, krok CI dla Windows wskazany | tabela w TESTY; krok wskazany: `tauri-windows-check.yml` | spełnione; kompilacja całości na Windows NIESPRAWDZONA, jak przewiduje kryterium |

Czego nie zmierzono ponownie:
- **Opóźnienie liczb za obrazem 3D** (mediana 7,8 i 15,6 ms w `wyniki/opoznienie.txt`): pomiar wymaga uruchomienia próbnej aplikacji Tauri, czego ta rola nie robi. Liczby pochodzą z raportu Operatora.
- **Działanie myszy na Windows i cała kompilacja Windows:** brak środowiska.
- **Przejście kursora z okna 3D na okno minimapy w żywym pulpicie:** sprawdzone jest zdarzenie `cursorLeft`, nie samo przejście.

TESTY (Rust 1.100.1):

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | kod 0; 371 przeszło, 0 nie przeszło, 12 pominiętych |
| `cargo clippy --all-targets -- -D warnings`, z `gpu3d` i bez | kod 0, kod 0 |
| `cargo fmt --check` | kod 0 |
| `node --test` (cały front) | kod 0; 807 przeszło, 0 nie przeszło, 1 pominięty |
| `npx tsc --noEmit`, `npm run check`, `npm run build` (poza repo) | kod 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `check-new-code-en.mjs --base a9afba44e2` | kod 0; 0 trafień, 7 ostrzeżeń nieblokujących |
| `node tools/bramki-przed-push.mjs` | kod 0; długie bramki i bramki tylko-CI zostają dla CI |
| `git diff --check` | kod 0 |
| `panel_window.rs` osobno, `cargo check --target x86_64-pc-windows-msvc` | kod 0 |

## Uwagi (nie wymagają poprawki przed integracją)

1. Przy ruchu kamery liczby są za polem bitwy o około jedną klatkę, bo rysuje je osobne okno. Różnica jest opisana w tabeli; usunięcie wymaga renderera, czyli zmiany poza allowlistą. Ostatnie liczby znikają z końcem walki, a w web dogasają pod ekranem końca; tak każe kryterium 7.
2. Pola karty „rozkaz”, „doktryna”, „grupa” i teren „Góry” nie mają źródła w porcie. Karta pokazuje to, co web przy tym samym stanie.
3. Szukanie oddziału przy ruchu kursora kosztuje ok. 8 ms w kompilacji bez optymalizacji (Operator podał 1,7 ms z optymalizacją; nie powtórzono). Dzieje się najwyżej raz na klatkę.
4. X11 bez kompozytora: liczby poza panelami są niewidoczne.
5. Próbne scalenia (`git merge-tree`): z aktualnym lokalnie wip `8bd0738bcf` bez konfliktu. Po jednym konflikcie z `claude-wip/d2-pixelratio` (`siege_tests.rs`, lista importów), `claude-wip/d2-awaria-gpu` (`runtime.rs`) i `98ca233b01` (`runtime.rs`). Ten temat nie zmienia `runtime.rs`, więc dwa ostatnie nie pochodzą od niego.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-warstwa-c-fc` i integracja orkiestratora; w CI sprawdzić `tauri-windows-check.yml`.
DEPLOY/PUSH: NIE WYKONANO
