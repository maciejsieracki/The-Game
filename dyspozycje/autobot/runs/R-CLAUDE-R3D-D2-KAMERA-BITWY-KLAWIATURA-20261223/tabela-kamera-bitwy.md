# Kamera bitwy, klawiatura: web → port (R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223)

Web: `gra/src/battle/battleScene.ts` @07d2fbd72 (skrót `bS`). `gra-robocza/srcKopiaMaster` to stara kopia z innymi
liczbami (np. start 1,08 zamiast 0,92) i nie jest źródłem.
Port: `bc` = `src-tauri/src/gpu3d/battle_camera.rs` (nowy), `rt` = `gpu3d/runtime.rs`, `b` = `gpu3d/battle.rs`,
`view` = `rust-port/renderer/src/battle/view.rs`, `field` = `rust-port/renderer/src/battle/field.rs` (oba bez zmian).

Droga klawisza: `input.js:35, 40` → `mod.rs:426` `parse_input` → `rt:845` `handle_cmd` (`rt:708` `route_cmd`, potem
`rt:632` `map_input`) → `b:224` `camera_input` → `bc:51`.
Droga klatki: `rt:866` `tick_frame` → `bc:109` `tick_battle_camera` → `b:231` → `bc:73` → `view:295` → `camera_changed`.

## Klawisze kamery

| Klawisz | Web | Port | Wynik |
|---|---|---|---|
| `A`, `←`: cel −X | bS:10818, 10859 | bc:85, view:235, 265 | zgodne (test) |
| `D`, `→`: cel +X | bS:10819, 10859 | bc:85, view:235, 265 | zgodne (test) |
| `W`, `↑`: cel −Z | bS:10820, 10860 | bc:85, view:235, 265 | zgodne (test) |
| `S`, `↓`: cel +Z | bS:10821, 10860 | bc:85, view:235, 265 | zgodne (test) |
| `+` `=` `Add`: cel zoomu × 0,88 | bS:10804-10806 | bc:51, view:218 | zgodne (test) |
| `-` `_` `Subtract`: cel zoomu ÷ 0,88 | bS:10807-10809 | bc:51, view:218 | zgodne (test) |

## Zachowanie

| Warunek | Web | Port | Wynik |
|---|---|---|---|
| Stan początkowy: cel (33, 77), odległość 110 · 0,92 = 101,2 | bS:3438-3441 | field:2034 | zgodne (test) |
| Limity zoomu: min `max(2, 110 · 0,07)` = 7,7; max 156 · 1,65 = 257,4 | bS:3442-3443, 10778 | field:2036-2037, view:189 | zgodne (test) |
| Krok przesuwu: `dist · 1,2 / clientHeight · 14` na klatkę (2,1252 przy starcie i 800 px) | bS:10856-10860 | view:265 | zgodne (test) |
| Skos bez normalizacji, przeciwne się znoszą, `W`+`↑` to jedna flaga | bS:10848-10855 | view:235, 265 | zgodne (test) |
| Granice: margines `max(2, dist · 0,28)`, pole 67 × 155 | bS:10836-10844 | view:252 | zgodne (test) |
| Przy dużym oddaleniu margines przekracza pół pola i cel skacze na margines (72,072) | bS:10837-10843 | view:252 | zgodne z web, razem z tym skokiem (test) |
| Wygładzanie zoomu 0,18 na klatkę, dociągnięcie poniżej 0,01 | bS:10782-10790 | view:196 | zgodne (test, 5 klatek i dociągnięcie) |
| Prędkość na klatkę, nie na sekundę | bS:9279-9281 | bc:109, rt:866 | zgodne (test 144 i 30 Hz); opis niżej |
| Okno zasłonięte lub zminimalizowane | przeglądarka nie woła klatek | bc:109, rt:1035 | zgodne; warunek testowany, odczyt wyniku `present` w wątku GPU bez testu |
| Zmiana rozmiaru: nowy `clientHeight` i proporcje, odległość i cel bez zmian | bS:9296-9306, 12386 | view:172, bc:102 | zgodne (test, także DPI 150%) |
| Wysokość płótna | płótno w `overlay` (flex), bS:2860-2870 | całe okno 3D | zgodne, gdy napisy nad płótnem są ukryte (tak startują, bS:2843, 2857) |
| Faza rozstawienia: kamera działa tak samo | bS:9253-9255 | bc:109 | zgodne (test) |
| Pauza `P`: kamera działa | bS:10909-10912, 9279-9281 | pauzy w porcie jeszcze nie ma; kamera nie zależy od zegara bitwy | zgodne |
| Przewijanie do końca („Pomiń”): kamera stoi | bS:9267-9273 | przewijania w porcie nie ma | brak źródła w porcie → D2-8 |
| Pole tekstowe: blokuje przesuw, nie blokuje zoomu | bS:10815, 10802 | okno 3D nie ma pól tekstowych | nie dotyczy okna 3D |
| Ctrl / Alt / Shift nie blokują | bS:10802-10825 (brak warunku) | bc:51 (brak warunku) | zgodne |
| Powtórzenia `keydown`: każde to kolejny krok zoomu | bS:10802 (brak `repeat`) | bc:51 | zgodne (test) |
| Wielkość liter, Caps Lock | bS:10828 (`e.code`) | bc:85 | zgodne (test) |
| Inny układ klawiatury; AltGr+litera; strzałki z klawiatury numerycznej bez NumLock | bS:10828: `code` = położenie klawisza | input.js:39, 41 wysyła `key` = znak | **różnica** → kandydat 1 |
| Utrata fokusu: klawisz zostaje wciśnięty | brak nasłuchu `blur` | bc:51 | zgodne (test) |
| Fokus przejęty przez okno `main` | jedna strona, `keyup` dociera | bc:85 (`release_pan_keys`) | dostosowane jak w D2-10 (test) |
| Panel miasta otwarty pod bitwą zabiera `←` `→` | cityUxFrame.ts:130-146 | brak; stan zna tylko `camera.rs:322` | **różnica** → kandydat 2 |
| Otwarcie bitwy: żaden klawisz nie jest wciśnięty; trzymany działa od następnego powtórzenia | bS:2153, 3503 | b:105, bc:39 | zgodne (test) |
| Zamknięcie bitwy: klawisze i kamera znikają ze sceną | bS:3771-3773 | b (`close`) | zgodne (test) |
| Mapa świata stoi w bitwie i po niej | main.ts:44285 | rt:838, 866; b:281 | zgodne (test) |
| Nowa klatka tylko przy ruchu kamery | web rysuje zawsze | bc:73, 109 | zgodne dla oka (test: `Redraw` przy ruchu, `Present` bez ruchu; obraz GPU się zmienia) |

## Pozostałe klawisze bitwy (tylko spis, poza tematem)

| Klawisz | Web | Działanie |
|---|---|---|
| `V` | bS:10869 | prędkość 1→2→4→8→16→1; nie w rozstawieniu |
| `H` | bS:10887 | paski nad jednostkami |
| `I` | bS:10901 | stan oddziałów |
| `P` | bS:10914 | pauza |
| `M` | bS:10936 | dźwięk bitwy |
| `Ctrl`/`Cmd`+`M` | bS:11715 | scalenie dwóch rannych jednostek |
| `R` | bS:17406 | ręczne / AUTO |
| `Esc` | bS:17408 | anulowanie ataku-marszu; poza tym obsługa `main.ts:43910` i stos okien |
| Spacja | bS:17423 | start tury / wykonanie rozkazów |
| dowolny | bS:10991 | uruchomienie dźwięku po pierwszym geście |

`main.ts:32130` i `:43908` nie sprawdzają bitwy, więc `F9`, `F10`, `N`, `B`, `Ctrl+S`, `Ctrl+L` dochodzą w web także w jej trakcie.

## Prędkość a częstotliwość klatek

Web przesuwa o stały krok w każdym `requestAnimationFrame`, więc na monitorze 144 Hz kamera bitwy jedzie 2,4 raza szybciej
niż na 60 Hz. Port robi jeden krok na klatkę okna, a okno czeka na odświeżenie monitora (Fifo, `present.rs:320`), więc na tym
samym monitorze prędkość jest ta sama. Różnice:

- gdy rysowanie bitwy nie nadąża za monitorem, port zwalnia razem z klatkami; web tak samo, ale przy własnym czasie rysowania;
- sterownik bez Fifo dałby szybszą kamerę; nie zmierzono na prawdziwej karcie;
- kamera mapy świata w porcie jest przeliczana na 60 klatek/s (decyzja P4-11 Q2), kamera bitwy nie, bo dispatch chce „na klatkę”.
