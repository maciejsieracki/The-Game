# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225 (D2-52, węzeł C)
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

## ZMIANY/COMMIT

Kod końcowy: `1cf3014b16` (scalenie wip `819244c75f`), poprawki tej rundy `dbcc06c9e8`, praca przerwanego przebiegu `ebbc6fb42a`. Raport jest w commicie po nim.

**Praca przerwanego przebiegu.** Przeczytałem ją i porównałem z pinem `07d2fbd72`. Kod produkcyjny został bez zmian. Liczby zmierzyłem ponownie, poza dwiema wymienionymi w „Uwagach”.

**Co robi kod:**
- `src-tauri/src/gpu3d/battle_layer.rs` (nowy plik) zbiera liczby obrażeń i treść karty oraz decyduje, kiedy karta się otwiera i zamyka.
- `src-tauri/frontend-v2/src/battlePanels/battleLayer.ts` (nowy plik) rysuje znaczniki pauzy, liczby i kartę.
- Podpięcie: `battle_panels.rs`, `battle_camera.rs`, `siege_lead.rs`, `mod.rs`, `page.ts`, teksty PL i EN w `battle-panels.ftl`.
- `panel_window.rs`, tylko Windows: okno paneli nie jest już przycinane, bo przycięcie ukryłoby liczby i kartę albo oddało im mysz. Mysz dostaje tylko wtedy, gdy kursor jest nad minimapą. To obejmuje też kryterium pozycji 89 kolejki D2 (klik w panele „mur” i „siły” trafia do bitwy).

**Co zmieniłem w tej rundzie:**
1. `siege_tests.rs`: clippy z cechą gpu3d był czerwony (`if` z dwiema takimi samymi gałęziami). Po poprawce zielony, sens testu bez zmian.
2. Zmierzyłem opóźnienie liczb względem obrazu 3D, którego brakowało. Skrypt: `proba/opoznienie.sh` i `opoznienie.c`, wynik: `wyniki/opoznienie.txt`.
3. Tabela: doszedł wiersz o opóźnieniu i porównanie dwóch sposobów ruchu liczb.
4. Dwa scalenia `--no-ff` lokalnego wip (`2f253ff38f`, potem `819244c75f`, bo wip w trakcie rundy poszedł dalej). Bez konfliktów.

**Allowlista:** `runtime.rs`, `battleHudTheme.ts`, renderer, `rust-port/`, `.github/`, `lib.rs` i `gra/` nietknięte przez temat.

**Wybór sposobu ruchu liczb:** strona dostaje liczbę raz i sama nią rusza; kamera idzie tylko wtedy, gdy się ruszyła. Przy stojącej kamerze nie ma żadnych wiadomości, a unoszenie i znikanie nie czeka na Rust. Przy ruchu kamery koszt jest taki sam jak przy wysyłaniu pozycji co klatkę.

## KRYTERIA

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-warstwa-c.md`; numery wierszy sprawdzone z kodem i pinem |
| 2 | PRAWDA po stronie danych | Rust wysyła stan pauzy w tej samej klatce; oba znaczniki zmieniają się na stronie razem. Na ekranie dochodzi opóźnienie okna, patrz uwaga 1 |
| 3 | PRAWDA, z uwagą 1 | każdy cios i trafienie muru w trzech szturmach, prędkości V × 0, 1 i 3, z pauzami; położenie w Chromium różni się od web o 0,0000 px |
| 4 | PRAWDA | test pętli okna dla otwarcia, ruchu i zamknięcia; treść na 9 rodzajach kafla zgodna z pinem. Przejście kursora na okno minimapy: tylko z kodu |
| 5 | PRAWDA na X11, NIESPRAWDZONE na Windows | `pointer-events: none`, prostokąty bez myszy |
| 6 | PRAWDA | wszystkie punkty zgodne z pinem, także po ruchu kamery, w marszu i w ucieczce |
| 7 | PRAWDA | najwyżej jedna wiadomość na klatkę, cisza bez zmian; koszt niżej |
| 8 | PRAWDA | fixture odtworzony z bieżącego kodu jest identyczny bajt w bajt; 15 mutacji strony i 10 mutacji Rust czerwonych |
| 9 | PRAWDA lokalnie | patrz TESTY; Windows w CI |

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 364 zielone, 11 pominiętych | 369 zielonych, 0 czerwonych, 12 pominiętych (na `1cf3014b16`) |
| testy frontu | 796, 795 zielonych, 1 pominięty | 808, 807 zielonych, 1 pominięty |
| clippy z gpu3d i bez, `-D warnings` | nie mierzone | 0 i 0 (na `1cf3014b16`) |
| `cargo fmt --check` | nie mierzone | 0 |
| `tsc`, `npm run check`, budowa strony poza repo | nie mierzone | 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | nie mierzone | 0, 0, 0 |
| `check-new-code-en` od bazy `a9afba44e2` | – | 0 trafień, 7 ostrzeżeń (ID tematu i nazwa pola danych) |
| `node tools/bramki-przed-push.mjs` | – | kod 0; długie bramki zostawia CI |
| `git diff --check` | – | 0 |

Pełne testy frontu i harnessy poszły po pierwszym scaleniu. Drugie scalenie zmieniło tylko silnik i dokumenty, a szybkie bramki frontu przeszły po nim ponownie.

**Chromium obok web z pinu** (`wyniki/chromium.txt`): 4 rozmiary okna, 25 chwil i 42 liczby w każdym, 0 różnic w położeniu, stylu, tekście i pikselach.

**Koszt** (Intel Xeon 2,30 GHz, 4 rdzenie, bez karty graficznej):
- Rust, liczby i kamera na klatkę: mediana do 1,7 µs, do 13 liczb naraz.
- Szukanie oddziału pod kursorem, tylko w klatce z ruchem kursora: 8,1 ms bez optymalizacji, 1,7 ms w wersji zoptymalizowanej (pomiar z 2026-12-25).
- Strona: mediana 0,1 ms przy stojącej kamerze i 0,4 ms w ruchu, z 60 liczbami.

**Próbne scalenia (`git merge-tree`):**

| Gałąź | Wynik | Czy powoduje to ten temat |
|---|---|---|
| D2-92+23 (`claude-wip/d2-pixelratio`, `df47c49bce`) | konflikt w `siege_tests.rs` (lista importów) | nie, sam wip `2f253ff38f` ma konflikt w tym samym pliku |
| D2-18+86 (`claude-wip/d2-awaria-gpu`, `52a9a2a1c2`) | konflikt w `runtime.rs` | nie, tak samo z samym wip |
| D2-24+25+87 (`98ca233b01`) | konflikt w `runtime.rs` | nie, tak samo z samym wip |

## UWAGI

1. **Liczby są przy ruchu kamery za obrazem pola o około jedną klatkę.** W web oba obrazy powstają w jednej klatce, w porcie są to dwa okna. Zmierzone pod Xvfb na przełączeniu pauzy, które idzie tą samą drogą co kamera: mediana 7,8 ms i najwięcej 19,6 ms bez kompozytora, 15,6 ms i 31,0 ms z prostym kompozytorem. To nie jest pomiar na pulpicie gracza. Bez tej różnicy byłoby dopiero przy rysowaniu liczb w rendererze, który jest poza allowlistą.
2. **Ostatnie liczby znikają razem z końcem walki.** W web dogasają do 2 s przyciemnione pod ekranem końca. Kryterium 7 każe usunąć wszystko z końcem bitwy.
3. **Rozkazy, doktryny, grupy i karta z rosteru:** BRAK ŹRÓDŁA, bo port nie ma dowodzenia ręcznego ani rosteru. Karta pokazuje wtedy to samo co web przy pustym stanie.
4. **X11 bez kompozytora:** liczby poza panelami są niewidoczne, bo okno jest tam przycięte do paneli.
5. **Windows:** `panel_window.rs` osobno przechodzi `cargo check` dla `x86_64-pc-windows-msvc`. Kompilacja całości NIESPRAWDZONA; zrobi ją CI `tauri-windows-check.yml`, kroki `cargo check --locked --features gpu3d` i `cargo check --locked --all-targets --features gpu3d`. Działanie myszy na Windows NIESPRAWDZONE.
6. **Nie powtórzone w tej rundzie:** wynik Rust w wersji zoptymalizowanej (2026-12-25) i liczby testów „przed” (z logów tamtego przebiegu).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
