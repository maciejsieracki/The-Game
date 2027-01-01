# Tabela D2-17: ekran ładowania okna map3d vs web (pin 07d2fbd72)

Wzorzec: `gra/src/ui/mapLoadingOverlay.ts` (web), wywołania w `gra/src/main.ts` (nowa gra 44946, wczytanie 44826, postęp `setProgress` 44965, błąd 44968, `hide` 92).
Port (stan aktualny, runda 3+): `src-tauri/frontend-v2/src/main.ts` (plansza w oknie `main`), `src-tauri/src/gpu3d/{runtime,mod}.rs` (sygnał pierwszej klatki `map3d://first-frame`). Wcześniej port był w `public/map3d/index.html` (nakładka usunięta w rundzie 3).

> **HISTORYCZNE (runda 1-2): sekcje „Pomiar PRZED / PO”, „Elementy ekranu web” (rundy 2), „Zastrzeżenia” do sekcji „Stan po rundzie 3” poniżej.** Opisują stan z rundy 2 (nakładka w `public/map3d/index.html`, `civMap3dFirstFrame`), który już nie istnieje. Aktualny stan: sekcja „Stan po rundzie 3” i „Runda 4” na końcu. Nie czytać jako bieżącego.

## Pomiar PRZED / PO (HISTORYCZNE, runda 2; statyczny: kod i zliczenia; okna natywnego NIE uruchamiano)

| Pomiar | PRZED (baza aaf2a46) | PO (ta runda) |
|---|---|---|
| wystąpienia `civ-map-load` w `public/map3d/index.html` | 0 | 21 |
| wywołanie `civMap3dFirstFrame` / `on_first_frame` w `src-tauri/src/gpu3d` | 0 | 6 miejsc (runtime.rs:135,139,1522,1710,1850,1856; mod.rs:363-368,448) |
| co okno pokazuje przed pierwszą klatką sesji | brak nakładki; okno ma tylko przezroczystą stronę i surface; pierwsza prezentowana klatka to solid frame `CLEAR_COLOR` (runtime.rs:320, gałąź `None` w `render`, runtime.rs:700) | to samo tło; nakładka „Tworzenie świata” jest w DOM, ale czy jest widoczna nad powierzchnią wgpu, NIE ZWERYFIKOWANO (spike RR-T1: HTML nie był widoczny nad wgpu, `mod.rs:1-18`) |
| co okno pokazuje w pierwszej klatce sesji | klatka mapy; brak nakładki wcześniej | klatka mapy; wywołanie `civMap3dFirstFrame` przy tej klatce (kod); efekt widoczny NIE ZWERYFIKOWANO |

## Elementy ekranu web (HISTORYCZNE, runda 2: port w `public/map3d/index.html`, usunięty w rundzie 3)

| # | Element web (plik:linia @07d2fbd72) | Port PRZED | Port PO | Status |
|---|---|---|---|---|
| 1 | Nakładka pełnoekranowa, tło `rgba(8,12,18,.92)` (mapLoadingOverlay.ts:45-48) | BRAK | index.html `.civ-map-load-overlay`, te same wartości (kod istnieje; widoczność pod powierzchnią wgpu NIE ZWERYFIKOWANA) | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu |
| 2 | Panel z ramką i cieniem (mapLoadingOverlay.ts:54) | BRAK | `.civ-map-load-panel`; kolor tła #161c27 przybliżony (web: `var(--bg-card)`, brak tokenów marki w oknie 3D) | RÓŻNICA (kolor) |
| 3 | Tytuł „Tworzenie świata” (mapLoadingOverlay.ts:185) | BRAK | tekst statyczny w index.html, kolor złoty jak `--text-gold` | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu (tylko tryb tworzenia) |
| 4 | Tytuł „Wczytywanie zapisu” w trybie load (mapLoadingOverlay.ts:182) | BRAK | brak: okno 3D nie zna trybu i etykiety sejwu | BRAK W PORCIE |
| 5 | Linia meta: rozmiar · typ mapy (mapLoadingOverlay.ts:186) | BRAK | brak: okno 3D nie dostaje danych mapy | BRAK W PORCIE |
| 6 | Faza „Przygotowanie…” (mapLoadingOverlay.ts:188) | BRAK | tekst startowy w index.html; aktualizacja fazy (`setProgress`, main.ts:44965) nie dociera do okna 3D | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu (start); BRAK W PORCIE (postęp) |
| 7 | Licznik „Upłynęło: m:ss” co 1 s (mapLoadingOverlay.ts:209, 225) | BRAK | JS `tick()` co 1 s, ten sam format | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu |
| 8 | Pasek postępu, szerokość od `setProgress` (mapLoadingOverlay.ts:102) | BRAK | pasek 0 %; brak źródła postępu w oknie | RÓŻNICA (zawsze 0 %) |
| 9 | Spinner (mapLoadingOverlay.ts:109) | BRAK | `.civ-map-load-spinner`, ta sama animacja | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu |
| 10 | Zdjęcie nakładki po gotowej scenie: `loading.hide()` (main.ts:92) | BRAK | `civMap3dFirstFrame()` wywołane z Rust po pierwszej prezentowanej klatce sesji (`notify_first_frame`, `hide_loading_panel`); wywołanie w pętli NIE pokryte testem (patrz Zastrzeżenia) | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu (sygnał = pierwsza klatka sesji, nie koniec generacji w web) |
| 11 | Stan błędu: komunikat + „Spróbuj ponownie” (mapLoadingOverlay.ts:237-252) | BRAK | BRAK: nakładka zostaje przy błędzie GPU; błędy GPU to poz. 18/86 (osobne tematy, nie dublowane) | BRAK W PORCIE |
| 12 | Blokada zdarzeń kanwy pod nakładką (mapLoadingOverlay.ts:86-101) | BRAK | nakładka ma `pointer-events:auto`; czy blokuje wejście kanwy wgpu, a nie tylko DOM, NIE ZWERYFIKOWANO (kanwa wgpu jest w tym samym oknie, patrz wiersz 1) | NIE ZWERYFIKOWANO — ryzyko: pod powierzchnią wgpu |

## Zastrzeżenia (HISTORYCZNE, runda 2; blokada widoczności z tej sekcji zastąpiona przez „Runda 4”)

- Okno natywne i Windows: NIE_ZMIERZONO (nie uruchamiano aplikacji Tauri; zakaz z dispatchu). Wygląd potwierdza tylko kod i zliczenia.
- Napisy PL są wpisane w index.html z markerami `i18n-allow` (strona statyczna bez i18n). Wersja EN i wybór języka nie są zrobione.
- Kryterium 2 (runda 2): wywołanie haczyka wydzielono do `after_present` (runtime.rs, decyzja na prawdziwym `PresentOutcome`; test `first_frame_hook_fires_only_on_a_presented_session_frame`). Wywołanie w `thread_main` jest sprawdzane kontraktem tekstowym (`first_frame_hook_is_called_from_the_render_loop`: dokładnie jedno wywołanie w pliku). **Kryterium 2 z dispatchu NIE JEST SPEŁNIONE w sensie „test przez prawdziwą pętlę”**: pętla renderu wymaga GPU, której nie uruchamiamy; kontrakt tekstowy nie wykonuje pętli. Zmierzone: usunięcie wywołania z `thread_main` czerwieni test kontraktu tekstowego (wynik mutacji w raporcie operatora).
- **BLOKADA — widoczność (runda 2: NIE ROZWIĄZANA, DECYZJA WŁAŚCICIELA):** dispatch każe, by rozwiązanie było widoczne. Opcja „okno ukryte do pierwszej klatki” jest **niewykonalna** w tej architekturze: powierzchnia wgpu powstaje tylko na pokazanym oknie (`surface.rs:50-51`, `wants_attempt(window_visible)`; `mod.rs:703` pokazuje okno przy `apply_view(ThreeD)`), więc okno nie może pozostać ukryte, a pierwsza klatka nie może powstać przed pokazaniem. Okno map3d ma przezroczystą webview, nad którą (wg spike RR-T1, `mod.rs:1-18`) renderuje wgpu; nakładka HTML jest więc widoczna co najwyżej do pierwszej klatki wgpu, a pre-sesyjna klatka to `CLEAR_COLOR` (`runtime.rs` `solid_frame`). Natywna weryfikacja jest zakazana, więc status to NIE ZWERYFIKOWANO. Warianty dla właściciela: (A) pre-sesyjna klatka wgpu rysowana z panelem (CPU, bez tekstu; wygląd do akceptacji), (B) usunąć nakładkę HTML jako martwy kod i przyjąć okno bez panelu, (C) natywna weryfikacja po zgodzie właściciela na uruchomienie.
- **BLOKADA — tryb load i stan błędu (wiersze 4, 5, 8, 11):** web wybiera tytuł wg trybu (mapLoadingOverlay.ts:172-188) i pokazuje błąd z „Spróbuj ponownie” (:237-252). Port ma na sztywno „Tworzenie świata” (index.html:32) i nie ma sygnału trybu ani błędu w oknie 3D. **DO DECYZJI CZŁOWIEKA:** czy to zostaje w D2-17 (wymaga sygnału trybu z silnika do okna), czy idzie do osobnego ID. Błędy GPU to poz. 18/86 (osobne tematy). Runda 2: źródło trybu nie istnieje w `src-tauri/src/gpu3d` ani `src-tauri/src/lib.rs` (grep); komendę wczytania trzyma engine w `rust-port/` (poza allowlistą), więc sygnału trybu do okna nie da się dodać w tym temacie.
- Kolory panelu są przybliżone (patrz wiersz 2).

## Stan po rundzie 3 (decyzja właściciela A, 2026-12-31)

Plansza ładowania jest w GŁÓWNYM oknie gry (`main`, `src/ui/mapLoadingOverlay.ts` przez `src/main.ts`), od startu sesji w widoku 3D do pierwszej prezentowanej klatki tej sesji. Martwa nakładka w `public/map3d/index.html` usunięta. Sygnał: Rust `notify_first_frame` → zdarzenie `map3d://first-frame` do `main` (`gpu3d/mod.rs`, haczyk per generacja sceny w `runtime.rs`). Zabezpieczenia: przełączenie na 2D, awaria 3D (`switch_to_2d`), limit 90 s w `main.ts`.

| # | Element web (plik:linia @07d2fbd72) | Port PRZED (runda 2) | Port PO (runda 3) | Status |
|---|---|---|---|---|
| 1 | Nakładka pełnoekranowa (mapLoadingOverlay.ts:45-48) | nakładka w map3d, pod wgpu | nakładka w `main` (test jsdom: obecna w sesji 3D) | ZROBIONE w DOM; widoczność nad oknem 3D NIE_ZMIERZONO (dwa okna natywne) |
| 2 | Panel z ramką i cieniem (mapLoadingOverlay.ts:54) | BRAK | panel z tokenów marki `main` | ZROBIONE (kod wspólny z web) |
| 3 | „Tworzenie świata” (mapLoadingOverlay.ts:185) | BRAK | tytuł z `mlo-create-title` (PL i EN, locales/*/ui-panels.ftl) | ZROBIONE (test jsdom PL) |
| 4 | „Wczytywanie zapisu” (mapLoadingOverlay.ts:182) | BRAK | tryb `load` przy wczytaniu sejwu (`beginMap3dBoard('load')`, main.ts:606) | ZROBIONE (kod + test jsdom trybu load: `main.map3dBoard.test.mjs`, „loading a save in 3D…”; czerwieni po usunięciu wywołania, mutacja 2026-12-31) |
| 5 | Linia meta: rozmiar · typ mapy (mapLoadingOverlay.ts:186) | BRAK | tylko rozmiar (`4×6`); sesja nie niesie typu mapy; wiszący separator usunięty w `main.ts` (`dropDanglingTypeSeparator`), test asercji `4×6` | RÓŻNICA: brak typu mapy (DTO sesji go nie niesie); separator usunięty w main.ts, bo plik overlaya jest przypięty kopią weba (sha256 w repin-ui3-manifest.json) |
| 5a | Linia meta przy wczytaniu slotu: «etykieta zapisu», `saved.meta?.label \|\| slotId` (main.ts:46060; mapLoadingOverlay.ts:173-176) | tylko rozmiar (`beginMap3dBoard` bez `saveLabel`) | runda 8: `loadSlot` (`controller/saveKeys.ts`) podaje `meta?.label \|\| slot` przez `showLoaded` do opcji planszy; wczytanie ostatniego zapisu przyciskiem (bez slotu) pokazuje rozmiar mapy | ZROBIONE (test przez prawdziwy main.ts w `main.saveKeys.test.mjs`: „the loading board of a slot load names the save…”; widoczność natywna NIE_ZMIERZONO) |
| 6 | Faza „Przygotowanie…” (mapLoadingOverlay.ts:188) | BRAK | tekst startowy `main` | ZROBIONE (tekst); postęp fazowy (`setProgress`) nie podłączony |
| 7 | Licznik „Upłynęło: m:ss” (mapLoadingOverlay.ts:209, 225) | BRAK | licznik `main` co 1 s | ZROBIONE w kodzie wspólnym z web |
| 8 | Pasek postępu (mapLoadingOverlay.ts:102) | BRAK | 0 %, brak źródła postępu | RÓŻNICA (zawsze 0 %) |
| 9 | Spinner (mapLoadingOverlay.ts:109) | BRAK | spinner `main` | ZROBIONE |
| 10 | Zdjęcie nakładki po gotowej scenie (main.ts:92 `loading.hide()`) | BRAK | zdarzenie `map3d://first-frame` z pętli renderu (test jsdom: zdjęcie po zdarzeniu; test Rust: wywołanie w pętli, kontrakt tekstowy) | ZROBIONE (sygnał = pierwsza klatka sesji); test jsdom po stronie main; po stronie Rust test wywołania w pętli jest KONTRAKTEM TEKSTOWYM (`runtime.rs`, `first_frame_hook_is_called_from_the_render_loop`), a nie wykonaniem pętli; test przez prawdziwą pętlę NIE (wymaga GPU) |
| 11 | Stan błędu „Spróbuj ponownie” (mapLoadingOverlay.ts:237-252) | BRAK | BRAK (błędy GPU = poz. 18/86, osobne tematy) | BRAK W PORCIE |
| 12 | Blokada zdarzeń kanwy (mapLoadingOverlay.ts:86-101) | BRAK | blokada kanwy `main` (okno 3D to osobne okno) | NIE_ZMIERZONO |

Próbne scalenie z D2-33 (gałąź claude-d2-gen-ekran, `map_gen_progress.rs`, raporty postępu w `handle_create_session`): D2-33 może zasilić fazę i pasek (wiersze 6 i 8) przez ten sam overlay; ten temat nie dubluje raportów postępu.

Zastrzeżenia:
- Zachowanie przy minimalizacji okna 3D: NIE_ZMIERZONO; ochroną jest limit 90 s w `main.ts`. Limit 90 s (`MAP3D_BOARD_TIMEOUT_MS`, main.ts:198) ma test w `main.map3dBoard.test.mjs`: „the 90 s limit takes the board down when no first frame comes” i „the first frame clears the pending 90 s limit” (runda 4; mutacja: wywołanie `hideMap3dBoard` w timerze zastąpione pustą funkcją → `not ok 7`, zob. log `node-r4-mut.log`).

## Runda 4: widoczność planszy względem okna 3D (blokada READY_FOR_DEPLOY, DECYZJA WŁAŚCICIELA)

Stan kodu (statyczny, bez natywnego uruchomienia):
- Plansza jest w oknie `main`. Pierwsza klatka sesji rysuje się w oknie `map3d` (osobne okno natywne, bez `parent`, `visible(false)` przy tworzeniu: `gpu3d/mod.rs:309-311`).
- Powierzchnia wgpu powstaje tylko na pokazanym oknie: `surface.rs:50-51` (`wants_attempt(window_visible)`), `mod.rs:485`. Okno 3D nie może więc zostać ukryte do pierwszej klatki (wariant z rundy 2 jest niewykonalny).
- Okno 3D jest pokazywane i dostaje fokus przy `apply_view(ThreeD)` (`mod.rs:686-700`, `show()` + `set_focus()`), a `raise()` (`mod.rs:557-569`) robi to samo. Nic w kodzie nie podnosi okna `main` ani nie zmienia z-order w fazie „oczekiwanie na pierwszą klatkę”. Wniosek statyczny: do pierwszej klatki plansza w `main` może być zasłonięta przez okno 3D.
- Weryfikacja natywna: NIE_ZMIERZONO (zakaz uruchamiania Tauri w tym temacie).

Warianty dla właściciela (wybór wymagany przed READY_FOR_DEPLOY):
- **V1 (zmiana kodu, nie zweryfikowana natywnie):** w `apply_view(ThreeD)` i `raise()`, dopóki sygnał `map3d://first-frame` nie przyszedł, ponownie pokazać i sfokusować `main` (`show` + `unminimize` + `set_focus`) po pokazaniu okna 3D. Ryzyko: fokus klawiatury wraca do `main`, a sterowanie kamerą w 3D wymaga fokusu okna 3D (ryzyko regresji wejścia; do sprawdzenia natywnie).
- **V2 (bez zmiany kodu, przyjęcie ryzyka):** plansza do pierwszej klatki jest w `main` pod oknem 3D, a jej widoczność zależy od tego, czy okno 3D jest już przezroczyste w pierwszej klatce. Akceptacja wyglądu wymaga natywnej weryfikacji.
- **V3 (weryfikacja natywna):** po zgodzie właściciela na uruchomienie aplikacji Tauri na Windows i Linux: zrzut okna w fazie oczekiwania na pierwszą klatkę. Dopiero wynik decyduje między V1 a V2.

Rekomendacja Operatora: V3, a potem V1 lub V2 zależnie od wyniku. Operator nie wybiera wariantu sam, bo wybór zmienia wejście klawiatury (kryterium właściciela).
- Ponowne otwarcie 3D bez nowej sesji nie pokazuje planszy, jeśli pierwsza klatka tej sesji już była (haczyk jednorazowy na generację).

## Runda 5: wariant V1 (dopisek rundy 5, decyzja właściciela A)

Zmiana kodu (ta runda): kolejność okien zależy od planszy `main` w nowym module `gpu3d/board_order.rs`.
- Plansza w `main` podnosi stan do Rust przez `gpu3d_input` z `{kind: "boardUp", up}` (`main.ts`: `reportMap3dBoard`, przy każdym pokazaniu i zdjęciu planszy). Komenda istniejąca; `lib.rs` i `rust-port/` bez zmian.
- Plansza podniesiona (`up: true`): `apply_view(ThreeD)`, `raise()` dla okna 3D i `raise` z `city_pick`/`siege_end` stawiają `main` na wierzchu i dają mu fokus (`board_order::apply`, `stacking_order(true, true)` = [3D, main]).
- Pierwsza klatka sesji (`notify_first_frame`) zdejmuje stan na głównym wątku (`board_order::apply(FirstFrame)`), a `main` dostaje zdarzenie `map3d://first-frame` i zdejmuje planszę (`reportMap3dBoard(false)`). Okno 3D wraca na wierzch z fokusem (`stacking_order(false, true)` = [main, 3D]).
- Limit 90 s, przejście na 2D i awaria: zdjęcie planszy (`up: false`) ustawia kolejność; przy 2D `board_order::apply(View2d)` i fokus `main` (`apply_view(TwoD)`, `switch_to_2d`).

| Element | Port przed rundą 5 | Port po rundzie 5 | Status |
|---|---|---|---|
| Kolejność okien przy planszy | okno 3D pokazywane i fokusowane, `main` nie podnoszone | `main` ponad oknem 3D do pierwszej klatki (`board_order::apply(View3d / Raise3d / Board)`) | ZROBIONE (kod + testy czystej funkcji `board_order::plan` i sekwencji sesji + test kontraktu wywołań `window_events_go_through_the_board_order`); natywny z-order NIE_ZMIERZONO |
| Powrót 3D po pierwszej klatce | brak | `notify_first_frame` → `board_order::apply(FirstFrame)` na głównym wątku + `reportMap3dBoard(false)` | ZROBIONE (kod); test JS `the board is reported to the window order ... first frame` i Rust `after_the_board_the_3d_window_is_raised_last` |
| Limit 90 s | brak zmiany kolejności | `reportMap3dBoard(false)` przy `hideMap3dBoard` | ZROBIONE (kod + test JS `the board is taken down in the window order on a switch to 2D and on the 90 s limit`) |
| Przejście na 2D i awaria | fokus zostawał w oknie ukrytym | `board_order::apply(View2d)` (plan: tylko `main`, fokus) | ZROBIONE (kod + test `the_2d_view_drops_the_board_and_focuses_only_main` + test kontraktu wywołań); fokus natywnie NIE_ZMIERZONO |
| Fokus klawiatury przy `main` na wierzchu | brak | `main` dostaje fokus przy planszy (`show_and_focus` z planu `board_order::plan`) | ZROBIONE (kod + testy planu); efekt wejścia NIE_ZMIERZONO |

Testy rundy 5:
- Rust: `cargo test --features gpu3d --lib`: 407 passed, 0 failed, 14 ignored (w tym 5 nowych: `board_order::tests::*`). Log: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/test-r5.log`.
- Mutacja Rust: `stacking_order(true, true)` zamienione na [main, 3D] → `while_the_board_is_up_main_is_raised_last` FAILED (4 pass / 1 fail); plik przywrócony (cmp OK). Log: `test-r5-mut.log`.
- Mutacja JS: usunięte `reportMap3dBoard(false)` w `hideMap3dBoard` → 2 testy czerwone (pass 8 / fail 2); plik przywrócony (cmp OK). Log: `node-r5-mut.log`.

Testy obrony rundy 5 (po FAIL rundy 5, zarzuty 1-3):
- Kolejność okien przeniesiona do czystej funkcji `board_order::plan(Event, board_up, map3d_visible)` i jednego wejścia `board_order::apply` (wywołania z `apply_view`, `switch_to_2d`, `notify_first_frame`, `raise`, `accept_input`).
- Rust (obrona): `cargo test --features gpu3d --lib`: 415 passed, 0 failed, 14 ignored (w tym 8 nowych: 7 testów `board_order::tests::*` planu i sekwencji sesji, 1 test kontraktu `gpu3d::tests::window_events_go_through_the_board_order`). Log: `log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/test-r6.log`.
- Mutacja kontraktu A: usunięte `board_order::apply(app, board_order::Event::View3d)` z `apply_view` (tylko kod przed `mod tests`) → `window_events_go_through_the_board_order` FAILED (panicked mod.rs:1147); plik przywrócony (cmp OK). Log: `mut1-view3d.log`.
- Mutacja kontraktu B: usunięte `board_order::apply(&front_app, Event::FirstFrame)` z `notify_first_frame` → test FAILED (mod.rs:1148); przywrócony (cmp OK). Log: `mut2-firstframe.log`.
- Mutacja planu C: `plan` dla `FirstFrame` zachowuje planszę → `the_first_frame_takes_the_board_down_and_the_3d_window_gets_the_focus` i `the_session_keeps_main_on_top_until_the_first_frame` FAILED (11 pass / 2 fail); przywrócony (cmp OK). Log: `mut3-plan.log`.
- Pierwsza próba mutacji A/B usunęła też literały w teście i dała fałszywe „pass”; odrzucona, powtórzona z zawężeniem do kodu przed `mod tests` (logi `mut1-view3d.log`, `mut2-firstframe.log` są z powtórki).
- Clippy: `cargo clippy --lib --features gpu3d -- -D warnings` rc=0; `cargo clippy --lib -- -D warnings` rc=0. `cargo fmt -- --check` rc=0. `git diff --check` rc=0. `tools/i18n/check-new-code-en.mjs` rc=0 (0 trafień).
- Natywny z-order, fokus i widoczność planszy: NIE_ZMIERZONO (bez uruchamiania aplikacji Tauri).
- Node: `main.map3dBoard.test.mjs` + `main.mapView.test.mjs`: 18/18 pass. Log: `node-r5.log`.
- Clippy z cechą i bez (`-D warnings`): rc=0, 0 ostrzeżeń. Logi: `clippy-feat-r5.log`, `clippy-nofeat-r5.log`.
- `cargo fmt --check`: rc=0 (po rustfmt na zmienionych plikach).
- frontend-v2: `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `test:i18n`: rc=0 (log: `npm-summary-r5.log`).
- `git diff --check`: rc=0; brak polskich znaków w dodanych liniach.

Czego nie da się zmierzyć bez natywnego okna (NIE_ZMIERZONO): wizualna kolejność okien na Windows i Linux, to, które okno dostaje fokus w praktyce (WM może odrzucić `set_focus`), oraz zachowanie przy minimalizacji okna 3D. Test „przez prawdziwą obsługę okien” jest więc ograniczony do decyzji kolejności (czysta funkcja używana przez `front`) i do zdarzeń `main.ts`; sama wywołanie `set_focus` na prawdziwym oknie nie jest w teście.
