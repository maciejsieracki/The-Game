# Raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.

Gałąź stoi na nowej bazie, a ekran błędu nowej gry zamyka listę dyplomacji i panel miasta. Jedyna czerwona bramka to `harness:i18n:mutate`: mutacja M24 nie znajduje swojego miejsca w `main.ts`, wyłącznie z powodu D2-62. Z poprawką z D2-62 r2 wszystkie 32 mutacje dają oczekiwany wynik.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — gałąź przeniesiona poleceniem `git rebase --onto 6c9177cfd9 3e39822e6d`; `git merge-base HEAD 6c9177cfd9` = `6c9177cfd9d76d075bb71654c9c225d2a33910f7`. Według `git range-diff` pięć z sześciu przeniesionych commitów jest identycznych. Zmienił się tylko commit z kodem (`7f0f158d6e` → `64a5e2b0d5`), w którym były konflikty:
   - `main.ts`, błąd startu nowej gry: został ekran błędu z D2-62 (`showNewGameError`). Stary ekran z `create-unconfirmed-title` odpadł, a `diploList.drop()` z tego tematu jest teraz w `showNewGameError`.
   - `main.cameraFocus.test.mjs`: z bazy nazwa `Scout` (angielskie nazwy jednostek), z tego tematu dwa widoczne medaliony zamiast jednego.
2. PRZYJMUJĘ — `showNewGameError` woła `cityPanelHost.close(false)` i `diploList.drop()` (`main.ts:651-652`).
   - Przy pisaniu testu wyszedł drugi błąd: poprzednia gra zostawała aktywna, więc klik miasta w oknie 3D otwierał panel nad ekranem błędu. Teraz po błędzie żadna gra nie jest aktywna (`main.ts:732`, `activeGeneration = 0` bez warunku).
   - Testy na prawdziwym `main.ts`: „a new game that did not start: …” w `main.diploList.test.mjs` i w `main.cityPanel.test.mjs`. Sprawdzają ekran błędu, spóźnioną odpowiedź starej gry, klik w oknie 3D, kreator oraz działającą listę i panel w drugiej próbie.
   - Mutacje: bez `diploList.drop()`, bez `cityPanelHost.close(false)` i z dawnym warunkiem przy `activeGeneration`. Każda z trzech daje czerwony test.

## ZMIANY/COMMIT

Kod: `889c92adb65ffa85c22183533a30661a46485bce`; ten raport jest w następnym commicie. Wszystkie pliki są w allowliście. W tej rundzie, poza rozwiązaniem konfliktów:

- `src-tauri/frontend-v2/src/main.ts`
- `src-tauri/frontend-v2/src/main.diploList.test.mjs`, `src-tauri/frontend-v2/src/main.cityPanel.test.mjs`: po jednym nowym teście, istniejące bez zmian
- `tabela-dyplomacja.md`: wiersz o ekranie błędu

Pliki `tools/dom-harness/` są bez zmian: nowy widok ich nie wymagał.

## Kryteria rundy 2

| Nr | Wynik | Dowód |
|---|---|---|
| 10 | PRAWDA | odpowiedź 1 |
| 11 | PRAWDA | odpowiedź 2 |
| 12 | PRAWDA, z dopuszczonym wyjątkiem M24 | tabela niżej |
| 13 | PRAWDA | pełny `node --test` zielony; testów nie usuwałem |

## TESTY

| Bramka (kroki `frontend-v2.yml` i dispatchu) | Po rebase, przed poprawką testów | Po |
|---|---|---|
| `node --test` (wszystkie) | 718 ok, 0 błędów, 1 pominięty | 720 ok, 0 błędów, 1 pominięty |
| `npm run check` | nie mierzone | ok |
| `npm run harness:i18n` | PASS | PASS |
| `npm run typecheck:harness` | nie mierzone | ok |
| `npm run harness:i18n:mutate` | nie mierzone | kod 2: 31 z 32 oczekiwanych, M24 „podmiana trafia 0 razy” |
| to samo z plikiem mutacji z D2-62 r2 (`7326f5754c`), potem cofnięte | nie mierzone | kod 0, 32 z 32 |
| `harness:newgame-rust-path` | nie mierzone | ok |
| `npx tsc --noEmit`, `npm run typecheck` | nie mierzone | ok |
| `harness:mapa-duza` (Chromium) | nie mierzone | ok |
| `harness:newgame` (Chromium) | nie mierzone | ok, 0 nieoczekiwanych różnic |
| `git diff --check` względem nowej bazy | nie mierzone | ok |
| `tools/bramki-przed-push.mjs --base 6c9177cfd9` | nie mierzone | kod 0; długie i „tylko CI” nie uruchomione |

- **Chromium, web z pinu obok portu:** 139 elementów o tych samych pozycjach i rozmiarach przy 1280 i 1920; różni się tylko podpowiedź o audiencji, jak w rundzie 1. Nowych zrzutów nie zapisywałem ani nie oglądałem.
- **Próbne scalenie** (`git merge-tree`): bez konfliktów z lokalnie znanym `origin/rust-port-wip/civ3-claude-20261220` (`9c04f5d79d`, bez fetch) i z D2-62 r2 (`7326f5754c`).
- **Rust:** kod bez zmian, cargo nie uruchamiane, `.target` nie istnieje.

## Uwagi

- `harness:i18n:mutate` będzie czerwone w CI, dopóki na gałęzi nie będzie D2-62 r2. Ten temat trzeba scalić razem z nim albo po nim.
- Gracz nie ma dziś drogi z trwającej gry do kreatora, więc ekran błędu nad otwartą listą lub panelem to zabezpieczenie; testy wywołują go bezpośrednio przez `onStart`.
- W zwykłej nowej grze lista jest nadal pusta, bo silnik nie zapisuje kontaktów (`GAP_KONTAKTY`, runda 1).
- NIE_ZMIERZONO: natywne okna Tauri.

BLOKADY: brak dla tego tematu. Integracja razem z D2-62 r2 albo po nim (M24).
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
