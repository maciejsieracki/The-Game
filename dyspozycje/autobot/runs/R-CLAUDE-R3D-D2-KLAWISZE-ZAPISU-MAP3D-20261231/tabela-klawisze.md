# Ctrl+S / Ctrl+L: stan i klawisz, web a port

Web: pin `07d2fbd72`. Ścieżki web względem `gra/src/`. „Ctrl” oznacza też Cmd (`metaKey`).
PRZED = baza `739b7ea5b` (zmierzone w jsdom na prawdziwych `input.js` i `main.ts`).
Okno main = `main`, okno 3D = `map3d`.

## Stan PRZED (pomiar)

| Okno | Klawisz | Co robił port | `preventDefault` |
|---|---|---|---|
| main | Ctrl+S | tylko `gpu3d_input {codeDown s}` (kamera); brak zapisu | nie |
| main | Ctrl+L | nic | nie |
| 3D | Ctrl+S | tylko `codeDown s` (kamera); nic do main | nie |
| 3D | Ctrl+L | tylko `codeDown l` (kamera ignoruje); nic do main | nie |

Droga klawisza z okna 3D do main: `public/map3d/input.js` -> komenda `gpu3d_input` -> `MapKey::from_payload` / `route`
(`src/gpu3d/window_keys.rs`) -> zdarzenie `map3d://key` -> `controller/mapWindowKeys.ts` (odtworzenie zdarzenia DOM).
Zapis i wczytanie w main przed zmianą: tylko przyciski „Zapisz grę” / „Wczytaj grę” (`controller/saveLoad.ts`,
`save_game` / `load_game`, jeden „ostatni zapis”). Sloty (`save_slots.rs`, D3-42) i okno listy
(`ui/saveLoadDialog.ts`) nie były zamontowane.

## Stany i klawisze

| # | Stan i klawisz | Web (plik:linia) | Port po: main | Port po: okno 3D | Werdykt |
|---|---|---|---|---|---|
| 1 | Gra, Ctrl+S | `main.ts:44013-44017` -> `doQuickSave(true)` `:37512-37527`: slot `autosave` (`game/save.ts:166`), nazwa `currentSaveLabel('quick')` `:37151`, `setLastPlayed`, komunikat „Szybki zapis (tura N)” 3 s | to samo | to samo (przez main) | ZROBIONE |
| 2 | Gra, Ctrl+L, są zapisy | `main.ts:44020-44024` -> `openLoadGameDialog(true)` `:26193-26214`: lista slotów (`ui/saveLoadDialog.ts`), wybór wczytuje od razu (`loadGameFromSlot` `:46005`), komunikat „Wczytano: «nazwa» (tura N)” + linia kontekstu, `setLastPlayed` | lista w main | main wychodzi na wierzch (`loadListShown`), po wyborze albo anulowaniu fokus wraca do 3D | ZROBIONE |
| 3 | Gra, Ctrl+L, brak zapisów | `main.ts:26195-26204`: tylko komunikat „Brak zapisów na tym urządzeniu.” 3,5 s | to samo | to samo, bez przeniesienia fokusu | ZROBIONE |
| 4 | Powtórzenie trzymanego klawisza | `:44013`, `:44020` nie czytają `e.repeat`: każde powtórzenie działa | jak web: jedno naciśnięcie/powtórzenie = jeden zapis | jak web | ZROBIONE |
| 5 | Ctrl+Shift+S / L | `e.key.toLowerCase()` | to samo | to samo | ZROBIONE |
| 6 | Fokus w polu tekstowym | `:44013-44024` nie sprawdzają pól | zapis/lista działa | okno 3D nie ma pól | ZROBIONE |
| 7 | Dvorak (`s` na `Semicolon`, `l` na `KeyP`) | po `e.key` | działa | działa | ZROBIONE |
| 8 | Układ z `s`/`l` na kodzie `KeyF`/`KeyM` | gałęzie F i M stoją wcześniej (`:43954-43977`) i kończą obsługę | nic | nic (webview zablokowany) | ZROBIONE |
| 9 | AltGr+S / L (Ctrl+Alt, `ś`/`ł`) | `e.key` inny niż `s`/`l`: nic | nic | nic | ZROBIONE |
| 10 | Ctrl+S na układzie bez łaciny (cyrylica) | `e.key` = `ы`: nic, bez `preventDefault` (przeglądarka może zapisać stronę) | jak web | nic, ale `preventDefault` po `code` (`KeyS`, `KeyL`) | RÓŻNICA: kryterium 3 (żaden skrót webview w oknie 3D) |
| 11 | S, L bez Ctrl/Cmd; Alt+S | S przesuwa kamerę (`render/camera.ts:278-281`) | bez zmian | bez zmian | ZROBIONE |
| 12 | Ctrl+S przesuwa też kamerę | `render/camera.ts:222` nie sprawdza modyfikatorów | bez zmian (`codeDown s`) | dwie wiadomości: kamera + kopia dla main (jak strzałki) | ZROBIONE |
| 13 | Ekran startowy / kreator, Ctrl+S | `:44013` działa też tu: zapisuje stan startowy (mapa z `:2123`) do `autosave` | nic (nie ma sesji silnika do zapisania) | okno 3D bez gry: klawisz odrzucany | RÓŻNICA: port nie ma stanu do zapisania |
| 14 | Ekran startowy / kreator, Ctrl+L | `openLoadGameDialog(true)` nad menu, wczytanie działa | lista, wczytanie pokazuje sesję i zamyka kreator | nie dotyczy | ZROBIONE |
| 15 | Panel miasta, listy HUD, „miasto czy jednostka?” | `:44013` bez warunków; wczytanie czyści stan (`prepareSessionForLoad` `:9774`) | to samo; wczytanie zamyka panele i wybór | to samo | ZROBIONE |
| 16 | Bitwa (szturm w 3D), Ctrl+S | zapisuje stan mapy (brak blokady bitwy) | klawisz dochodzi; silnik odmawia `save_game` w bitwie (DL-SLB-1) -> „Zapis nieudany: …” | jak main; kamera bitwy przesuwa się jak w web | RÓŻNICA: silnik, pozycja D6-46 |
| 17 | Bitwa, Ctrl+L | lista powstaje POD sceną bitwy (`z-index:520`, `ui/saveLoadDialog.ts:63`; bitwa 9999, `battle/battleScene.ts:2820-2830`): nie widać jej i nie da się w nią kliknąć, Esc ją zamyka, po bitwie jest na ekranie | lista w main ukryta do końca bitwy (`map3d://battle`), potem widoczna | klawisz przechodzi strażnika bitwy; main NIE wychodzi na wierzch w trakcie bitwy, dopiero po niej (jeśli lista nadal otwarta) | ZROBIONE |
| 17a | Bitwa: reszta okna main | warstwa bitwy przykrywa całą stronę | widok sesji i jego przyciski (też „Wczytaj grę”) działają w bitwie jak przed tematem | bitwa zajmuje okno 3D, nie main | RÓŻNICA: bitwa jest w osobnym oknie i nie przykrywa main; poza tym tematem (klawisze) |
| 18 | Jednostka w marszu (animacja) | brak warunku | działa | działa (strażnik marszu dotyczy tylko spacji) | ZROBIONE |
| 19 | W trakcie końca tury | brak warunku | działa; zapis nie blokuje N | działa | ZROBIONE |
| 20 | Lista już otwarta: Ctrl+L / Ctrl+S / Esc | Ctrl+L rysuje listę od nowa; Ctrl+S zapisuje; Esc zamyka (`:43912`, `escapeOverlayStack`) | to samo | to samo (Esc istniejącą drogą) | ZROBIONE |
| 21 | Lista otwarta, klik w mapę | okno listy zasłania mapę | main zasłonięty | okno 3D nadal przyjmuje klik | RÓŻNICA: blokada mapy pod oknami (poz. 78), poza tym tematem |
| 22 | Komunikat po klawiszu z okna 3D | jedno okno, komunikat nad mapą | komunikat w main | komunikat tylko w main (może być zasłonięty) | RÓŻNICA: nad oknem 3D nie ma warstwy komunikatów |
| 23 | Tekst nieudanego zapisu | „brak miejsca w zapisie przeglądarki” / „brak localStorage?” | „Zapis nieudany: {powód}” | jak main | RÓŻNICA: port zapisuje do plików, nie do przeglądarki |
| 24 | Zapis o błędnym/brakującym slocie, błąd wczytania | „Nie można wczytać tego zapisu.” `:46028`; „Błąd wczytywania zapisu.” `:46185` | to samo | to samo | ZROBIONE |
| 25 | Widok 2D (tylko port), spóźniony klawisz z okna 3D | BRAK ŹRÓDŁA (web nie ma dwóch widoków) | klawisze main działają | ignorowany, jak inne klawisze | BRAK ŹRÓDŁA |

## Czego ten temat nie zmienia

- Przyciski „Zapisz grę” / „Wczytaj grę” w widoku sesji: nadal „ostatni zapis” w stronie. Szybki zapis ustawia też
  ten ostatni zapis i od razu odświeża przyciski (bez wcześniejszego zapisu „Wczytaj grę” staje się aktywne), więc
  przycisk wczytuje go tak samo. Webowe „Zapisz grę” z menu pauzy (okno z nazwą) nie jest zamontowane.
- Natywne okno i Windows (w tym faktyczne zachowanie skrótów WebView2): NIE_ZMIERZONO.
