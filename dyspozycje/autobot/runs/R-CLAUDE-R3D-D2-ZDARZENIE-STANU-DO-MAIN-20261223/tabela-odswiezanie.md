# Co odświeża się po rozkazie na mapie: web i port

Web @07d2fbd72: `gra/src/main.ts` (bez nazwy pliku), `gra/src/ui/hud.ts` (HUD), `gra/src/ui/hudPanelDismiss.ts`. Dane minimapy liczy `gra/src/map/minimap.ts`, rysuje je `gra/src/ui/minimapHud.ts` (pliku `ui/minimap.ts` z dispatchu w pinie nie ma).
Port, `src-tauri/src/gpu3d/`: `runtime.rs` (RT), `map_click.rs` (MC), `state_event.rs` (SE). Port, `src-tauri/frontend-v2/src/`: `controller/mapStateEvents.ts` (MSE), `controller/cameraFocusPanels.ts` (CFP), `main.ts` (MAIN).

## Mechanizm

| | Web | Port |
|---|---|---|
| kto woła | koniec każdego rozkazu: `refreshFog` (13475, ustawia `markMinimapDirty`) i `refreshD1bHud` (18835) | RT:598 (klik), RT:637 (Escape) -> `map3d://state-changed` z `sessionGeneration` -> MSE |
| co odświeża | HUD:2201 `updateHud`: pasek, minimapa (HUD:1962, tylko gdy „brudna”), panel boczny (HUD:2018), listy i toolbar (HUD:2062-2070) | MSE -> CFP:390 `refresh`: `get_state` i `render_session` -> CFP:268 minimapa i lista armii, MAIN:519 reszta widoku sesji |

## Zdarzenia

| Rozkaz | Web odświeża | Port | Stan |
|---|---|---|---|
| marsz, ruch od razu | koniec animacji 44113-44196: `refreshFog`, `updateHud`, `refreshD1bHud`: minimapa, mgła, lista armii | klik MC:443 -> RT:598, jedno zdarzenie | ZROBIONE. Różnica: main pokazuje nowe pole od razu po rozkazie, web po dojściu figurki (silnik portu zmienia stan od razu) |
| marsz tylko zaplanowany | 31293 `refreshD1bHud` | RT:598 | ZROBIONE |
| nowy cel zamiast starego | 32110 i ruch jak wyżej | RT:598 | ZROBIONE |
| zaznaczenie jednostki | 7263 `setArmyListSelectedId`, 7264 zamknięcie listy, `refreshD1bHud`; minimapa się nie zmienia | klik MC:421 -> RT:598, jedno zdarzenie | ZROBIONE, z różnicą 1 |
| odznaczenie (klik poza mapą, Escape) | 7090-7106: kasuje też zaplanowany marsz bez ataku, `setArmyListSelectedId(null)`, `refreshD1bHud` | RT:598 i RT:637; silnik kasuje marsz tak samo (`playable.rs:1879`) | ZROBIONE. To jest „odwołanie marszu” okna 3D |
| przycisk „Zatrzymaj” | 31729 `stopPlannedMarchForSelected`: `clearPlannedMarch(selectedId, true)`, komunikat „Zatrzymano”, `refreshD1bHud` | komenda silnika jest: `cancel_planned_march` z `force: true` (`rust-port/engine/src/bridge.rs:75`, typ w `controller/bridgeTypes.ts:67`); w main nie ma przycisku, który by ją wysłał | BRAK ŹRÓDŁA: tylko panel armii w main z przyciskiem „Zatrzymaj” |
| założenie pierwszego miasta | 16504-16520: `refreshFog`, `exitBuildMode`, `updateHud`, `refreshD1bHud`, komunikat „Miasto … założone!” | klik MC:293 -> RT:598 | ZROBIONE: minimapa, lista armii, rywale, „Załóż miasto” zamienia się w nazwę miasta z komunikatem jak po założeniu z main |
| rozkaz odrzucony | tylko podpowiedź, np. 31249, 31271 | nic | ZROBIONE; samych podpowiedzi okno 3D nie ma (stan sprzed tematu) |
| najechanie, kamera, przeciąganie | podgląd trasy; ramka widoku na minimapie HUD:1959 | nic | ZROBIONE; ramka: BRAK ŹRÓDŁA, położenie kamery w main, D2-14 |
| pytanie „miasto czy jednostka” | stan bez zmian | osobne zdarzenie D2-43, bez zdarzenia stanu | ZROBIONE |
| koniec bitwy z okna 3D | `refreshFog`, `refreshD1bHud` | mechanizm gotowy, rozkazu jeszcze nie ma | BRAK ŹRÓDŁA: D2-8 |

## Panele

| Panel web | Port w main | Stan |
|---|---|---|
| minimapa (HUD:1962) | CFP:276, ten sam element | ZROBIONE |
| lista armii (HUD:2068) | CFP:277, ten sam element | ZROBIONE |
| toolbar (HUD:2064) | medalion armii: stan zależy tylko od otwarcia listy, nie od rozkazu | nic do zrobienia |
| tryb zakładania miasta (`buildModeApi`, HUD:2065) | panel „Załóż miasto”, MAIN:519 | ZROBIONE |
| panel wybranego pola (HUD:2018, `sidePanelHud`) | panel heksu w main, MAIN:539 | ZROBIONE |
| rywale (panel tylko w porcie) | MAIN:434 | ZROBIONE |
| wiersz stanu i surowe dane (tylko w porcie) | MAIN:533 i teksty widoku | ZROBIONE |
| pasek zasobów i dolny pasek tury (HUD:2063) | nie są zamontowane; main ma „Tura: N”, okno 3D nie zmienia tury | BRAK ŹRÓDŁA: montaż pasków w main |
| pasek armii (`armyStackApi`, HUD:2066) | nie jest zamontowany | BRAK ŹRÓDŁA: panel armii w main |
| lista miast, lista dyplomacji, nauka (HUD:2067-2070) | nie są zamontowane | BRAK ŹRÓDŁA: panele miast (D2-35), dyplomacji i nauki |
| panel boczny z wydarzeniami tury (HUD:2018) | nie jest zamontowany | BRAK ŹRÓDŁA: dziennik wydarzeń silnika i montaż w main |

Panel zamontowany później dostaje nowy stan w jednym miejscu: `refreshSession` (MAIN:519).

## Różnice wobec web, celowe

1. **Otwarta lista armii zostaje otwarta.** W web każdy klik w mapę zamyka listę (32478 `dismissMapOverlayModes`, `hudPanelDismiss.ts` przy `pointerdown`), a zaznaczenie zamyka ją jeszcze raz (7264). Port ma ją zachować, bo tak każe kryterium 3 dispatchu. Zamyka ją nadal tylko pytanie „miasto czy jednostka” (D2-43).
2. **Znacznik zaznaczenia na liście** pojawia się, gdy zaznaczona jest pierwsza jednostka stosu. Klik w mapę wybiera najsilniejszą, więc przy stosie wiersz bywa nieoznaczony. Tak samo działa web (8241 `lead = group[0]`, `armyListHud.ts` porównuje `id`), więc nic nie zmieniałem.
