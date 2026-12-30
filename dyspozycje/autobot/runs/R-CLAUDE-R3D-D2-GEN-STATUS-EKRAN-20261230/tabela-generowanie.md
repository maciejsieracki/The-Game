# Tabela: od „Utwórz” do mapy — web (pin 07d2fbd72) vs port (runda 1)

Legenda: ZROBIONE = zgodne z webem i sprawdzone (test/harness); RÓŻNICA = odstępstwo z powodem; NIE_ZMIERZONO = brak pomiaru
w natywnej aplikacji lub w przeglądarce; PART = częściowo.

| # | Ekran / element / zdarzenie | Web (pin 07d2fbd72) | Port przed (cd51f700) | Port po (runda 1) | Status |
|---|---|---|---|---|---|
| 1 | Przycisk startu kroku 4 („Rozpocznij grę”) | newGameFlow.ts:2440, 2444 (`curStep = 5`) | ten sam krok 4 | ten sam krok 4 (`newGameFlow.ts` nav, ng-start-game) | ZROBIONE |
| 2 | Ekran generowania wchodzi od razu, bez kroku z przyciskiem | renderGenStep :2219-2318 (`cfg.onStart(p)` na końcu) | krok „Podsumowanie nowej gry” + przycisk „Utwórz grę” | `renderGenStep` wywołuje `cfg.onStart(p)` raz (`startSubmitted`) | ZROBIONE (harness rust-path: „exactly once”) |
| 3 | Wizualizacja 24 heksów (`gen-visual`) | :2198-2212 | brak | `buildGenVisual()` | ZROBIONE (DOM harness: brak nieoczekiwanych różnic) |
| 4 | Pierścień `.ring` | :2219+ | brak | `el('div','ring')` | ZROBIONE (DOM) |
| 5 | Tytuł „Generowanie świata…” | GT | „Podsumowanie nowej gry” | `ng-gen-title` (pl/en) | ZROBIONE (harness: tytuł) |
| 6 | Pierwszy status „🗺 Generowanie heksów mapy…” | GEN_STATUS[0] | brak | `ng-gen-status` (pl/en) | ZROBIONE (tekst); EN: tłumaczenie własne, nie przejrzane |
| 7 | Wiersze podsumowania parametrów | :2219+ | ta sama lista (ng-sum-*) | bez zmian | ZROBIONE (DOM harness, 0 nieoczekiwanych) |
| 8 | Notatki portu (brak podglądu, startNotice) | brak w webie | wyświetlane przy kroku 5 | wyświetlane przy ekranie generowania | RÓŻNICA: odstępstwo portu, zostawione celowo, bo informuje, że ustawienia (np. rywale, dealy, wojna epoki, automatyczna budowa) nie działają; do decyzji właściciela |
| 9 | Nakładka postępu generacji (`showMapLoadingOverlay`) | main.ts:44815-44850 (doStartGame), :44960-44966 (`setProgress`) | nieużywana w porcie | `onStart` otwiera nakładkę `mode: 'create'`, zamyka w `finally` | PART: podpięte w kodzie; w przeglądarce NIE_ZMIERZONO |
| 10 | Etykiety faz (10 faz + Gotowe) | gra/src/map/mapGenProgress.ts:12-23 | brak | `mg-phase-*` (pl/en), mapowanie `mapGenPhaseText` w main.ts | ZROBIONE (klucze i mapowanie); brak testu jednostkowego mapowania |
| 11 | Zdarzenie postępu z silnika (`handle_with_progress` dla CreateSession) | — (web: callback w tym samym wątku) | brak (engine_command używa `handle`) | `lib.rs` `handle_request` + `map_gen_progress.rs` emituje `engine_map_gen_progress` | ZROBIONE w kodzie; test Rust `create_session_progress_reaches_the_sink_and_ends_with_done` |
| 12 | Odbiór zdarzenia w froncie (tylko bieżąca próba) | — | — | `listenMapGenProgress(attempt, loading)` w main.ts | PART: brak testu frontu z prawdziwym zapisem zdarzeń (fixture) |
| 13 | Odświeżanie strony w trakcie generowania | web: wątek główny + nakładka z await | — | `engine_command` jest zwykłą (synchroniczną) komendą Tauri; generacja blokuje wątek główny, więc zdarzenia mogą dotrzeć dopiero po odpowiedzi | RÓŻNICA / ZALEŻNOŚĆ od D3-34 (engine_command poza głównym wątkiem); NIE_ZMIERZONO (brak natywnego uruchomienia) |
| 14 | Koniec generowania (Done 100) i zniknięcie nakładki | generator.ts:849, nakładka znika | — | zdarzenie `done` z silnika; `finally` ukrywa nakładkę | PART: zachowanie zgodne w kodzie; NIE_ZMIERZONO w przeglądarce |
| 15 | Podwójne kliknięcie „Rozpocznij” → jedna sesja | — | — | przycisk znika przy pierwszym kliknięciu; `startSubmitted` | ZROBIONE w kodzie; PART w testach (brak osobnego testu podwójnego kliknięcia na ekranie generowania) |
| 16 | Błąd tworzenia → ekran błędu D2-62 → powrót do kreatora z wyborami | — (web nie ma kroku błędu) | wróć na krok 5 z przyciskiem | wróć na krok 4 (ustawienia), wybory zachowane, start dopiero po kliknięciu | RÓŻNICA: brak automatycznego ponowienia po „Wróć do kreatora” (jest to wymóg, by nie startować drugi raz samoczynnie) |
| 17 | Ścieżka błędu startu w testach `main.newgame-error.test.mjs` | — | 21 testów zielonych | 3 testy czerwone (ID 14, 16, 21 — patrz raport) | FAIL |
| 18 | Porównanie z webem w Chromium (zrzuty, dwa rozmiary okna) | zrzut-chromium.mjs (wzór) | — | nie wykonano w tej rundzie | NIE_ZMIERZONO |
