# Paski nad jednostkami w bitwie: web a okno 3D

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (dalej `bs`). Port: `src-tauri/src/gpu3d/battle.rs` (`b`), `battle_camera.rs` (`bc`), `runtime.rs` (`rt`), `rust-port/renderer/src/battle/dynamics.rs` (`dyn`).

W porcie przed zmianą nikt nie wywoływał `billboard_all` (dyn:1184) poza testami renderera. Paski stały z obrotem zerowym (pionowo, przodem do +Z) przez całą bitwę, także przed pierwszym ruchem kamery. W web od pierwszej klatki są pochylone do kamery.

Po zmianie: `BattleOverlay::drawn` (b:404) obraca paski jednostek z pola, a `render_texture` (b:438) woła je tuż przed rysowaniem każdej klatki bitwy (rt:496).

## Momenty

| Moment | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Pierwsza klatka bitwy | bs:9288-9291, paski powstają bez obrotu (bs:4515, bs:4683, bs:5423, bs:17202) | obrót zerowy | obrót do kamery, także gdy bitwę otwiera odświeżenie mapy | ZROBIONE |
| Rozstawianie | bs:9250-9263: zoom i klawisze (9254-9255), `lookAt` (9257-9259), rysowanie (9261) | obrót zerowy | jak web | ZROBIONE |
| Walka | bs:9280-9281 kamera, 9282-9283 pociski i zanikanie, 9288-9290 `lookAt`, 9291 rysowanie | obrót zerowy | jak web, kamera najpierw | ZROBIONE |
| Przeciąganie myszą | bs:12278-12290 rusza kamerę w zdarzeniu, `lookAt` w najbliższej klatce | obrót zerowy | jak web | ZROBIONE |
| Kółko, `+` i `-` | bs:10793-10812, ruch w `_tickZoom` bs:10782-10790 | obrót zerowy | jak web, w każdej klatce dojazdu | ZROBIONE |
| Krok jednostki | bs:8753-8772 przesuwa grupę paska po rysowaniu, `lookAt` w następnej klatce | pasek jedzie, obrót zerowy | obrót z pozycji, w której pasek jest rysowany | ZROBIONE |
| Wypad w walce wręcz, wejście na mur, odwrót z wyłomu | bs:9157, bs:8080, bs:7715 i 7731 | jw. | jw. | ZROBIONE |
| Pauza (P) | bs:9267 i 9507: stoi zegar, reszta klatki działa | obrót zerowy | jak web | ZROBIONE |
| Paski ukryte (H) | bs:10888-10898 zmienia tylko `visible`, `lookAt` dalej działa | obrót zerowy | jak web: po ponownym pokazaniu mają obrót bieżącej kamery | ZROBIONE |
| Śmierć i ucieczka z pola | bs:9927-9938 → 9910-9925: `dead = removed = true` i usunięcie paska ze sceny w tej samej chwili; `if (!ru.dead)` bs:9289 | pasek zdjęty ze sceny | jak web: pasek zdjęty, ostatni obrót zostaje | ZROBIONE |
| Zanikanie | bs:9344-9364 (`_tickFades`). Lista `fadingUnits` (bs:2664) nigdzie nie dostaje elementu, więc ta gałąź w pinie się nie wykonuje | brak zanikania | brak zanikania | ZROBIONE (nic do przeniesienia) |
| Przyspieszenie `_runFastForward` | bs:9267-9273: bez kamery i bez `lookAt`; ustawia je tylko `skip()` (bs:3680-3711). Szybkości 1x-512x idą zwykłą gałęzią | `SkipSiegeBattle` daje od razu koniec bitwy | pierwsza klatka po pominięciu ma obrócone paski, tak jak pierwsza zwykła klatka web po FF | RÓŻNICA: okno nie ma klatek pośrednich FF (silnik liczy całość w jednej komendzie), więc nie ma czego rysować ze starym obrotem |
| Koniec bitwy, ekran końca | pętla działa do `dispose()`, bs:9288-9291 bez warunku `finished` | obrót zerowy | jak web, także gdy kamera jeszcze jedzie | ZROBIONE |
| Ruch kamery z minimapy | bs:11845-11878 | okno nie ma minimapy bitwy (D2-41) | obrót liczy się przy rysowaniu, więc nie zależy od źródła ruchu | BRAK ŹRÓDŁA RUCHU w porcie |

## Kiedy klatka jest rysowana

| Sytuacja | Plan pętli | Rysowanie |
|---|---|---|
| Kamera się ruszyła | `tick_battle_camera` → `camera_changed` → `Redraw` | tak |
| Akcja silnika lub animacja w toku | `tick_battle` / `SiegeLead::receive` → `Redraw` | tak |
| H, zmiana rozmiaru okna, odświeżenie mapy | `Redraw` / `Reload` | tak |
| Nic się nie zmieniło, także w pauzie | `Present` | nie: na ekran idzie zapamiętana tekstura, paski nie są liczone |

Web rysuje każdą klatkę. Wynik jest ten sam: bez ruchu kamery i jednostek `lookAt` daje ten sam obrót.

## Liczby

`testdata/battle-bars.json` powstaje z `gen-battle-bars.cjs`. Skrypt wycina z pinu pętlę klatek, kamerę, krok i śmierć jednostki i uruchamia je na prawdziwym three r169. Nie czyta niczego z Rusta. Przykład, jednostka (20, 70):

| Klatka | Kamera x, y, z | Obrót web (x, y, z, w) | Port przed | Port po |
|---|---|---|---|---|
| początek | 33; 71,5592; 148,5592 | -0,354380; 0,076553; 0,029123; 0,931508 | 0; 0; 0; 1 | równy web do 1e-9 |
| po jednej klatce `d` | 35,1252; 71,5592; 148,5592 | -0,352884; 0,088793; 0,033662; 0,930836 | 0; 0; 0; 1 | równy web do 1e-9 |

## Koszt obrotu (CPU, build testowy bez optymalizacji)

| Bitwa z testów | Jednostek | Na narysowaną klatkę |
|---|---|---|
| taran i wieże (największa) | 12 | 7,7 µs |
| taran i katapulty | 8 | 5,2 µs |
| katapulta | 8 | 5,2 µs |

Klatka, która nie jest rysowana: 0.
