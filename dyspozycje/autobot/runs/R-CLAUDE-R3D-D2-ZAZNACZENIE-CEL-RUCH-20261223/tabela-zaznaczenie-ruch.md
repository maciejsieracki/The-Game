# Zaznaczenie, zasięg i trasa w trakcie i po ruchu: web i okno 3D

Pin web: `07d2fbd72`, plik `gra/src/main.ts` (skrót `m:`). Port: `src-tauri/src/gpu3d/runtime.rs` (`rt:`),
`src-tauri/src/gpu3d/scene.rs` (`sc:`), silnik `rust-port/engine/src/domain/` (`en:`). Numery linii portu: stan po tym temacie.

Wspólne dla portu: okno rysuje `overlays.selection`, `reachable` i `pathRoute` klatki silnika
(`en:overlays_view.rs` `selection`, `reachable_overlay`, `path_route_overlay`) w `sc:807` `unit_object_batches`,
a numery tur w `sc:433` `route_label_batches`. Zaznaczenie w obu wersjach to jedna wartość (`selectedId` / `selected_unit_id`).

## Sytuacje mające źródło w porcie

| # | Sytuacja | Web: zaznaczenie / pierścień / zasięg / trasa | Port | Wynik |
|---|---|---|---|---|
| 1 | Zaznaczenie jednostki | jest / na jednostce / zasięg gdy ma ruch / wyczyszczona, `hoverKey = null`, potem trasa planu (`m:7247-7266`) | pierścień, zasięg i plan z klatki; kursor poprzedniego zaznaczenia czyszczony w `sc:574-589` | była różnica (stara trasa kursora od nowej jednostki), **naprawione** |
| 2 | Wydanie rozkazu (start animacji) | jest / od razu na CELU odcinka / brak / brak, `hoverKey = null` (`m:31290`, `m:31423-31428`) | `rt:364` `set_gliding(true)`, filtr `sc:811`, `sc:439`; pierścień z klatki stoi na celu | była różnica (od pierwszej klatki widać zasięg z celu, trasę i numery tur), **naprawione** |
| 3 | W trakcie animacji, ruch myszy | bez zmian, podgląd trasy zablokowany (`isAnimating`, `m:32296-32300`) | `rt:551` | była różnica, **naprawione** |
| 4 | W trakcie animacji, zmiana zoomu | nakładki bez zmian (kamera ich nie dotyka, `m:44285`) | flaga w scenie działa też przy pełnej przebudowie obiektów (`sc:811`) | zgodne po naprawie #2 |
| 5 | Koniec animacji, zostały punkty ruchu | jest / na jednostce / zasięg z nowego heksu / brak do ruchu myszy (`m:44166-44174`, `m:31462-31466`) | `rt:396` `set_gliding(false)`; kursor wyczyszczony `sc:580` | była różnica (zasięg pokazywał się przed końcem ruchu, wracała trasa do starego heksu kursora), **naprawione** |
| 6 | Koniec animacji, marsz na kilka tur | jest / na jednostce / brak bez punktów ruchu (`m:44175-44178`) / reszta trasy planu z numerami tur (`m:31474`, `m:31146-31179`) | `rt:396`; plan w `en:playable_movement.rs:364` `preview_path` | zgodne po naprawie #2 |
| 7 | Rozkaz bez punktów ruchu (sam plan) | jest / na jednostce / brak / trasa planu, `hoverKey = null` (`m:31290-31295`) | brak animacji; plan z klatki, kursor czyszczony `sc:580` | zgodne (z kodu, bez osobnego testu) |
| 8 | Ruch myszy przy zaplanowanym marszu | trasa planu, nie kursora (`m:32335-32338`) | `en:overlays_view.rs` `path_route_overlay` (plan przed kursorem) | zgodne (test 2) |
| 9 | „Zatrzymaj” marsz | jest / bez zmian / bez zmian / wyczyszczona (`m:31729-31736`, `m:31071-31073`); `hoverKey` zostaje, więc trasa kursora wraca dopiero po wejściu na inny heks (`m:32318`) | `CancelPlannedMarch`, plan w kluczu `sc:165`, `sc:580`; heks kursora z chwili anulowania zapamiętany `sc:583-584` i pomijany `sc:658`, `rt:556` | były dwie różnice: w miejsce planu wchodziła trasa do heksu kursora (r1 Operator), a ruch myszy w obrębie tego samego heksu rysował ją od razu (r1 Obrona); **naprawione** (testy `march_of_several_turns_…`, `cancelled_march_…`) |
| 10 | Odznaczenie (Escape) | brak wszystkiego (`m:7096-7106`, `m:43925`) | `rt:569` `clear_selection` | zgodne |
| 11 | Odznaczenie w trakcie animacji | brak wszystkiego, animacja trwa, na jej końcu nic nie wraca (`m:44166`: `selectedId === finishedId`) | `rt:569`, `rt:382` | zgodne (test 3) |
| 12 | Koniec tury | brak wszystkiego (`m:43720`); późniejsze `syncPlayerUnitSelectionOnMap` nic nie robi, bo `selectedId` jest `null` (`m:7116`) | `en:playable.rs:2415` | nakładki zgodne; kursor sprzed końca tury wracał po ponownym zaznaczeniu, **naprawione** `sc:580` |
| 13 | Koniec tury w trakcie animacji | jednostka od razu na celu, odznaczona (`m:43618-43666`, `m:43720`) | reload kasuje animację (`rt:336`), `rt:355` | zgodne |
| 14 | Wczytanie zapisu | `selectedId = null`, zasięg i trasa wyczyszczone (`m:47328-47331`) | `en:playable.rs:2717`; nowa generacja = nowa scena `rt:336` | zgodne |
| 15 | Szturm zakończony wygraną obrońcy | brak wszystkiego (`m:34713`, `m:36905`) | `en:siege_battle_apply.rs:1931-1937` | zgodne |
| 16 | Szturm zakończony zdobyciem miasta albo remisem | po podsumowaniu `clearBattleUiState` odznacza zawsze (`m:36904-36908`, `m:36959`, `m:37029`) | silnik zostawia zaznaczenie (`en:siege_battle_apply.rs:1931` tylko dla wygranej obrońcy) | **różnica poza allowlistą (silnik)**, kandydat 1 |
| 17 | Śmierć zaznaczonej jednostki w szturmie | odznaczenie jak w #16 | brak jednostki o tym id: `selection` zwraca `None`, zasięg pusty (`en:overlays_view.rs` `selection`, `reachable_overlay`) | widok zgodny; samo id w silniku zostaje, kandydat 1 |

## Drobne różnice bez wpływu albo bez źródła

- Ponowny `SelectUnit` tej samej jednostki: web czyści trasę kursora (`m:7247-7248`), stan silnika się nie zmienia, więc okno tego nie widzi. Brak źródła.
- Marsz przerwany przeszkodą lub granicą mgły: web nie rysuje reszty trasy do ruchu myszy (`m:31468-31473`). `PlayerMoveRecord` nie niesie powodu zatrzymania, a silnik nie liczy zatrzymania na mgle (`en:playable_movement.rs:682-693`, `fog = None`). Kandydat 2.

## Sytuacje bez źródła w porcie (bez kodu)

| Sytuacja | Web | Czego brakuje w porcie |
|---|---|---|
| Otwarcie bitwy polowej lub ataku po marszu | zasięg i trasa znikają, pierścień zostaje (`m:33455-33457`); po bitwie odznaczenie (`m:33459-33460`, `m:36532`) | bitwa polowa poza silnikiem (`en:playable_movement.rs:745-758`, `attack_pending`) |
| Widok w trakcie szturmu | scena bitwy zakrywa mapę (`m:36980`) | `battle` klatki zawsze `None` (`en:render_frame.rs:354`, `:1032`) |
| Zajęcie pustego miasta marszem | pierścień na jednostce, zasięg i trasa czyszczone (`m:36270-36279`), potem zasięg wraca, gdy jest ruch (`m:44166-44174`) | silnik odrzuca marsz na obce miasto (`en:playable_movement.rs:852-856`) |
| Kapitulacja miasta | pierścień na heksie miasta (`m:17809-17811`), potem koniec tury i tak odznacza | w oknie nie ma osobnego zdarzenia |
| Oblężenie: panel, OBLEGAJ, Odwrót | zasięg pusty przy panelu (`m:7120-7122`, `m:7253-7255`), po OBLEGAJ odznaczenie (`m:17928-17937`), po Odwrocie zasięg (`m:17954-17963`) | brak panelu i komend OBLEGAJ / Odwrót |
| Pomiń, Ufortyfikuj, rozwiązanie jednostki | zasięg i trasa czyszczone (`m:25947-25951`, `m:26013-26016`), rozwiązanie odznacza (`m:7373`) | brak komend w moście |
| Scalanie i podział armii | pierścień i zasięg stosu (`m:14854-14860`) | brak komend w moście |
| Tryb budowy, panel miasta | czyszczenie zaznaczenia i trasy (`m:7211`, `m:32275`, `m:32291`) | okno nie dostaje stanu tych paneli |
| Klik poza mapą, prawy przycisk | odznaczenie (`m:32353-32356`, `m:32392`) | kliknięć mapy okno nie obsługuje; `WindowInput::MouseUp` nie niesie przycisku ani pozycji |
| Skok do następnej armii po wyczerpaniu ruchu | `m:44200-44203` | osobny temat D2-25 |
| `resetStuckInteractiveState` | `m:9710-9714` | brak odpowiednika |

## Dźwięk marszu

Nie dotyczy. Web: `startMarch` (`m:31422`) i `stopMarch` (`m:44114`). W `src-tauri/frontend-v2/src`, `src-tauri/frontend` i `src-tauri/src`
nie ma `new Audio(`, `AudioContext`, `createOscillator` ani `decodeAudio`; nie ma katalogu `frontend-v2/src/audio` ani bibliotek dźwięku w `Cargo.toml`.
Jest tylko sam przełącznik i suwak głośności w `frontend-v2/src/ui/gamePauseMenu.ts:36-44`. Pliki mp3 w `rust-port/assets/music` nie są odtwarzane.

## Kandydaci poza allowlistą

1. Silnik: `siege_battle_apply::finish` powinien odznaczać po każdym wyniku szturmu (web `clearBattleUiState`), nie tylko po wygranej obrońcy. Okno nie powinno tego robić samo: stan gry zależałby od tego, czy okno 3D jest otwarte.
2. Silnik: powód zatrzymania w `PlayerMoveRecord` i zatrzymanie marszu na granicy mgły.
