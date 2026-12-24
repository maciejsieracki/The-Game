# Raport Operatora, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224
GOAL: Przy remisie „Szczegóły bitwy” w porcie są takie same jak w web z pinu.

## Co pokazuje web przy remisie (pin 07d2fbd72)

„Szczegóły bitwy” (`battleScene.ts:10425-10453`, `endDetails1E.ts`):

- Tekst: „Tura N · MM:SS · zwycięstwo <wróg>”. Przy remisie `playerWon` jest fałszem, więc nazwa to zawsze strona przeciwna do gracza (`:10437-10443`).
- Kolor wyniku: `BATTLE_ENEMY_TEXT`, jak przy przegranej.
- Oznaczenie zwycięzcy: suma ludzi po bitwie u wroga jest zielona (`#7ad0a0`), u gracza czerwona (`#ff7b7b`).
- Kolejność stron: zawsze atakujący po lewej, obrońca po prawej.

Ekran główny (`_showEndScreen`, `:10666`): nagłówek „Remis”, bez wskazania zwycięzcy. Port był tu już zgodny.

Port przed zmianą pisał w szczegółach „remis” w kolorze `#c8b898`, a obie sumy były czerwone.

## ZMIANY/COMMIT

Commit zmian: `0e1b92d841f0515c767aa17e5a556ec57a833a81`. Raport jest w następnym commicie.

- `controller/siegeEnd.ts`: wynik w szczegółach to zawsze „zwycięstwo <gracz albo wróg>”, liczone jak w web. Działa też, gdy gracz się broni.
- `ui/endDetails1E.ts`: usunięte pole `draw` i jego trzy użycia. Od web różnią go już tylko teksty z Fluent i komentarze.
- `locales/{pl,en}/battle-end.ftl`: usunięty nieużywany klucz `bend-result-draw`.
- `controller/siegeEnd.test.mjs`: usunięty wyjątek dla remisu. Stronę web tworzą teraz metody `BattleScene` wycięte z pinu bez zmian (`_showEndDetails`, `_buildEndDetailsSide` i pięć pomocniczych), a nie parametry przepisane ręcznie. Doszedł remis z graczem jako obrońcą.
- `tabela-panele.md` (PANELE-20261224): wiersz o remisie i K6 opisane jako zgodne z web, z odnośnikiem do dispatchu z decyzją właściciela.
- `draw-obok-web.png`: zrzut remisu.

`siege_end.rs` bez zmian: wysyłane pola wystarczyły.

## Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | Test „the same elements, styles and texts as the panels of the web”: `outerHTML` szczegółów równy webowi dla wygranej, przegranej i remisu, bez wyjątku. W Chromium DOM też równy, a zrzuty szczegółów portu i web są identyczne co do bajtu |
| 2 | PRAWDA | `endScreen1E.ts` bez zmian; ten sam test porównuje ekran główny (zostają znane różnice: łup i powtórka) |
| 3 | PRAWDA | Klucz usunięty w obu językach; test kluczy, `check` i `rust-port/i18n` zielone. Zrzut EN obejrzany: „victory: Grecy” |
| 4 | PRAWDA | `tabela-panele.md`, wiersz „wynik przy remisie” i K6 |
| 5 | PRAWDA | Mutacje i zrzut niżej; bramki zielone |

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `node --test` (src, tools) | 653: 652 ok, 0 błędów, 1 pominięty | 653: 652 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit` | 0 | 0 |
| `npm run check` | 0 | 0 |
| `git diff --check` względem bazy | – | czysto |
| `bramki-przed-push.mjs --base 4b47c471db --pelne` | – | kod 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-typecheck, bridge-contract-cjs, i18n-testy |

Cargo test, clippy i fmt dla `src-tauri` nie były uruchamiane, bo żaden plik Rust się nie zmienił. Bramki „tylko CI” (frontend-v2, tauri-gpu3d, tauri-windows, msrv) nie były uruchomione.

Mutacje na `siegeEnd.test.mjs`, wszystkie czerwone:

- cofnięcie całej poprawki (kod i ftl z bazy): 2 testy;
- nazwa zwycięzcy zawsze według `winner`, bez strony gracza: 1 (łapie ją tylko remis w obronie);
- nazwa gracza zamiast wroga: 2;
- tekst „Remis” zamiast zwycięstwa wroga: 2;
- dawny kolor wyniku: 1;
- brak oznaczenia zwycięzcy w lewej kolumnie: 1, w prawej: 1.

Zrzut `draw-obok-web.png` (lewa port, prawa web; góra ekran główny, dół szczegóły) obejrzany. Szczegóły są takie same: „zwycięstwo Grecy”, 44 na czerwono, 22 na zielono.

## Uwagi

- Remis w obronie używa fixture `draw` z podmienionym `playerSide`; silnik nie ma dziś takiej sceny w `siege-end.json`.
- W teście danymi dla metod web są wartości z fixture; nazwę oddziału i ikonę klasy podstawia test, bo zależą od całej sceny bitwy. Cała scena bitwy web nie była uruchamiana.
- Stary zrzut `draw-obok-web.png` w runie PANELE-20261224 pokazuje jeszcze „remis”. Jest poza allowlistą, zostaje jako dowód tamtej rundy.
- Okno natywne: NIE_ZMIERZONO (zgodnie z dispatchem).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
