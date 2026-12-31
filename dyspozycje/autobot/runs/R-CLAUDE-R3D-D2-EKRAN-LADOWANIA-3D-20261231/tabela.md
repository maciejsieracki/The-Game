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
- Test jednostkowy `first_frame_hook_runs_once_when_called` (runtime.rs) sprawdza kontrakt haczyka `notify_first_frame` (jednorazowość), a nie miejsce wywołania w pętli renderu. Cofnięcie wywołania w `thread_main` (runtime.rs:1710) nie czerwieni żadnego testu. **Kryterium 2 z dispatchu NIE JEST SPEŁNIONE w części „test na prawdziwej ścieżce pętli”; eskalacja do właściciela** (wymaga GPU lub wydzielenia decyzji z pętli).
- **BLOKADA — widoczność:** kod nakładki i wywołania istnieją, ale czy gracz je widzi, nie wiadomo. Okno map3d ma przezroczystą webview, nad którą (wg spike RR-T1, `mod.rs:1-18`) renderuje wgpu; nakładka HTML może być zasłonięta od chwili utworzenia powierzchni. Natywna weryfikacja jest zakazana w tym temacie, więc status to NIE ZWERYFIKOWANO. Żaden wiersz „ZROBIONE” nie opisuje efektu wizualnego.
- **BLOKADA — tryb load i stan błędu (wiersze 4, 5, 8, 11):** web wybiera tytuł wg trybu (mapLoadingOverlay.ts:172-188) i pokazuje błąd z „Spróbuj ponownie” (:237-252). Port ma na sztywno „Tworzenie świata” (index.html:32) i nie ma sygnału trybu ani błędu w oknie 3D. **DO DECYZJI CZŁOWIEKA:** czy to zostaje w D2-17 (wymaga sygnału trybu z silnika do okna), czy idzie do osobnego ID. Błędy GPU to poz. 18/86 (osobne tematy).
- Kolory panelu są przybliżone (patrz wiersz 2).
