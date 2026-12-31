# Tabela D2-17: ekran ładowania okna map3d vs web (pin 07d2fbd72)

Wzorzec: `gra/src/ui/mapLoadingOverlay.ts` (web), wywołania w `gra/src/main.ts` (nowa gra 44946, wczytanie 44826, postęp `setProgress` 44965, błąd 44968, `hide` 92).
Port: `src-tauri/frontend-v2/public/map3d/index.html` (strona okna map3d), `src-tauri/src/gpu3d/{runtime,mod}.rs` (sygnał pierwszej klatki).

## Pomiar PRZED / PO (statyczny: kod i zliczenia; okna natywnego NIE uruchamiano)

| Pomiar | PRZED (baza aaf2a46) | PO (ta runda) |
|---|---|---|
| wystąpienia `civ-map-load` w `public/map3d/index.html` | 0 | 21 |
| wywołanie `civMap3dFirstFrame` / `on_first_frame` w `src-tauri/src/gpu3d` | 0 | 6 miejsc (runtime.rs:135,139,1522,1710,1850,1856; mod.rs:363-368,448) |
| co okno pokazuje przed pierwszą klatką sesji | brak nakładki; okno ma tylko przezroczystą stronę i surface; pierwsza prezentowana klatka to solid frame `CLEAR_COLOR` (runtime.rs:320, gałąź `None` w `render`, runtime.rs:700) | to samo tło pod nakładką; nakładka „Tworzenie świata” zasłania je do pierwszej klatki sesji |
| co okno pokazuje w pierwszej klatce sesji | klatka mapy; brak nakładki wcześniej | klatka mapy; nakładka znika dokładnie przy tej klatce |

## Elementy ekranu web

| # | Element web (plik:linia @07d2fbd72) | Port PRZED | Port PO | Status |
|---|---|---|---|---|
| 1 | Nakładka pełnoekranowa, tło `rgba(8,12,18,.92)` (mapLoadingOverlay.ts:45-48) | BRAK | index.html `.civ-map-load-overlay`, te same wartości | ZROBIONE |
| 2 | Panel z ramką i cieniem (mapLoadingOverlay.ts:54) | BRAK | `.civ-map-load-panel`; kolor tła #161c27 przybliżony (web: `var(--bg-card)`, brak tokenów marki w oknie 3D) | RÓŻNICA (kolor) |
| 3 | Tytuł „Tworzenie świata” (mapLoadingOverlay.ts:185) | BRAK | tekst statyczny w index.html, kolor złoty jak `--text-gold` | ZROBIONE (tylko tryb tworzenia) |
| 4 | Tytuł „Wczytywanie zapisu” w trybie load (mapLoadingOverlay.ts:182) | BRAK | brak: okno 3D nie zna trybu i etykiety sejwu | BRAK W PORCIE |
| 5 | Linia meta: rozmiar · typ mapy (mapLoadingOverlay.ts:186) | BRAK | brak: okno 3D nie dostaje danych mapy | BRAK W PORCIE |
| 6 | Faza „Przygotowanie…” (mapLoadingOverlay.ts:188) | BRAK | tekst startowy w index.html; aktualizacja fazy (`setProgress`, main.ts:44965) nie dociera do okna 3D | ZROBIONE (start); BRAK W PORCIE (postęp) |
| 7 | Licznik „Upłynęło: m:ss” co 1 s (mapLoadingOverlay.ts:209, 225) | BRAK | JS `tick()` co 1 s, ten sam format | ZROBIONE |
| 8 | Pasek postępu, szerokość od `setProgress` (mapLoadingOverlay.ts:102) | BRAK | pasek 0 %; brak źródła postępu w oknie | RÓŻNICA (zawsze 0 %) |
| 9 | Spinner (mapLoadingOverlay.ts:109) | BRAK | `.civ-map-load-spinner`, ta sama animacja | ZROBIONE |
| 10 | Zdjęcie nakładki po gotowej scenie: `loading.hide()` (main.ts:92) | BRAK | `civMap3dFirstFrame()` wywołane z Rust po pierwszej prezentowanej klatce sesji (`notify_first_frame`, `hide_loading_panel`) | ZROBIONE (sygnał = pierwsza klatka sesji, nie koniec generacji w web) |
| 11 | Stan błędu: komunikat + „Spróbuj ponownie” (mapLoadingOverlay.ts:237-252) | BRAK | BRAK: nakładka zostaje przy błędzie GPU; błędy GPU to poz. 18/86 (osobne tematy, nie dublowane) | BRAK W PORCIE |
| 12 | Blokada zdarzeń kanwy pod nakładką (mapLoadingOverlay.ts:86-101) | BRAK | nakładka ma `pointer-events:auto` i zasłania stronę do pierwszej klatki; wejście map3d (input.js) nie jest wysyłane przed klatką | ZROBIONE (równoważne) |

## Zastrzeżenia

- Okno natywne i Windows: NIE_ZMIERZONO (nie uruchamiano aplikacji Tauri; zakaz z dispatchu). Wygląd potwierdza tylko kod i zliczenia.
- Napisy PL są wpisane w index.html z markerami `i18n-allow` (strona statyczna bez i18n). Wersja EN i wybór języka nie są zrobione.
- Test jednostkowy `first_frame_hook_runs_once_at_the_first_presented_frame` sprawdza kontrakt haczyka `notify_first_frame` (jednorazowość), a nie samo miejsce wywołania w pętli renderu, bo pętla wymaga GPU. Cofnięcie wywołania w `thread_main` nie czerwieni tego testu.
- Kolory panelu są przybliżone (patrz wiersz 2).
