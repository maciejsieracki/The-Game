# Raport Obrony, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224
GOAL: Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.

## ZMIANY/COMMIT
Commit z poprawką: 1711254ad8d070a339cc23f5768b3106ed29c734 na gałęzi claude-wip/d2-nowa-gra-blad (baza rundy: b996955167). Ten raport jest w następnym commicie.

Zmieniony jest jeden plik, `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`, i tylko pola `from` i `to` mutacji M24. Kod gry, testy, teksty i pozostałe mutacje bez zmian.

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ — zarzut trafny. Przed poprawką `node tools/dom-harness/mutate-i18n-panels.mjs M24` dawał „podmiana trafia 0 razy w src/main.ts”, kod 2. Poprawka: `mutate-i18n-panels.mjs:211-212`. Podmiana trafia teraz w `closeWizard();` w `onCancel` (`main.ts:631`) i zastępuje je samym zamknięciem kreatora, bez `startLock.unlock()`. Po poprawce `npm run harness:i18n:mutate` ma kod 0.

Podmiana jest w `onCancel`, a nie w `closeWizard`. Usunięcie `startLock.unlock()` z `closeWizard` zepsułoby też start gry i ekran błędu, a celem M24 jest samo anulowanie (tytuł: „onCancel bez startLock.unlock()”).

## Kryterium 9
Te same trzy pliki testów, które uruchamia M24, na kopii wip 35f34c28a (stara podmiana) i na kopii tej gałęzi (nowa podmiana):

| Drzewo | Bez mutacji | Z mutacją M24 | Czerwony test |
|---|---|---|---|
| wip 35f34c28a | 14 zielonych | 13 zielonych, 1 czerwony | „the start screen is inert while the wizard is open; cancelling releases it” |
| ta gałąź | 14 zielonych | 13 zielonych, 1 czerwony | ten sam |

Liczba mutacji: 29 na wip i 29 na tej gałęzi. Wszystkie 29 wykryte.

## Kryterium 10: kroki frontend-v2.yml
| Krok | Wynik |
|---|---|
| Instalacja zależności (`npm ci`) | nieuruchomiony: `node_modules` to wspólny symlink wymagany przez zadanie; `package-lock.json` jest identyczny |
| Fetch web pin objects | nieuruchomiony, bo wszystkie 5 pinów jest już w lokalnym repo (`git cat-file -e`) |
| Testy (`node --test`, wszystkie `*.test.mjs`) | kod 0: 686 testów, 685 zielonych, 0 czerwonych, 1 pominięty (pomiar na żądanie) |
| `npm run check` | kod 0 |
| `npm run harness:i18n` | kod 0, PASS |
| `npm run typecheck:harness` | kod 0 |
| `npm run harness:i18n:mutate` | kod 0, 29 z 29 czerwonych |
| `npm run harness:newgame-rust-path` z eksportem pinu edb8fb56 | kod 0: 24 przypadki, 0 niespełnionych |
| Instalacja Playwright | nieuruchomiona: użyte Playwright i Chromium z kontenera (`/opt/node-tools`, `/opt/pw-browsers`) |
| `npm run typecheck` | kod 0 |
| `npm run harness:mapa-duza` (Chromium) | kod 0, 0 niezgodnych kliknięć z 1062 |
| `npm run harness:newgame` (Chromium) | kod 0, nieoczekiwane 0, nieaktualne 0 |
| Dowód rozbieżności zrzutu | nie dotyczy: działa tylko po porażce |

## TESTY
- Kroki CI: tabela wyżej.
- `node tools/bramki-przed-push.mjs --base 35f34c28a7`: kod 0, trzy szybkie bramki zielone (`git-diff-check`, `i18n-kod-en`, `frontend-v2-typecheck`). Bramek długich i tylko-CI skrypt nie uruchamia.
- `cargo test` w `rust-port/i18n`: 6 zielonych, 0 czerwonych.
- Bramka `bridge-contract-cjs` (długa): nieuruchomiona; sprawdzi ją CI.
- `git diff --check`: 0.

Natywne okno Tauri: NIE_ZMIERZONO (zakaz uruchamiania).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control. Przy integracji z D2-57 nadal obowiązuje uwaga 2 z `13-final-control-r1.md` (`diploList.drop()` w `showNewGameError`).
DEPLOY/PUSH: NIE WYKONANO
