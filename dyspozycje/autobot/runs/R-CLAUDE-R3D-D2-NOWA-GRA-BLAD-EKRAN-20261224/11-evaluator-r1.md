# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224
GOAL: Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.

## ZMIANY/COMMIT
Oceniany commit: 310080a20dd94f42db72fe8e8ac2948a076b01a5, baza 4e64394f6f (jest wspólnym przodkiem). 25 plików, wszystkie w allowliście. Bez zmian w `gra/`, `src-tauri/src/`, `rust-port/`, `.github/`. Evaluator nie zmieniał kodu i nie commitował.

## KRYTERIA (pomiar własny, świeży worktree)
| # | Wynik | Podstawa |
|---|---|---|
| 1 | PRAWDA | 14 wierszy porównane z `onStart`, `sessionEvents.ts` i `bridge.rs` (odmowa zostawia grę i generację bez zmian) |
| 2 | PRAWDA | teksty PL/EN bez zakazanych słów, szczegóły zwinięte, błąd w konsoli raz |
| 3 | PRAWDA | lista pól w teście pochodzi z interfejsu, wartości inne niż domyślne, `localStorage` czyszczony; druga próba z tym samym ziarnem; zmieniona prędkość wychodzi zmieniona; podwójny klik daje jeden rozkaz |
| 4 | PRAWDA | silnik ma jedną grę; spóźniona odpowiedź i spóźniony błąd niczego nie zmieniają |
| 5 | PRAWDA | kreator otwiera tylko ekran startowy; opis w tabeli jest zgodny z kodem |
| 6 | PRAWDA | fokus, Enter, Escape, `role="alert"`, brak `inert`; w Chromium potwierdzone wszystko poza `role` |
| 7 | PRAWDA | zero wystąpień `create-unconfirmed` w plikach ts, ftl, mjs i json; test D5 ma pełne brzmienie pięciu kluczy |
| 8 | PRAWDA | mutacje niżej; zrzuty odtworzone skryptem, z zatwierdzonych obejrzane `blad-en-1280`, `szczegoly-pl-400`, `powrot-pl-400` |

Zmiany w testach wcześniejszych tematów są uzasadnione: nowy selektor ekranu i odwrócona asercja „brak przycisku” (decyzja właściciela).

## TESTY
- `node --test` (src, tools): 674, 673 zielone, 0 czerwonych, 1 pominięty.
- `npx tsc --noEmit`: 0. `npm run check`: 0. `npm run harness:i18n`: PASS. `git diff --check`: czysto.
- `npm run harness:newgame` (Chromium): kod 0; oczekiwane 139, znany błąd Q27: 6, nieoczekiwane 0.
- `zrzut-chromium.mjs`, PL i EN, 1280x800 i 400x700: fokus na przycisku, brak przewijania w poziomie, brak `inert`, te same parametry w drugiej próbie, 0 błędów strony.
- `node tools/bramki-przed-push.mjs --base 4e64394f6f`: kod 0. Nieuruchomione: `bridge-contract-cjs`, `i18n-testy` i części tylko dla CI.
- Bramki Rust: nie uruchamiano (dispatch: niepotrzebne). Aplikacja natywna: NIE_ZMIERZONO.

Mutacje na 60 testach (`main.newgame-error`, `main.newgame-reopen`, `cityPick`); liczby nie są wprost porównywalne z tabelą Operatora, która dotyczy 21 testów:

| Mutacja | Czerwone |
|---|---|
| `main.ts` z bazy | 47 |
| `resume` nieprzekazany | 19 |
| `activeGeneration` bez zerowania | 1 |
| brak kontroli nieaktualnej próby w `catch` | 3 |
| `startLock` bez odblokowania | 9 |
| brak fokusu | 12 |
| brak odświeżenia języka | 2 |
| przełącznik mapy nie wraca | 1 |
| brak ochrony przed trzymanym klawiszem | 2 |
| brak `role="alert"` | 15 |
| brak treści „poprzednia próba trwa” | 1 |
| Escape nie działa | 1 |
| hot-seat nieprzywrócony | 1 |
| rywale nieprzywróceni | 14 |
| opcje zaawansowane nieprzywrócone | 14 |
| krok nieustawiony | 19 |
| ziarno nieprzywrócone | 13 |
| brak `cityPick.close(false)` w `showNewGameError` | 0 |

Próbne scalenia potwierdzone: `claude-wip/d2-lista-dyplomacji` (39a21ace77) ma jeden konflikt w `main.ts`, D2-55 (97f4de1fb) nie ma konfliktów tekstowych.

## UWAGI (nie wymagają Obrony)
- Usunięcie `cityPick.close(false)` z `showNewGameError` nie czerwieni testów. To zabezpieczenie na zapas: do ekranu błędu prowadzi dziś tylko ekran startowy, na którym tego okna nie ma, a kryterium 5 jest spełnione. Mutacji pozostałych zamknięć okien (`cityAttack`, `siegeEnd`, `focusPanels`) nie robiłem.
- Zwinięte szczegóły dla braku id sesji nadal zawierają zdanie „Nie ponawiamy tworzenia gry” (`error-no-session-id`). Dotyczy to tylko treści technicznej.
- Przy integracji trzeba dopisać w `showNewGameError` zamykanie nowych okien: `diploList.drop();` (D2-57) i `cityPanelHost.close(false);` (D2-55). Przy D2-55 git nie zgłosi konfliktu, więc łatwo to pominąć.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
