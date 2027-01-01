# Dźwięk marszu: web (pin 07d2fbd72) a port

Skróty: `main` = `gra/src/main.ts`, `audio` = `gra/src/audio/muzyka-antyczna.ts`.
Przed = baza `88f2424bc3` (w `src-tauri` żadnego wywołania odpowiednika startMarch / stopMarch / playMarchAccent).

## Wywołania

| Web (plik:linia) | Parametr / warunek web | Port przed | Port po | Status |
|---|---|---|---|---|
| `main:931` | import czterech funkcji | brak | `frontend-v2/src/controller/marchSfx.ts` + `marchAudio.ts`, podpięte w `main.ts` | ZROBIONE |
| `main:31422` `startMarch(stack.length)` | własny ruch, na starcie animacji, tylko gdy `sfxUnitsEnabled` | cisza | `runtime.rs` `reload` → `march_sound_of_reload` → `Start{voices}` (jednostki jadące w animacji); `main` gra przy włączonych odgłosach | ZROBIONE |
| `main:44114` `stopMarch()` | koniec animacji | cisza | `tick_frame`: brak animacji → `Stop` | ZROBIONE |
| `main:43665` `stopMarch()` | koniec tury ucina animację | cisza | przeładowanie gubi animację → `Stop` | ZROBIONE |
| `main:9699` `stopMarch()` | wymuszony reset (menu, wczytanie) | cisza | nowa / wczytana gra → `Stop` z okna i `marchAudio.newGame()`; koniec pętli okna → `Stop` (`LastEvents::drop`) | ZROBIONE |
| `main:42545` `playMarchAccent(1)` | ruch AI, tylko gdy cel widoczny (`aiVisNow`, `:42424`) | cisza | różnica pozycji jednostek przed i po turze (`march_audio.rs` `marched_to`) + filtr mgły `hex_visible` → `Accent{1}` | RÓŻNICA (R1, R2, R3) |
| `main:43354` `playMarchAccent(1)` | ruch barbarzyńców, widoczny | cisza | silnik portu nie rusza barbarzyńców osobną fazą; jednostka innego właściciela, która zmieni heks przy końcu tury, dostanie akcent przez tę samą różnicę pozycji | BRAK (silnik) |
| `main:43372` `playMarchAccent(1)` | rajd Ludów Morza, widoczny | cisza | silnik portu nie ma rajdów | BRAK (silnik) |
| `main:43712` `playMarchAccent(n)` | auto-eksploracja zwiadowców gracza | cisza | silnik portu nie uruchamia auto-eksploracji przy końcu tury | BRAK (silnik) |
| `main:14085-14087` | `sfxUnitsEnabled = true`, głośność z `civ-sfx-prefs-v1`, `setMarchVolume` przy starcie | brak | `sfxPrefs.ts` (ten sam klucz i walidacja), ustawiane w `attachMarchAudio` | ZROBIONE |
| `main:14114` | nowa gra włącza odgłosy | brak | `marchAudio.newGame()` przy tworzeniu i wczytaniu gry w `main.ts` | ZROBIONE |
| `main:26346` `stopMarch()` przy wyłączeniu | przełącznik w menu pauzy ucisza natychmiast | brak | `setSfxEnabled(false)` zatrzymuje pętlę | RÓŻNICA (R4) |
| `main:26238`, `:26351` `setMarchVolume` | suwak w menu głównym i pauzy | brak | `setSfxVolume(v)` zapisuje i ustawia | RÓŻNICA (R4) |
| `audio` `setMood` → `sfxApplyBattleMute` (`:2419`) | bitwa wycisza kanał, rampa 0,5 s | brak | zdarzenie `map3d://battle` → `setBattleMute` | ZROBIONE |
| klawisz M (`battleScene.ts:10936`) | tylko dźwięki i muzyka bitwy, nie kanał marszu | bez zmian | bez zmian | ZROBIONE |

## Synteza (porównanie liczbowe: `marchSfx.test.mjs`)

Test czyta kod web z pinu i puszcza go obok `marchSfx.ts` na tym samym atrapowym `AudioContext`, z tym samym
strumieniem losowym i zegarem. Porównywane są wszystkie węzły, połączenia, zdarzenia parametrów, starty źródeł
i próbki buforów. Wynik: identyczne (różnic brak).

| Parametr | Web (`audio`) | Port |
|---|---|---|
| bufory kroku | 6, ziarna 90210 + i·4517, 50-90 ms, dolnoprzepustowy 150-380 Hz ×2, atak 3 ms, zanik 13-20 /s (`:2230`) | te same, próbka po próbce |
| impulsy na wybicie | `round(sqrt(n)·1,6 − 0,6)`, 1..6 (`:2210`) | te same dla n = 1..60 |
| wzmocnienie impulsu | `0,85 / impulsy^0,4` (`:2220`) | to samo |
| rytm | 0,46 s ±18%, wyprzedzenie 0,3 s, tick 90 ms (`:2191-2199`) | to samo |
| fade pętli | wejście 60 ms, wyjście 120 ms (`:2341-2377`) | to samo |
| akcent | odstęp min. 0,22 s, maks. 4 impulsy (`:2397`) | to samo |
| głośność | domyślnie 0,35, krzywa `v^1,6`, `setTargetAtTime` 0,05 (`:1405`, `:2382`) | to samo |

Jedyna różnica budowy (bez wpływu na dźwięk): stan modułu web jest stanem obiektu `MarchSfx`, kontekst
i timery są wstrzykiwane, a błąd przy tworzeniu kontekstu daje ciszę.

## Różnice zachowania

- R1. Silnik portu wykonuje całą turę AI naraz. Wszystkie akcenty przychodzą w jednej iteracji, więc
  throttle 0,22 s (ten z web) przepuszcza jeden akcent na koniec tury. W web ruchy rozłożone w czasie mogą
  dać więcej niż jeden.
- R2. Silnik nie podaje listy ruchów AI (`rust-port/engine/src` poza allowlistą), więc ruch to zmiana heksu
  jednostki innego właściciela między przeładowaniami przy rosnącej turze. Nie dostaje akcentu: jednostka,
  która wróciła na ten sam heks, zginęła po ruchu albo powstała w tej turze. Wejście na heks zajęty
  wcześniej przez inny naród jest traktowane jak wygrany atak (web nie gra marszu przy ataku). Jednostka
  przestawiona przez silnik (np. po zdobyciu miasta) dostanie akcent, jeśli jest widoczna.
- R3. Widoczność celu jest czytana z mgły po turze; web liczy ją tuż przed ruchami AI.
- R4. Port nie montuje menu pauzy ani suwaka w menu głównym, więc przełącznik i suwak mają tylko API
  (`MarchAudioControls`); gracz nie ma jeszcze kontrolki.
- R5. Istniejące zachowanie okna: każde przeładowanie w trakcie animacji (np. zmiana zaznaczenia w `main`)
  ucina animację; marsz milknie razem z nią. Po scaleniu z wip (partia 20) tak samo działa puszczenie
  prawego przycisku w oknie 3D w trakcie marszu: zaznaczenie znika, animacja jest ucinana, `main` dostaje jedno
  `Stop` (zmierzone tymczasowym testem). Web przy prawym kliku tylko czyści zaznaczenie (`main:32354-32356` →
  `:7138` → `:7090`) i nie woła `stopMarch()`.

## NIE_ZMIERZONO

Odsłuch w natywnym oknie, Windows (WebView2), polityka autoodtwarzania `AudioContext` w oknie `main`,
gdy gracz klika tylko w oknie 3D.
