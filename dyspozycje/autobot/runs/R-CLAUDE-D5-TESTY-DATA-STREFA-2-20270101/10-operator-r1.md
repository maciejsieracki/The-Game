# 10-operator-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101
GOAL: Poz. 204: wykonać pozostałe 31 z 45 kombinacji data/strefa z poz. 198 i naprawić testy/narzędzia zależne od daty lub strefy. Bez zmian w gra/, bez zmiany zegara maszyny, bez osłabiania asercji.
RUNDA: 1/10
BAZA: e699bf931b (gałąź claude-wip/d5-tds2, dispatch 2f7d33471e)

## Definicja 45 kombinacji (wyprowadzona z poz. 198)

Poz. 198 (gałąź `origin/rust-port-wip/claude-d5-tdat-fc`, katalog `R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/`) nie podaje jednej listy 45 pozycji. Siatkę odtworzono z jej skryptu macierzy (`fc-r3-run/matrix.sh` w raporcie FC r3, `21-final-control-r3.md`):

- daty (UTC, przekazywane jako FAKE_NOW): 2027-01-01T00:00Z, 2026-12-31T23:59Z, 2027-01-28T12:00Z, 2026-12-01T00:00Z, 2027-01-01T10:00Z (5)
- strefy TZ: UTC, Pacific/Kiritimati, America/Adak (3)
- LANG/LC_ALL: C, pl_PL.UTF-8, en_US.UTF-8 (3)

5 x 3 x 3 = 45. Zgodne z dispatchem: FC r3 zmierzył 14 kombinacji, 45 - 14 = 31 niewykonanych.

Stan po poz. 198 (z raportu FC r3): 13 kombinacji kompletnych, 1 przerwana (2027-01-01T10:00Z, Pacific/Kiritimati, C: 134/136, przerwana), 31 niewykonanych.

## Pomiar PRZED

- Inwentarz w worktree tematu (baza e699bf931b): 137 plików = 136 `*.test.mjs` + 1 `*.test.sh` (`tools/clean-test-binaries.test.sh`) w zakresie tools/** i src-tauri/frontend-v2/{src,tools}/** bez node_modules. Lista: `/tmp/claude-0/s/978716030049/scratchpad/tds2-run/filelist.txt`.
- Różnica względem poz. 198 (136): nowy plik `src-tauri/frontend-v2/tools/dom-harness-run-helpers.test.mjs`, którego nie było w bazie poz. 198.
- `npm ci --ignore-scripts` w `src-tauri/frontend-v2` własnego worktree: 0 vulnerabilities, 49 pozycji w node_modules.
- Brak zmian w kodzie przed pomiarem (`git status` czysty).
- Weryfikacja shimu daty i strefy (probe): `FAKE_NOW=2027-01-01T00:00:00Z TZ=Pacific/Kiritimati LANG=pl_PL.UTF-8 node --import fakedate.mjs -e ...` zwrócił `2027-01-01T00:00:00.001Z`, `1.01.2027, 14:00:00`, `Pacific/Kiritimati`. Data i strefa działają. Zegar maszyny (`date -u`: 2027-01-01 09:18 UTC) nie był zmieniany.
- Shim: `/tmp/claude-0/s/978716030049/scratchpad/tds2-run/fakedate.mjs` (przesunięcie Date.now i new Date()). Uruchomienie: `env -i PATH HOME FAKE_NOW TZ LANG LC_ALL ... node --import fakedate.mjs <plik>`; pliki `.sh` bez shimu daty (bash nie czyta Date), tylko TZ i LANG.

## Zmiany

Brak zmian w kodzie i testach. Wynik K1 nie wymagał poprawek (0 czerwonych), więc K2 nie uruchomiono. Zmiana w tym commicie: wyłącznie ten raport.

## Pomiar PO

Skrypt: `/tmp/claude-0/s/978716030049/scratchpad/tds2-run/matrix.sh` (31 niewykonanych + 1 przerwana = 32 kombinacje), `one.sh`, wyniki `results.tsv` (4384 wiersze), `progress.log`. Równoległość -P 3 (4 rdzenie współdzielone z innymi tematami).

- 32 kombinacje x 137 plików = 4384 przebiegów, wszystkie rc 0, 0 czerwonych.
- Kombinacja przerwana w poz. 198 (2027-01-01T10:00Z, Pacific/Kiritimati, C): teraz 137/137 rc 0.
- Nowy plik `dom-harness-run-helpers.test.mjs` w 13 kombinacjach z poz. 198: 13 przebiegów, rc 0.
- `main.mapState.test.mjs` (flake z poz. 198, kD): rc 0 we wszystkich 32 kombinacjach nowego przebiegu.
- `tools/clean-test-binaries.test.sh`: rc 0 we wszystkich kombinacjach.

Pokrycie po tym tematach: 45 kombinacji x 137 plików. 13 kombinacji z poz. 198 (136 plików, rc 0 w pomiarze FC r3 w innym worktree; nie powtarzane tutaj poza nowym plikiem) plus 32 kombinacje tutaj (137 plików, rc 0).

Czas: wall 09:18-11:23 UTC (ok. 2 h 05 min). Czas CPU (user) nie był zbierany per przebieg, więc nie podaję go.

## Tabela kryteriów

| Kryterium | Wynik | Werdykt |
|---|---|---|
| K1. 31 niewykonanych kombinacji z 45 uruchomionych, tabela pass/fail; data i strefa faktycznie działają | 31 niewykonanych + 1 przerwana = 32 kombinacje x 137 plików = 4384 przebiegów, 4384 rc 0. Plus nowy plik w 13 starych kombinacjach: 13 rc 0. Data i strefa zweryfikowane probe'em (patrz PRZED). Locale: `locale -a` = C, C.utf8, POSIX; pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane, więc wymiar LANG zmierzono tylko w warstwie ICU przez zmienną LANG (nie jako locale libc). | Spełnione dla daty i strefy; wymiar locale NIEZMIERZONY (decyzja właściciela, patrz BLOKADY) |
| K2. Naprawa testów/narzędzi bez osłabiania asercji; brak różnic = raport z dowodem bez zmian kodu | 0 czerwonych, więc bez zmian kodu. Nie wykonano mutacji kontrolnej w tej rundzie (patrz NOTE 1). | Spełnione (brak różnic, brak zmian kodu) |
| K3. git diff --check czysto, bramka języka 0 trafień | Patrz sekcja BRAMKI poniżej. | Do potwierdzenia po commicie |

## NOTE

1. Dodatnia kontrola czułości harnessu nie była wykonywana w tej rundzie. FC r3 (poz. 198) zaznaczył to samo. Brak czerwieni bez dodatniego dowodu nie dowodzi czułości; zalecane jest pokazanie czerwieni na kontroli (np. wersja bazowa perf-report-pl-en.test.mjs przy 2027-01-05 w locale wymuszającym dzień), jeśli właściciel chce to domknąć.
2. Bramka `npm run build`/`dev` i Cargo: nie uruchamiane (zakres tematu to testy node i narzędzia). Katalog `.target` nie powstał, więc nie było czego usuwać.
3. Nie uruchamiano natywnej aplikacji Tauri. Zegar systemowy nie był zmieniany.

## BLOKADY

1. Locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane na hoście (`locale -a`). Wymiar LANG nie jest zmierzony w sensie libc. To decyzja właściciela (`locale-gen` na hoście testowym jest poza allowlistą tematu).
2. Brak dodatniej kontroli czułości (NOTE 1).
3. Flake `src-tauri/frontend-v2/src/main.mapState.test.mjs` (poz. 198): w tej rundzie nie odtworzony (32/32 rc 0). Rejestracja jako osobny temat po stronie orkiestratora.

## BRAMKI

- Język: `node tools/i18n/check-new-code-en.mjs --base e699bf931b --head HEAD`: 0 trafień, 0 ostrzeżeń, rc 0 (zakres: 2 własne commity, 0 plików kodu).
- `git diff --cached --check` przed commitem: czysto.

## RUNDY

1/10. Brak ustaleń FAIL wymagających poprawki kodu, więc brak rundy 2 dla K2.

## NASTĘPNY KROK

Final Control: zweryfikować wynik K1 (`results.tsv` w scratchpadzie) i ewentualną decyzję właściciela o locale (`locale-gen`) oraz o dodatniej kontroli czułości. Integracja i rejestracja flake'a przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
