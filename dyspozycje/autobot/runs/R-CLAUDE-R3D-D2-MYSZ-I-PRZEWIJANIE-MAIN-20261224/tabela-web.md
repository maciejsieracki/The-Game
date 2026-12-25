# Kilka przycisków myszy i klawisze kamery w bitwie: web a port

Web: pin `07d2fbd72`. `cam` = `gra/src/render/camera.ts`, `bs` = `gra/src/battle/battleScene.ts`, `main` = `gra/src/main.ts`.
Port: `js` = `src-tauri/frontend-v2/public/map3d/input.js`, `keys` = `src-tauri/frontend-v2/src/controller/cameraKeys.ts`, reszta w `src-tauri/src/gpu3d/`.

## Co wysyła przeglądarka

Zmierzone w Chromium 159 (`testdata/mouse-buttons.json`, pole `dom`):

| Czynność | Zdarzenia pointer | Zdarzenia mouse |
|---|---|---|
| pierwszy przycisk w dół | `pointerdown` | `mousedown` |
| kolejny w dół | `pointermove` z `button >= 0` | `mousedown` |
| puszczenie, inny nadal trzymany | `pointermove` z `button >= 0` | `mouseup` |
| puszczenie ostatniego | `pointerup` | `mouseup` |

Mapa web słucha zdarzeń mouse (cam:226-228, main:32213, main:32352), bitwa zdarzeń pointer (bs:3527-3529). Stąd dwa różne zachowania.

Port przed zmianą dostawał tylko pierwszy `pointerdown` i ostatni `pointerup`. Teraz `js` wysyła też `buttonDown` i `buttonUp`, z prawdziwych `mousedown` i `mouseup`, gdy trzymany jest jeszcze inny przycisk (pole `buttons`).

## Mapa

L = lewy, S = środkowy, P = prawy; `+` w dół, `-` w górę.

| Sekwencja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| +L, ruch, -L | przesuwa od 6 px, koniec przy -L (cam:163-208) | tak samo | tak samo | ZROBIONE |
| +S albo +P sam | nie przesuwa (cam:164) | tak samo | tak samo | ZROBIONE |
| +L +P (albo +S), ruch | drugi `mousedown` nie zmienia przeciągania (cam:164) | przesuwa | przesuwa | ZROBIONE |
| +L +P -P, ruch | stoi, choć L trzymany (cam:208) | przesuwało | stoi | ZROBIONE |
| +L +P -L, ruch | stoi | przesuwało do -P | stoi | ZROBIONE |
| +P +L, ruch | przesuwa: L ma własny `mousedown` | stało | przesuwa | ZROBIONE |
| +P +L -P, ruch | stoi | stało (nigdy nie zaczęło) | stoi | ZROBIONE |
| +L +P -L +L, ruch | przesuwa od nowa, z progiem 6 px | przesuwało bez przerwy | przesuwa od nowa | ZROBIONE |
| trzy naraz, wszystkie 6 kolejności wciskania × 6 puszczania | pierwsze puszczenie kończy | kończyło ostatnie | pierwsze kończy | ZROBIONE |
| przeciąganie L, otwiera się bitwa, +P -P na bitwie | -P kończy przeciąganie mapy (nasłuch na window) | trwało do -L | kończy | ZROBIONE |
| +L na mapie w trakcie bitwy | canvas mapy zasłonięty, nic | nic | nic | ZROBIONE |
| przycisk boczny (3, „wstecz”) puszczony w trakcie przeciągania | `mouseup` bez sprawdzania przycisku: kończy | trwało | kończy | ZROBIONE |

## Klik heksu

| Sekwencja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| +L -L, ruch < 6 px | klik (main:32352-32366) | klik | klik | ZROBIONE |
| +L -L, ruch >= 6 px | nie klik | nie klik | nie klik | ZROBIONE |
| +L +P -L -P, bez ruchu | klik przy -L, drugi raz nic | brak kliku | jeden klik przy -L | ZROBIONE |
| +L +P -P -L, bez ruchu | klik przy -L | klik | klik | ZROBIONE |
| +P +L -L -P, bez ruchu | klik przy -L | brak kliku | jeden klik przy -L | ZROBIONE |
| +P +L -P -L, bez ruchu | klik przy -L | klik | klik | ZROBIONE |
| +L, przeciągnięcie, +P, -L w miejscu +P | klik: punkt ustawia każdy `mousedown` (main:32213-32216) | brak | klik | ZROBIONE |
| -L nad bitwą | canvas mapy zasłonięty, nic | nic | nic | ZROBIONE |
| `pointercancel` | web nie ma obsługi | kasuje klik i przeciąganie | jak dotąd | RÓŻNICA sprzed tematu (D2-38), zachowana na mocy kryterium 3 |
| puszczenie L bez żadnego wciśnięcia widzianego przez mapę | web liczy od starego punktu | nic | nic | RÓŻNICA sprzed tematu (D2-34), zachowana |
| -P bez przeciągania | odznacza jednostkę (main:32354-32357) | brak | brak | RÓŻNICA sprzed tematu, poza GOAL |
| zamykanie list bocznych | pierwszy `pointerdown` (`ui/hudPanelDismiss.ts:17-31`) | pierwszy | pierwszy, `buttonDown` ich nie zamyka | ZROBIONE |

## Bitwa (walka AUTO)

| Sekwencja | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| L, S albo P sam | przesuwa od pierwszego piksela (bs:12207-12213) | tak samo | tak samo | ZROBIONE |
| +L +P -L, ruch, -P | trwa do ostatniego puszczenia: jedno `pointerup` (bs:12359) | tak samo | tak samo | ZROBIONE |
| dwa i trzy przyciski, każda kolejność | od pierwszego wciśnięcia do ostatniego puszczenia | tak samo | tak samo | ZROBIONE |
| +P na mapie, otwiera się bitwa, +L | brak `pointerdown`: bitwa stoi | stała | stoi | ZROBIONE |
| rozstawianie: +L, +P, ruch | +P nie daje `pointerdown`: kamera stoi | stała | stoi | ZROBIONE, z kodu; okno nie ma rozstawiania |
| zaznaczanie oddziałów | bs:12167-12204 | silnik nie ma trybu ręcznego | bez zmian | BRAK ŹRÓDŁA |

## Klawisze wciśnięte w oknie main: akcja domyślna

„Zablokowana” = `preventDefault`, więc strona i panel z fokusem się nie przewijają.

| Klawisz | Web w bitwie | Port przed | Port po | Wynik |
|---|---|---|---|---|
| strzałki, `KeyW/A/S/D` (po `code`), wciśnięcie i powtórzenia | zablokowana (bs:10814-10829) | przewijały | zablokowana | ZROBIONE |
| te same, puszczenie | zablokowana (bs:10831-10833) | nie | zablokowana | ZROBIONE |
| ten sam znak na innym klawiszu (`w` na `KeyX`), strzałki bloku numerycznego | nie | nie | nie | ZROBIONE |
| `+` `=` `Add` `-` `_` `Subtract` (po `key`), wciśnięcie | zablokowana (bs:10802-10811) | nie | zablokowana | ZROBIONE |
| te same, puszczenie | brak słuchacza | nie | nie | ZROBIONE |
| V, H, P bez Ctrl/Meta/Alt, wciśnięcie | zablokowana (bs:10869-10919) | nie | zablokowana | ZROBIONE |
| I bez Ctrl/Meta/Alt, wciśnięcie | zablokowana (bs:10901-10907) | nie | nie | RÓŻNICA bez skutku: I niczego nie przewija; stanu oddziałów pod I port nie ma |
| M bez Ctrl/Meta/Alt, wciśnięcie | zablokowana (bs:10936-10940) | nie | nie | RÓŻNICA bez skutku: M niczego nie przewija; wyciszania pod M port nie ma |
| Spacja, wciśnięcie, tryb ręczny | zablokowana (bs:17423-17428); w walce AUTO nie (bs:17427) | nie | nie | BRAK ŹRÓDŁA: silnik nie ma trybu ręcznego. W walce AUTO jak web |
| R bez Ctrl/Meta/Alt, wciśnięcie | zablokowana w trakcie walki, przełącza tryb ręczny i AUTO (bs:17415-17419) | nie | nie | BRAK ŹRÓDŁA: jak wyżej |
| Ctrl/Meta+M, wciśnięcie, tryb ręczny | zablokowana (bs:11715-11720) | nie | nie | BRAK ŹRÓDŁA: jak wyżej |
| PageUp/PageDown, Home, End, Tab i pozostałe klawisze | bitwa ich nie blokuje | nie | nie | ZROBIONE |

Tabela obejmuje wszystkich słuchaczy klawiszy bitwy (bs:3502-3518). Skróty całej gry z `main.ts` (np. N, Ctrl+S, F9) nie zależą od bitwy i są poza tematem.

| Stan | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| mapa bez bitwy | nic nie blokuje (cam:222-223) | tak samo | tak samo | ZROBIONE |
| pole tekstowe, bitwa: strzałki, WASD, V, H, P | działają w polu (bs:10815, bs:10872) | tak samo | tak samo | ZROBIONE |
| pole tekstowe, bitwa: `+` i `-` | przybliżają i nie wpisują się: `_onKeyZoom` nie pyta o cel (bs:10802) | wpisywały się | przybliżają i nie wpisują się | ZROBIONE |
| pole tekstowe bez bitwy | wpisują się | tak samo | tak samo | ZROBIONE |
| ekran końca bitwy | nasłuch trwa do `dispose()` (bs:3771-3790) | nie blokował | blokuje do powrotu na mapę | ZROBIONE |
| panel miasta otwarty, strzałki lewo i prawo | panel zatrzymuje zdarzenie (`ui/cityUxFrame.ts:131-146`) | tak samo (D2-40) | bez zmian | ZROBIONE |
| widok 2D w porcie w czasie bitwy | nie ma takiego stanu | przewija | przewija, bo klawisze nie sterują wtedy bitwą | BRAK ŹRÓDŁA |

## Skąd main wie o bitwie

Przed zmianą nie wiedział: `siegeEnd` zna tylko ekran końca, a stan paneli (`battle-panels://state`) idzie do osobnego okna, znika na ekranie końca i nie istnieje bez muru.

Decyzja o `preventDefault` musi zapaść od razu w zdarzeniu, więc odpytanie Rusta jest za późne. Pętla okna 3D wysyła do main zdarzenie `map3d://battle` (`true` / `false`) tylko przy zmianie `BattleOverlay::is_open()`, czyli tej samej wartości, z której korzysta `LoopStats::battle_open`.

| Chwila | Sygnał | Test |
|---|---|---|
| bitwa otwarta | `true` | `the_signal_goes_out_with_the_end_of_the_battle` |
| koniec walki, pole jeszcze widoczne | bez zmian | tamże |
| powrót na mapę | `false` | tamże |
| nowa gra, wczytanie gry w trakcie bitwy | `false` | `a_new_and_a_loaded_game_take_the_signal_away` |
| koniec albo awaria pętli okna | `false` | `the_end_of_the_loop_takes_the_signal_away` |

## Pomiar przewijania w Chromium

`pomiar-przewijanie.mjs`: prawdziwy `main.ts`, panel z fokusem przewinięty na 500, 500.

| Klawisz | Przed: bitwa | Po: bez bitwy | Po: bitwa | Po: po bitwie |
|---|---|---|---|---|
| strzałka w dół / w górę | 40 / -40 px | 40 / -40 px | 0 / 0 | 40 / -40 px |
| strzałka w prawo / w lewo | 40 / -40 px | 40 / -40 px | 0 / 0 | 40 / -40 px |
| PageDown | 175 px | 175 px | 175 px | 175 px |
| pole tekstowe po `wsad+-` | `abcwsad+-` | `abcwsad+-` | `abcwsad` | `abcwsad+-` |

Liczba wiadomości do okna 3D jest przed i po taka sama.
