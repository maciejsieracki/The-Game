# OPERATOR, runda 1: R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224
GOAL: Okno map3d pokazuje pulsujące znaczniki oblężenia oraz podświetlenie i duchy trybu budowy tak jak web, gdy dostanie tryb i heks pod kursorem.

**Dla gracza dziś:** widać pulsowanie znaczników oblężenia. Podświetlenie budowy i duchy są NIEWIDOCZNE, dopóki `main` (D2) nie zacznie wysyłać trybu. Okno jest gotowe na ten komunikat, ale nic go jeszcze nie wysyła.

## ZMIANY/COMMIT
Commit `80c12ddbbc1a1fa2ed4c0343672e18fd097c1a84`, 4 pliki, wszystkie z allowlisty:
- `src-tauri/src/gpu3d/build_ghost.rs` (nowy): tryb, komunikat z `main`, duch, warstwa kopalni, testy;
- `scene.rs`: puls na gotowych partiach, wejście trybu, zachowanie trybu przy zmianie jakości terenu;
- `runtime.rs`: krótkie wywołania (`hover_at`, `render`, `reload`, `tick_frame`, plan klatki). `World::click`, `handle_cmd` i składanie listy bez zmian;
- `mod.rs`: rejestracja modułu i jedna gałąź w `accept_input`.

`rust-port/**` bez zmian. Dlatego nie uruchamiałem pełnej listy scen medium/high (kryterium 6 wymaga jej tylko po zmianie renderera).

## NAJPIERW

### (a) Stan przed zmianą
- Oblężenie: `city_alert_batches` (`scene.rs:656`) brało partie z `SiegeBatchCache` bez wywołania `pulse`. Pierścień miał stale skalę 1, a miecze krycie 1. Okno nie rysowało też nowych klatek, więc czas nie wchodził nigdzie.
- Podświetlenie: silnik już liczy heksy trybu (`render_frame.rs`, `overlays_view` → `overlays_view.rs:241 build_highlight`), łącznie z odjęciem wpisów tej tury. Klient ma `set_build_mode`, `set_active_improvement_key` i `exit_build_mode`. Krążki trafiają do okna przez `unit_overlay_batches`.
- Brakowało trzech rzeczy: podania trybu klientowi, narysowania `OverlayLayers.mine_eligible` (warstwa liczona w `view/overlays.rs:1223`, nierysowana) i duchów.

### (b) Tabela z weba (pin 07d2fbd72, `gra/src/main.ts`)
| Tryb | Heks poprawny | Heks niepoprawny | Poza mapą |
|---|---|---|---|
| brak trybu / panel bez wyboru (`:16369-16373`) | nic | nic | nic |
| miasto (`:16352-16361`, `:15876-15885`) | krążki 0,35; duch 0,52, odcień `0x224422` | krążki; duch 0,32, odcień `0x552222`; poza kręgiem startu brak ducha | krążki, brak ducha |
| cud (`:16363-16367`, `:15887-15894`) | krążki 0,35, bez ducha | jak obok | jak obok |
| zwykłe ulepszenie (`:16374-16395`, `:15817-15844`) | krążki 0,42; duch 0,52 zielony | krążki, brak ducha | krążki, brak ducha |
| kopalnia (`:16386-16390`, `:15555-15564`) | warstwa jasnoniebieska 0,36 ZAMIAST krążków; duch 0,52 zielony | warstwa, brak ducha | warstwa, brak ducha |

### (c) Czego okno nie zna
Tylko trybu: czy panel budowy jest otwarty i co w nim wybrano, plus numeru gry, której dotyczy. Heks, poprawność, krąg startu, epokę, cywilizację i drogi sąsiadów okno ma samo.

## KRYTERIA
1. **Puls: spełnione.** Dwie chwile (1,4 s i 2,0 s) zgodne z `siegeMarker.ts:232-239` do 1e-6; pozostałe partie równe znacznikowi renderera po `pulse(t)`. Czas to sekundy zegara pętli okna (web: `performance.now() / 1000`). Dane znaczników zbudowane raz. Bez oblężenia plan klatki pozostaje `Present`, a pod bitwą oblężenie nie dokłada klatek.
2. **Tabela: spełnione.** Testy idą drogą okna: komunikat `main` → `tick_frame` → ruch myszy przez `handle_cmd` → lista rysowania. Sprawdzają obecność, heks, krycie i barwę. Droga: duch równa się modelowi z maską policzoną w teście z realnych sąsiadów i różni się od modelu z maską 0.
3. **Znikanie: spełnione z jedną uwagą niżej.** 21 ruchów myszy po heksie = 1 budowa ducha i 0 nowych klatek silnika; 1 wybór = 1 klatka silnika; warstwa kopalni budowana raz na wybór.
4. **Obraz: spełnione.** 13 klatek z `World::render`; złożenie z mapą kopalni, farmy, miasta i dwiema chwilami oblężenia obejrzałem. Bez trybu 22 obrazy z istniejących testów okna są bajtowo identyczne przed i po zmianie. To porównanie zrobiłem przed ostatnią poprawką planu klatki (patrz uwaga 2), która nie zmienia rysowania. Po zamknięciu trybu obraz równa się obrazowi sprzed jego otwarcia.
5. **Opis dla D2: niżej.**
6. **web_compare:** nie uruchamiałem, renderer bez zmian.

## UWAGI
1. **Zmiana wyboru a duch (kryterium 3).** W webie zmiana wyboru w panelu od razu zmienia podświetlenie, ale stary duch zostaje do najbliższego ruchu myszy nad mapą: `onSelectType` (`:26733-26741`) nie woła `removeBuildGhosts`. Tak samo zjazd kursora z okna: `mouseleave` (`:15918-15922`) chowa tylko chip. Przyjąłem zachowanie weba zgodnie z regułą „web rozstrzyga”. Zejście z mapy, wyjście z trybu i nowa gra usuwają ducha od razu.
2. **Gdzie okno prosi o klatkę pulsu.** Pierwsza wersja robiła to w `tick_frame` i zaczerwieniła `siege_tests::battle_keys_do_what_the_fixture_says`, który na mapie z oblężonym miastem oczekuje planu `Present`. Plik jest poza allowlistą, więc go nie ruszałem. Decyzja jest teraz w `pulse_plan`, wołanym w `thread_main` tuż po `state.plan()`. Tej jednej linii `thread_main` żaden test nie wykonuje (wymaga powierzchni okna); pilnuje jej tylko sprawdzenie tekstu źródła. Samą funkcję testy wykonują.
3. **Duch kopalni na wzgórzu jest słabo widoczny:** model stoi na tylnym stoku (około 100 zmienionych pikseli przy pierwszym pomiarze). Położenie liczy istniejący kod renderera.
4. **Ulepszenie postawione w tej turze na heksie pod kursorem:** web trzyma ducha do zmiany heksu. Okno nie widzi kluczy cofania, więc trzyma go do zmiany heksu albo tury. Skutek jest taki sam, chyba że heks przestanie się kwalifikować z innego powodu w tej samej turze.
5. **Chip przy kursorze** (`setBuildGhostChip`, ikona i powód odmowy drogi) to HTML; okno go nie rysuje.
6. **D1-26** zmienia partie na współdzielone. Przy scalaniu `pulse_siege_batches` musi kopiować tylko partię pierścienia i mieczy, a `build_mode_batches` zwracać nowy typ.

## DLA D2: co ma wysłać `main`
Istniejąca komenda `gpu3d_input` z okna `main`, bez nowej komendy Tauri:

```json
{ "kind": "buildMode", "sessionGeneration": 3, "mode": "foundCity" }
{ "kind": "buildMode", "sessionGeneration": 3, "mode": { "improvement": "droga" } }
```
`mode`: `"closed"`, `"open"` (panel bez wyboru), `"foundCity"`, `"wonder"` albo `{ "improvement": "<klucz>" }`.

Kiedy wysłać:
- po każdej zmianie w panelu: otwarcie, wybór miasta, cudu lub ulepszenia, odznaczenie cudu, zamknięcie;
- na początku gry bez miasta: `"foundCity"` (`beginOnboardingFoundCity`, `:16405-16423`);
- `"closed"` po założeniu miasta, Escape, prawym kliku, kliknięciu w mapę bez wyboru i zmianie fotela. Zakaz wyjścia przed pierwszym miastem (`:16532`) pilnuje `main`.

Zasady:
- przy otwieraniu panelu najpierw `ClearSelection` do silnika, potem `buildMode`. Inaczej odświeżenie przywróci zaznaczenie i zasięg jednostki zastąpi krążki;
- liczy się ostatni komunikat; dla gry jeszcze niewczytanej czeka, dla zastąpionej jest odrzucany;
- po budowie lub cofnięciu nic nie trzeba wysyłać: zwykłe odświeżenie stanu przelicza heksy;
- klik budowy, blokada przeciągania kamery w trybie (`:2203`), Escape, prawy klik i chip należą do D2. Do tego czasu klik w oknie działa jak dotąd.

## TESTY
| Bramka | Wynik |
|---|---|
| PRZED: src-tauri `test --lib`, gpu3d | 270 zielonych, 0 czerwonych, 7 pominiętych |
| PO: to samo | 283 zielone, 0 czerwonych, 7 pominiętych (+13 nowych) |
| clippy 1.100.1 `--all-targets -D warnings`, gpu3d | zielone |
| fmt --check | zielone |
| cargo +1.88 check `--locked --all-targets`, gpu3d | zielone |
| rust-port/client | 293 zielone |
| rust-port/renderer bez cech | 847 zielonych, 2 pominięte |
| bramki-przed-push, szybkie | zielone (git-diff-check, i18n-kod-en) |
| bridge-contract-cjs, tauri-windows, tauri-gpu3d (CI) | NIE URUCHOMIONO |
| renderer z cechą gpu, sceny web_compare | NIE URUCHOMIONO (renderer bez zmian) |

Po ostatnim przebiegu testów zmieniłem tylko trzy odwołania do numerów linii w komentarzach `build_ghost.rs`; po tym powtórzyłem fmt i bramki szybkie.

Mutacje (cofane przez kopię pliku), wszystkie czerwone: brak pulsu; brak przerysowania; stojący czas pulsu; klatki bez oblężenia; puls pod bitwą; brak rysowania w `World::render`; duch miasta zawsze zielony; duch po zamknięciu trybu; duch poza kręgiem startu; droga bez sąsiadów; brak warstwy kopalni; warstwa budowana co klatkę; komunikat starej gry; duch budowany przy każdym ruchu. Ostatnia wymagała usunięcia obu zabezpieczeń: usunięcie tylko skrótu „ten sam heks i klatka” zostawia testy zielone, bo drugi warunek też zatrzymuje przebudowę, a skrót oszczędza jedynie blokadę silnika.

Klatki: `/tmp/claude-0/s/218333677448/scratchpad/tmp-oblbud/klatki/`. Odtworzenie: `CIV_GPU3D_BUILD_DIR=<katalog> cargo test --features gpu3d --lib build_ghost`. Katalog `.target` usunięty.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 1
DEPLOY/PUSH: NIE WYKONANO
