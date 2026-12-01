# Test #241 — zapis i wczytanie z menu po założeniu stolicy

**Wynik: PASS** na przypiętym bundle FALA947. SHA-256: `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e`.

- Wystartowałem małą mapę pod `?civTest=1`; po wygenerowaniu mapy użyłem hooka testowego `foundFirstCity()` do założenia miasta. UI potwierdziło stan po pierwszym mieście (`awaitingFirstCity=false`).
- Następnie użyłem rzeczywistej ścieżki UI: `MENU` → `Zapisz grę`, wpisałem `Q241 po stolicy` i kliknąłem `Zapisz`.
- Toast potwierdził `Gra zapisana: «Q241 po stolicy» (tura 1)`.
- Otworzyłem `Wczytaj grę` przez menu, lista zawierała slot z etykietą, turą, mapą i parametrami. Zaznaczyłem go, kliknąłem `Wczytaj`; toast potwierdził `Wczytano: «Q241 po stolicy» (tura 1)`.
- Po wczytaniu gra nadal miała miasto (`awaitingFirstCity=false`), a IndexedDB wykazywało bazy `thegame-saves` i `thegame-fsa`. Brak błędów `pageerror`.
- Trzy opcjonalne pliki audio (`audio-pack-1.js` do `audio-pack-3.js`) zwróciły HTTP 404; nie przeszkodziło to w grze ani w zapisie/wczytaniu. To ograniczenie/uwaga testu, nie błąd save/load.
- Testowe przygotowanie gry korzystało z hooka `civTest`; sam zapis, wybór slotu i wczytanie wykonano przez produkcyjne menu.

Dowody obok: `result.json`, `01-capital-popup.png`, `02-saved-menu.png`, `03-loaded.png`. Bez zmian kodu.
