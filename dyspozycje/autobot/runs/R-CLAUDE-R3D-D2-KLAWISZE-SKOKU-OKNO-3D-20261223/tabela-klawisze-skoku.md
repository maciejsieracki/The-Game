# Tabela: Esc, spacja, N i zmiana miasta — web (pin 07d2fbd72) → port

Skróty ścieżek: `web main.ts` = `gra/src/main.ts`; front = `src-tauri/frontend-v2/src/`; `gpu3d/` = `src-tauri/src/gpu3d/`.
PRZED: w oknie map3d działał tylko Esc (kasował zaznaczenie w `gpu3d/runtime.rs`), w main tylko spacja i Esc listy armii.

Droga klawisza z okna map3d (jedna dla wszystkich trzech):
`public/map3d/input.js:27,48` (DOM → `gpu3d_input` z `code` i `repeat`) → `gpu3d/mod.rs:395,406` (`accept_input` → `Gpu3dHandle::take`)
→ `gpu3d/window_keys.rs:50` (`MapKey::route`, blokady) → zdarzenie `map3d://key` do main → `controller/mapWindowKeys.ts:54-59`
(`listenMapKeys`: zdarzenie DOM `keydown` na `body` strony main) → te same listenery co klawisz naciśnięty w main.

## Esc (web main.ts:43910-43930 oraz stos `ui/escapeOverlayStack.ts:67-74`)

| Gałąź web | Okno main | Okno map3d | Stan |
|---|---|---|---|
| Wierzchni panel ze stosu (faza capture, zatrzymuje zdarzenie), `escapeOverlayStack.ts:67-74` | lista armii: `ui/armyListHud.ts:322` | ta sama, przez `mapWindowKeys.ts:59` | ZROBIONE dla listy armii (jedyny panel ze stosu montowany w sesji) |
| `defaultPrevented` → nic, :43911 | `mapWindowKeys.ts:42` | jak main | ZROBIONE |
| Okno zapisu/wczytania, :43912-43915 | — | — | BRAK ŹRÓDŁA: `saveLoadDialog` nie jest montowany (zapis jest sekcją strony); montaż: UI |
| Menu pauzy, :43916-43919 | — | — | BRAK ŹRÓDŁA: `gamePauseMenu` nie jest montowane; UI |
| Tryb okolicy miasta, :43920-43924 | — | — | BRAK ŹRÓDŁA: brak trybu okolicy i komendy silnika; miasta (D4) |
| Odznaczenie jednostki, :43925 → :7138-7143 | `mapWindowKeys.ts:42` → `main.ts:304` → `cameraFocusPanels.ts:330` → `cameraFocus.ts:58` → `gpu3d/runtime.rs:682,577` | jak main | ZROBIONE; w widoku 3D. W widoku 2D main nic nie robi (2D nie pokazuje zaznaczenia, web nie ma 2D) |
| Zamknięcie panelu miasta, :43928 (`hideCityPanelFull`) | — | — | BRAK ŹRÓDŁA: panel miasta nie jest montowany w main; miasta/UI (D4, D2-35) |
| Bitwa otwarta: bez odznaczenia, :6742 | `gpu3d/runtime.rs:670` `map_input` (bitwa → wyjście) | `window_keys.rs:56` | ZROBIONE |

## Spacja (web main.ts:43932-43940)

| Gałąź web | Okno main | Okno map3d | Stan |
|---|---|---|---|
| Fokus w polu tekstowym, :43935 | `cameraFocus.ts:152` | nie dotyczy: kliknięcie mapy w web zabiera fokus polu; `mapWindowKeys.ts:58` robi to samo | ZROBIONE |
| Autorepeat, :43936 | `cameraFocus.ts:152` | jak main, `repeat` idzie w zdarzeniu | ZROBIONE |
| Galeria (`galleryOn`), :43936 | — | — | BRAK ŹRÓDŁA: galeria deweloperska nie jest przeniesiona; bez wpływu na grę |
| Animacja ruchu (`isAnimating`), :43936 | — | `window_keys.rs:56`, `runtime.rs:606,1053` | map3d: ZROBIONE. main: BRAK ŹRÓDŁA — main nie wie o animacji okna 3D; daje to kanał D2-30. Stan sprzed tematu, bez zmian |
| Trwający koniec tury, :43936 | `cameraFocusPanels.ts:291` | jak main | ZROBIONE |
| `isWorldMapUnitMode`, :6733-6750 | bitwa: silnik odrzuca `select_unit` | bitwa: `window_keys.rs:56` | ZROBIONE dla bitwy; pozostałe panele (scalanie, podział, oblężenie, wybór w mieście) niezamontowane: BRAK ŹRÓDŁA |
| Następna armia z ruchem lub w oblężeniu + jeden skok kamery, :7308-7327, `game/next-active-unit.ts` | `cameraFocusPanels.ts:282` (`cycleUnit`), `:166` (`nextArmy`) | ta sama funkcja | ZROBIONE |
| Brak takiej armii → kasuje zaznaczenie, bez skoku, :7317-7320 | `cameraFocusPanels.ts:282` | ta sama funkcja | ZROBIONE |
| Uśpienie, fortyfikacja w polu, auto-eksploracja, garnizon | — | — | BRAK ŹRÓDŁA: tych pól nie ma w stanie silnika (opis przy `armyEntries`); silnik |

## N (web main.ts:44026-44037 → `advanceSeat` :43815-43892)

Przed tematem main nie miał N ani przycisku końca tury. Teraz oba okna wołają jedną funkcję.

| Gałąź web | Okno main | Okno map3d | Stan |
|---|---|---|---|
| Rozpoznanie `KeyN` albo litera n, :44027 | `mapWindowKeys.ts:39-49` | `input.js:27` + jak main | ZROBIONE; litery g/f/m/b na klawiszu N idą w web do wcześniejszych gałęzi, więc N ich nie bierze |
| Fokus w polu tekstowym, :44028-44032 | `mapWindowKeys.ts:46` | nie dotyczy (jak spacja) | ZROBIONE |
| Autorepeat: web go nie sprawdza | `mapWindowKeys.ts:48-49` | jak main | ZROBIONE jak w web: w trakcie końca tury odrzucony, po nim kończy kolejną turę |
| Trwający koniec tury (`endTurnInProgress`), :37966 i dalej | `mapWindowKeys.ts:107` | jak main | ZROBIONE |
| Brak pierwszego miasta, :37972 | `mapWindowKeys.ts:95` | jak main | ZROBIONE |
| Tylko port: trwa wczytywanie zapisu albo silnik ma inną sesję niż pokazana (brak takiej gałęzi w :44026-44037; w porcie silnik i widok są osobno) | `mapWindowKeys.ts:91` | jak main | ZROBIONE: N nie kończy tury |
| Bitwa / koniec gry, :37966 i dalej | silnik odrzuca `advance_turn` (`playable.rs:2310-2314`) | bitwa: `window_keys.rs:56`; koniec gry: jak main | ZROBIONE |
| Oferta handlowa AI czeka na decyzję | — | — | BRAK ŹRÓDŁA: brak ofert w stanie sesji; dyplomacja |
| Podpowiedź o blokadzie (`hintEndTurnBlocked`, :38021) | tylko `console.warn` | jak main | BRAK ŹRÓDŁA: w main nie ma `showHintMessage`; UI |
| Wielu graczy (następny fotel), :43866-43882 | — | — | BRAK ŹRÓDŁA: `hotSeatSupported: false`; silnik |
| Koniec tury świata, :43587 | `mapWindowKeys.ts:99-101` (`advance_turn` → `render_session` → `presentSession`) | jak main; okno 3D odświeża istniejące `SessionChanged` | ZROBIONE |
| Ekran przejścia tury (`beginTurnTransition`) | — | — | BRAK ŹRÓDŁA: nie jest montowany; UI |

## Zmiana miasta strzałkami (web `ui/cityUxFrame.ts:131-146`, skok kamery main.ts:9144)

| Gałąź web | Okno main | Okno map3d | Stan |
|---|---|---|---|
| ←/→, przecinek/kropka przy otwartym panelu → poprzednie/następne miasto | handler jest (`ui/cityUxFrame.ts:131`), panel niezamontowany | `gpu3d/camera.rs:321,339` już zatrzymuje ←/→ przy otwartym panelu | BRAK ŹRÓDŁA: `main.ts` nie montuje panelu miasta (`openCityPanel` w `cameraFocusPanels.ts` jest pusty) i nic nie wysyła `saveFocus`; montaż: D4 / D2-35 |
| Skok kamery na nowe miasto, :9144 | gotowy wyzwalacz `onCityPanelOpen` w `cameraFocus.ts`, bez wywołującego | — | jak wyżej |

Po montażu panelu ←/→ z okna 3D wystarczy dopisać do klawiszy w `input.js` (`isGameKey`); dalsza droga już działa.
