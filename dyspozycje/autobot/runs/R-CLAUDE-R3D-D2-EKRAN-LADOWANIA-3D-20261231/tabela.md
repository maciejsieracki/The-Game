# Tabela D2-17: ekran ładowania okna map3d vs web (pin 07d2fbd72)

Wzorzec: `gra/src/ui/mapLoadingOverlay.ts` (web), wywołania w `gra/src/main.ts` (nowa gra 44946, wczytanie 44826, postęp `setProgress` 44965, błąd 44968, `hide` 92).
Port: `src-tauri/frontend-v2/public/map3d/index.html` (strona okna map3d), `src-tauri/src/gpu3d/{runtime,mod}.rs` (sygnał pierwszej klatki).

## Pomiar PRZED / PO (statyczny: kod i zliczenia; okna natywnego NIE uruchamiano)

| Pomiar | PRZED (baza aaf2a46) | PO (ta runda) |
|---|---|---|
| wystąpienia `civ-map-load` w `public/map3d/index.html` | 0 | 21 |
| wywołanie `civMap3dFirstFrame` / `on_first_frame` w `src-tauri/src/gpu3d` | 0 | 6 miejsc (runtime.rs:135,139,1522,1710,1850,1856; mod.rs:363-368,448) |
| co okno pokazuje przed pierwszą klatką sesji | brak nakładki; okno ma tylko przezroczystą stronę i surface; pierwsza prezentowana klatka to solid frame `CLEAR_COLOR` (runtime.rs:320, gałąź `None` w `render`, runtime.rs:700) | to samo tło; nakładka „Tworzenie świata” jest w DOM, ale czy jest widoczna nad powierzchnią wgpu, NIE ZWERYFIKOWANO (spike RR-T1: HTML nie był widoczny nad wgpu, `mod.rs:1-18`) |
| co okno pokazuje w pierwszej klatce sesji | klatka mapy; brak nakładki wcześniej | klatka mapy; wywołanie `civMap3dFirstFrame` przy tej klatce (kod); efekt widoczny NIE ZWERYFIKOWANO |

## Elementy ekranu web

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

## Zastrzeżenia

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
| 6 | Faza „Przygotowanie…” (mapLoadingOverlay.ts:188) | BRAK | tekst startowy `main` | ZROBIONE (tekst); postęp fazowy (`setProgress`) nie podłączony |
| 7 | Licznik „Upłynęło: m:ss” (mapLoadingOverlay.ts:209, 225) | BRAK | licznik `main` co 1 s | ZROBIONE w kodzie wspólnym z web |
| 8 | Pasek postępu (mapLoadingOverlay.ts:102) | BRAK | 0 %, brak źródła postępu | RÓŻNICA (zawsze 0 %) |
| 9 | Spinner (mapLoadingOverlay.ts:109) | BRAK | spinner `main` | ZROBIONE |
| 10 | Zdjęcie nakładki po gotowej scenie (main.ts:92 `loading.hide()`) | BRAK | zdarzenie `map3d://first-frame` z pętli renderu (test jsdom: zdjęcie po zdarzeniu; test Rust: wywołanie w pętli, kontrakt tekstowy) | ZROBIONE (sygnał = pierwsza klatka sesji); test jsdom po stronie main; po stronie Rust test wywołania w pętli jest KONTRAKTEM TEKSTOWYM (`runtime.rs`, `first_frame_hook_is_called_from_the_render_loop`), a nie wykonaniem pętli; test przez prawdziwą pętlę NIE (wymaga GPU) |
| 11 | Stan błędu „Spróbuj ponownie” (mapLoadingOverlay.ts:237-252) | BRAK | BRAK (błędy GPU = poz. 18/86, osobne tematy) | BRAK W PORCIE |
| 12 | Blokada zdarzeń kanwy (mapLoadingOverlay.ts:86-101) | BRAK | blokada kanwy `main` (okno 3D to osobne okno) | NIE_ZMIERZONO |

Próbne scalenie z D2-33 (gałąź claude-d2-gen-ekran, `map_gen_progress.rs`, raporty postępu w `handle_create_session`): D2-33 może zasilić fazę i pasek (wiersze 6 i 8) przez ten sam overlay; ten temat nie dubluje raportów postępu.

Zastrzeżenia:
- WIDOCZNOŚĆ (blokada READY_FOR_DEPLOY): plansza jest w oknie `main`, pierwsza klatka w oknie `map3d` (osobne okno natywne, bez `parent`, bez `set_position`). Dowód statyczny NIE istnieje i kod mówi przeciwnie: okno 3D jest pokazywane i dostaje fokus (`gpu3d/mod.rs:565` `show()`, `:591` i `:598` `raise()` z `set_focus()`), więc nic w kodzie nie stawia `main` nad nim. Status: NIE_ZMIERZONO (zakaz uruchamiania Tauri). Rozstrzygnięcie: wariant A/B/C z sekcji „Blokada — widoczność” (decyzja właściciela) albo zgoda na natywną weryfikację.
- Zachowanie przy minimalizacji okna 3D: NIE_ZMIERZONO; ochroną jest limit 90 s w `main.ts`.
- Ponowne otwarcie 3D bez nowej sesji nie pokazuje planszy, jeśli pierwsza klatka tej sesji już była (haczyk jednorazowy na generację).
