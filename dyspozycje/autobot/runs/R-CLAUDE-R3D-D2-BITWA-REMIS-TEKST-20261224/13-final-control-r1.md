# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-REMIS-TEKST-20261224
GOAL: Przy remisie „Szczegóły bitwy” w porcie są takie same jak w web z pinu 07d2fbd72.
ZMIANY/COMMIT: oceniany stan 3bd284a166c9a7f8ee17ce4cd25ef3ebc9028c73 (gałąź claude-wip/d2-remis). FC nie zmienia kodu i nie commituje.

## Zakres
- `git merge-base HEAD 4b47c471d` = 4b47c471dbec5309db7a3d27bc613a7bb36d5dd3, zgodnie z dispatchem.
- `git diff --name-only 4b47c471d HEAD`: 9 plików, wszystkie z allowlisty. Brak zmian w gra/, rust-port/, src-tauri/src i testdata.

## Zarzuty
Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca (K1)
Dispatch ma jedną rundę i żadnych dopisków. Pomiar w świeżym worktree na 3bd284a166.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. DOM szczegółów przy remisie równy web, bez wyjątku w teście | `node --test src/controller/siegeEnd.test.mjs`: 13/13. Test 12 uruchamia niezmienione metody `_showEndDetails`, `_buildEndDetailsSide` i pomocnicze `BattleScene` oraz `endDetails1E.ts`, pobrane z pinu przez `git show`, na danych fixture. Porównuje pełne `outerHTML` przez `assert.equal`, dla remisu z graczem atakującym i broniącym się. Gałąź `if (name === 'draw')` z podmianą tekstu i koloru usunięta. Fixture bez zmian względem bazy (`git diff --quiet`, kod 0) | spełnione |
| 2. Ekran główny bez zmian, wygrana i przegrana bez zmian | Diff: ekran główny nietknięty. Test 12 porównuje tło i panel główny z web dla wygranej, przegranej i remisu (znane wcześniejsze różnice: łupy i powtórka). Testy 2 i 3 zielone | spełnione |
| 3. PL i EN przez Fluent, nieużywane klucze usunięte, bramki i18n zielone | `grep -rn bend-result-draw locales src-tauri/frontend-v2/src src-tauri/src tools`: 0 trafień. Test 13 (te same klucze w obu językach, wszystkie używane) zielony. `cargo test` w rust-port/i18n: 6/6. Bramka i18n-kod-en zielona | spełnione |
| 4. tabela-panele.md: wiersz o remisie i K6 zgodne z web, z odnośnikiem | `git diff 4b47c471d HEAD -- '*tabela-panele.md'`: oba miejsca (linie 27 i 54) mówią o zgodności z web i odsyłają do dispatchu z decyzją właściciela z 2026-12-24 | spełnione |
| 5a. Test czerwienieje po cofnięciu poprawki | Cofnięcie siegeEnd.ts, endDetails1E.ts i obu FTL do bazy: czerwone testy 3 i 12. Druga mutacja (przy remisie zwycięzcą zawsze obrońca): czerwony test 12. Po przywróceniu 13/13 | spełnione |
| 5b. Zrzut Chromium remisu obok web, obejrzany | `draw-obok-web.png` obejrzany: po obu stronach „zwycięstwo Grecy” na czerwono, wynik Rzymian czerwony, Greków zielony. Różnica pikseli (PIL) między połówkami ze szczegółami: brak. Zrzutu nie robiono ponownie, oceniono plik z commita | spełnione |
| 5c. Bramki zielone | Niżej, TESTY | spełnione |

Porównanie z kodem web: `battleScene.ts` `_showEndDetails` przy remisie daje `playerWon = false` i nazwę cywilizacji strony przeciwnej do gracza. `siegeEnd.ts` robi teraz to samo.

Niezmierzone: natywne okno Tauri (NIE_ZMIERZONO, zakaz w dispatchu). Nie jest to kryterium końca.

TESTY:
- `node --test $(find src tools -name '*.test.mjs')`: 653 testy, 652 zielone, 0 czerwonych, 1 pominięty (pomiar na żądanie, niezwiązany z tematem).
- `npx tsc --noEmit`: 0. `npm run check`: 0. `git diff --check 4b47c471d HEAD`: 0.
- `node tools/bramki-przed-push.mjs --base 4b47c471d`: kod 0, trzy szybkie bramki zielone.
- `cargo test` w rust-port/i18n: 6/6.
- Nie uruchomiono: `tests/bridge_contract.cjs` (długa bramka, ok. 20 min, zrobi ją CI) i bramek tylko-CI. Cargo dla src-tauri nie jest wymagane, bo src-tauri/src bez zmian.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-remis-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
