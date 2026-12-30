# Pauza, liczby obrażeń, karta oddziału: web → port (R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225)

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (BS), `battleHudTheme.ts` (BT), `battleTerrainTooltip.ts` (TT), `endScreen1E.ts` (ES).
Port: `src-tauri/src/gpu3d/` `battle_layer.rs` (BL), `battle_panels.rs` (BP), `battle_camera.rs` (BC), `siege_lead.rs` (SL), `panel_window.rs` (PW); strona `frontend-v2/src/battlePanels/battleLayer.ts` (LY), `page.ts` (PG).
Dowód: **R** = test Rust na pętli okna, **J** = jsdom obok pinu, **C** = Chromium obok całej sceny z pinu (`wyniki/chromium.txt`), **K** = tylko z kodu.

## 0. Co ustalił pin (szturm prowadzony automatycznie)

- **Pauza:** `_togglePause` przełącza oba znaczniki od razu (BS:10922-10927), a klatka robi to samo jeszcze raz (BS:10149-10150). „Pomiń” kończy pauzę (BS:3691).
- **Liczby:** powstają w chwili ciosu, liczą się zegarem ściennym (`_tickFloatLabels(t)`, BS:9285), więc rosną i znikają także w pauzie, przez 2 s przy każdej prędkości. W przewijaniu nie powstają (BS:9943). Trafienie bramy nie daje liczby.
- **Karta:** otwiera ją tylko ruch kursora. Po 300 ms (BS:693, 12157) staje tam, gdzie kursor wszedł na oddział (domknięcie na pierwszym zdarzeniu, BS:12156), a dopiero następny ruch zabiera ją za kursorem. Treść jest z chwili otwarcia i się nie odświeża. Gdy oddział odejdzie albo zginie przy nieruchomym kursorze, karta zostaje do następnego ruchu.
- **Koniec:** ekran końca leży nad wszystkim (ES:109-122), tło ma 62% krycia i rozmycie.

## a. Elementy

| Element | Web | Port | Stan |
|---|---|---|---|
| „\|\| PAUZA (P)” pod paskiem | BS:2898-2909 | LY:171-180, 278 | ZROBIONE (J, C) |
| „\|\| PAUZA” w pasku górnym | BS:3038-3046 | LY:184-217, 278 | ZROBIONE (J, C: ta sama pozycja). Tura i prędkość przed nim są na stronie niewidoczne i tylko trzymają miejsce; reszta paska to inny temat |
| liczba straty oddziału: tekst, styl, kolor czerwony (gracz) / żółty (wróg) | BS:9940-9963, BT:33-43 | BL:253, LY:85, 236 | ZROBIONE (R, J, C). Kolory są w LY, nie w `ui/battleHudTheme.ts`: ten plik jest sprawdzaną bajt w bajt kopią starszego pinu (`verify-pin-copies`) |
| liczba trafienia muru „−N (mur)” | BS:7561, 7814-7831 | BL:266, LY:232 | ZROBIONE (R, J, C) |
| „MUR WYBURZONY!” | BS:7649 | BL:269, LY:232 | ZROBIONE (R, J) |
| karta oddziału | BS:3398-3404, 12035-12127 | LY:127, 220, 307 | ZROBIONE (J, C) |
| teksty EN | web ich nie ma | `locales/en/battle-panels.ftl` | RÓŻNICA (port ma dwa języki) (J) |

## b. Liczby: dane i ruch

| Cecha | Web | Port | Stan |
|---|---|---|---|
| wartość | `'-' + dmg` | etykieta odtwarzania bitwy (BL:253) | ZROBIONE (R: każdy cios trzech szturmów) |
| miejsce | pole oddziału, `tileTopY + 0,72 + 0,20`; mur 3,2 (BS:9961-9969, 7823-7828) | te same liczby z renderera | ZROBIONE (R; C: 0,0000 px różnicy w 4 oknach) |
| ruch, znikanie, czas | `y += wiek · 0,00012`, krycie `1 − p²`, 2000 ms (BS:9366-9385) | LY:249, w każdej klatce strony | ZROBIONE (R, J, C) |
| rzut kamery | `worldToScreen` (BS:20697) | macierz z Rust (BL:235), rzut na stronie (LY:249) | ZROBIONE (J, C) |
| liczby razem z obrazem pola | ta sama klatka przeglądarki | stan idzie do strony przed rysowaniem klatki 3D, strona rysuje go w swoim oknie | RÓŻNICA: przy ruchu kamery liczby są za polem o ok. 1 klatkę. Zmierzone pod Xvfb (`wyniki/opoznienie.txt`): mediana 7,8 ms i najwięcej 19,6 ms bez kompozytora; 15,6 i 31,0 ms z kompozytorem. Przy stojącej kamerze położenie jest zgodne. Bez różnicy byłoby dopiero przy rysowaniu liczb w rendererze (poza allowlistą) |
| pauza i prędkość | zegar ścienny | `BattleClock::v_last_wall` | ZROBIONE (R: V × 0, 1, 3 i pauzy w trakcie) |
| przewijanie do wyniku | nie powstają | odpowiedź „Pomiń” nie niesie ciosów, warstwa znika w tej samej klatce | ZROBIONE (R) |
| ostatnie liczby pod ekranem końca | dogasają do 2 s, przyciemnione | znikają z końcem walki | RÓŻNICA: okno paneli znika z końcem walki (węzeł A), a kryterium 7 każe usunąć wszystko z końcem bitwy |

## c. Pola karty

| Pole | Web | Źródło w porcie | Stan |
|---|---|---|---|
| nazwa | `bu.nazwa` (BS:12094) | `modelName` ze startu bitwy (BL:349); EN z `data-unit-*` | ZROBIONE (J, C) |
| HP / maksimum | `Math.round` (BS:12036-12037) | klatka silnika (BL:349) | ZROBIONE |
| kategoria · rola | BS:12040-12042, 11968-11972 | `category` ze startu; klasa z silnika `setup_unit` (BL:382) | ZROBIONE. Silnik odmawia klasy → „brak danych” |
| Postawa: poza walką / ucieczka / bez rozkazu | BS:12020-12032 | `dead`, `removed`, `routed` z klatki | ZROBIONE |
| Postawa: rozkaz, doktryna | BS:12023-12030 | brak | BRAK ŹRÓDŁA: rozkazy i doktryny nadaje tylko wódz, a dowodzenia ręcznego w porcie nie ma. Pole mówi „Bez rozkazu”, jak web przy tym samym stanie |
| Grupa | BS:12044-12045 | brak | BRAK ŹRÓDŁA: grupy powstają w rozstawianiu, którego ten szturm nie ma. „—”, jak web bez grupy |
| Teren: bród, brzeg, obrona, zasięg, przejazd, koszt; kolor | BS:12052-12070, TT:36-96 | kafel pola + funkcje silnika (BL:393) | ZROBIONE (R + J: 7 rodzajów oddziałów na 9 rodzajach kafla) |
| Teren „Góry” | `combatTerrainName` przy presecie gór | brak | BRAK ŹRÓDŁA: mapa silnika nie ma gór (`hex_terrain`, `siege_battle_apply.rs:826`) |
| Zdrowie %, Morale % | BS:12038-12039 | klatka, `moraleMax` ze startu | ZROBIONE |
| Amunicja %, tylko przy skończonej puli | BS:12048-12049 | `ammoLeft` z klatki, `ammoMax` ze startu | ZROBIONE |

Na równinie web pisze „Obrona broniącego: +50% vs dystans”, bo szuka „las” w nazwie „P**las**kie” (TT:55, tak samo liczy cios: `combat.ts:659`). Port robi to samo; kandydat do poprawki najpierw w web.

## d. Karta: kiedy

| Warunek | Web | Port | Stan |
|---|---|---|---|
| oddział pod kursorem: kafel, potem model | `_pickUnitAtScreen` (BS:11978-12002) | `pick_unit_at_screen` renderera na scenie okna (BL:304) | ZROBIONE (R: wszystkie punkty zgodne z pinem, także po ruchu kamery, w marszu i w ucieczce) |
| obraz, na którym szukamy | ostatnio narysowany | ostatnio narysowany (SL:248, przed krokiem bitwy i kamery) | ZROBIONE |
| po 300 ms, w miejscu wejścia | BS:12151-12157 | BL:189 | ZROBIONE (R) |
| idzie za kursorem (+14 px) | BS:12144-12149, 12125 | BL:201, LY:320 | ZROBIONE (R, J) |
| puste pole, inny oddział | BS:12140, 12151 | BL:200-212 | ZROBIONE (R) |
| przeciąganie pola: dopiero pierwszy ruch | BS:12131-12136 | BC:182, BL:196 | ZROBIONE (R) |
| kursor na minimapie lub poza oknem | `pointerleave` (BS:12161) | `cursorLeft` okna 3D: panel leży w innym oknie systemu | ZROBIONE (R dla zdarzenia; przejście kursora między oknami K) |
| pauza | działa | działa | ZROBIONE (R) |
| ekran końca, przerwanie, nowa gra, wczytanie | zakrycie, `dispose` (BS:3793) | BP:364, w tej samej klatce | ZROBIONE (R) |
| najechanie na kartę rosteru | BS:19546-19560 | brak | BRAK ŹRÓDŁA: roster jest w innym temacie |

## e. Mysz i okno

| System | Warstwa | Stan |
|---|---|---|
| X11 z kompozytorem | znaczniki i karta są prostokątami bez myszy, liczby nie są zgłaszane wcale | ZROBIONE (R, J, C: `pointer-events: none`) |
| X11 bez kompozytora | znaczniki i karta widoczne; liczby poza panelami nie | RÓŻNICA: przezroczyste okno jest tam czarne, więc jest przycięte do paneli |
| Windows | bez przycinania okna. Dotąd region obejmował wszystkie panele, więc obciąłby liczby, kartę i znaczniki albo oddał im mysz. Teraz całe okno przepuszcza mysz, a dostaje ją tylko, gdy kursor jest nad minimapą (PW:671, 699) | PW osobno przechodzi `cargo check` dla celu `x86_64-pc-windows-msvc`; całość sprawdzi CI `tauri-windows-check.yml`; działanie na Windows NIESPRAWDZONE |
| Wayland | bez paneli, jak w węźle A | bez zmian |

## f. Dwa sposoby ruchu liczb

| | a) położenia z Rust w każdej klatce | b) liczba raz, strona rusza nią sama (wybrane) |
|---|---|---|
| kamera stoi, 20 liczb | wiadomość co klatkę, mediana 0,3 ms na stronie | 0 wiadomości, mediana 0,1 ms |
| kamera w ruchu | wiadomość co klatkę | jedna wiadomość na klatkę (sama kamera, ok. 270 B), koszt jak w a) |
| opóźnienie | każdy ruch, także unoszenie, spóźniony o drogę do strony | spóźniony tylko ruch kamery; unoszenie i znikanie liczy strona w każdej swojej klatce |

Koszt po stronie Rust: `wyniki/koszt-rust.txt`; po stronie strony: `wyniki/chromium.txt`; opóźnienie: `wyniki/opoznienie.txt` (`proba/opoznienie.sh`, tylko Xvfb i llvmpipe, nie pulpit gracza).
