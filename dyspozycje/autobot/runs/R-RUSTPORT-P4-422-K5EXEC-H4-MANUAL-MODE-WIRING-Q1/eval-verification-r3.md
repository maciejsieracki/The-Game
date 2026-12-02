# #422 r3 — świeże dowody Evaluatora

Zakres wykonania: wyłącznie odczyt repozytorium i uruchomienie gotowej binarki
mostu. Nie uruchamiano Cargo, nie zmieniano kodu kandydata.

## Tożsamość i zakres

- kandydat: `a406f23014f456d182d7791d7ad3a2963f38e006`
- punkt izolacji diffu: `15c0da58114730d7e663f3f8a8548bdace06ce17`
- most: `422-r2/current-bridge`, SHA-256
  `f39710e93e7b5d67495eca5527308bf22de62a5082b798419a483282ac971458`
- izolowany diff kodu od `15c0da581`: wyłącznie
  `src-tauri/frontend/main.js` (3 dodane, 2 usunięte linie; przeniesienie
  wspólnej bramki fortyfikacji przed ścieżkę `oblegane`). Brak zmian silnika,
  zapisu, zależności i pakowania.

## Wyniki świeżych prób

Polecenia używały `CIV_JSDOM_MODULE=422-r2/dom-deps/node_modules/jsdom`,
`422-r2/current-bridge` i frontendu z kandydata.

| Próba | Wynik |
| --- | --- |
| Z7 czerwony: ten sam most + frontend `git show 15c0da581:src-tauri/frontend/main.js` | EXIT 1; `offered=true`, most zwraca `CityWithoutWall("900")`, asercja `offered unwalled active siege` |
| Z7 zielony: frontend `a406f23014` | EXIT 0; `offered=false`, wymuszenie mostu `adapter/CityWithoutWall("900")`, `battleOpened=false` |
| serde save/load + aktywne oblężenie + błędna kotwica | EXIT 0; 7001 odrzucona `not_siege_anchor`, 7002 (ruch 0) przyjęta |
| serde save/load + zwykła adiacencja i zasięg wejścia | EXIT 0; 7001 (ruch 1) przyjęta, marsz 7004 `(14,78) → (15,75)` czterema krokami, `done=1248`, `refreshCount=1` |
| serde save/load + stale war (`oblegane` bez relacji wojny) | EXIT 0; akcja ukryta, wymuszenie `not_at_war`, `battleOpened=false` |
| `node --check src-tauri/frontend/main.js` | EXIT 0 |
| `git diff --check 15c0da581..a406f23014` | EXIT 0 |

Próby aktywne, adiacencyjne i stale-war wykonały rzeczywisty DOM → stdio
bridge, a Z7 dodatkowo sprawdził kliknięcie, brak wysłanej komendy przy ukrytej
akcji oraz wymuszoną komendę przez ten sam bridge.
