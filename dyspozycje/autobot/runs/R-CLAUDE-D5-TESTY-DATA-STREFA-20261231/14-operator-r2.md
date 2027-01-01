# 14-operator-r2 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).

## ZMIANY/COMMIT

- Baza gałęzi: wip `b55d7bb768` (rebase 2027-01-01 04:28, reflog). Poprzednie wskazanie `3406c5b98d` w r1 było błędne; korekta w `10-operator-r1.md`.
- Poprawka perf-report jest w historii gałęzi: `0c0a988037` (hkbm, scalenie `hkb-fc`/`hkbm`), `git merge-base --is-ancestor 0c0a988037 HEAD` = tak. Regex `Data: \d{1,2}\.\d{1,2}\.\d{4}` w `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72`.
- Ten temat NIE wnosi własnej poprawki testu ani zmiany produktu. Poz. 198 zamykana jako POMIAR z odwołaniem do `0c0a988037`.
- Zmieniono pliki (allowlista: katalog runu):
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/10-operator-r1.md` (korekta: inwentarz 133 → 136, nowy opis przebiegu bazowego, sekcja POMIAR PO, kA–kD, 1197 przywrócone jako zmierzone, wskazanie bazy wip);
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/14-operator-r2.md` (ten raport).
- Nie dodano `11-evaluator-r1.md` (nieśledzony plik Evaluatora) ani innych plików. `gra/` nietknięte. Testy i kod bez zmian.
- Commit: `git add` konkretnych dwóch plików, bez `git add -A`.

## ODPOWIEDŹ NA USTALENIA FINAL CONTROL (runda 1)

1. PRZYJĘTE i wykonane. Inwentarz: 136 = 135 `*.test.mjs` + 1 `*.test.sh` (`tools/clean-test-binaries.test.sh`); `find tools src-tauri/frontend-v2/src src-tauri/frontend-v2/tools -name '*.test.mjs' -o -name '*.test.sh'` (bez node_modules). Przebieg bazowy r1 objął 133 pozycje (132 mjs + 1 sh), brakowało 3 mjs. Te 3 uruchomione w rundzie 2 (wszystkie rc 0). Macierz: 136 x 9 = 1224 przebiegów, 0 rc != 0. Wynik `clean-test-binaries.test.sh`: 85 ok, 0 FAIL, 0 SKIP, normalnie i w kA–kD (oraz w 9 kombinacjach macierzy). Tekst r1 potwierdzony i poprawiony (patrz ZMIANY/COMMIT). Uwaga: 1197 z r1 nie było „niezmierzone”, jak twierdziła Obrona r1; to pomiar sprzed tej rundy (04:28–05:09, testy bez zmian od rebase). Obrona r2 nie jest potrzebna do wyjaśnienia tej sprzeczności; podaję ją wprost.
2. PRZYJĘTE. Poz. 198 = POMIAR. Dowód poprawki: `0c0a988037` w historii gałęzi; `perf-report-pl-en.test.mjs:72` zawiera `\d{1,2}`. Mutacja (r1, kopia pliku): z `\d{2}` test czerwony przy 2027-01-01 UTC (`# pass 3 / # fail 1`) i zielony przy 2027-01-28.
3. FLAKE `src-tauri/frontend-v2/src/main.mapState.test.mjs` — ZAPISANY JAKO OSOBNY TEMAT POZA 198 (proponowany ID: `R-CLAUDE-D5-FLAKE-MAPSTATE-20261231`; rejestracja w rejestrze po stronie orkiestratora, bo ten operator nie zmienia rejestru).
   - Dowód z Final Control (1 czerwień pod kD, 3/3 ponowienia zielone) przyjęty jako dane zgłoszenia.
   - Helper `until()`: `src-tauri/frontend-v2/src/main.mapState.test.mjs:194-199` (`for (let i = 0; i < 400; i += 1)`, `await wait(5)`), czyli budżet ok. 2 s. Brak użycia Date/TZ/locale w helperze (odczyt).
   - Reprodukcja w tej rundzie: kD (2027-01-28 23:59Z, UTC, pl_PL) 5 x uruchomienie pojedyncze, bez obciążenia: 5/5 rc 0 (`tdat/flake-kD.tsv`). Czerwień z FC pojawiła się więc prawdopodobnie pod obciążeniem równoległym (4 rdzenie współdzielone z innymi tematami); nie potwierdzono. Hipoteza do weryfikacji w osobnym temacie: zbyt krótki budżet `until()` względem obciążenia.
   - Poza zakresem tego tematu: nie zmieniano tego pliku.
4. DO DECYZJI CZŁOWIEKA (środowisko, nie testy). `locale -a` = C, C.utf8, POSIX. pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane w sandboxie; kA, kB, kD ustawiają LANG/LC_ALL, bash zgłasza `setlocale: cannot change locale` i wykonuje się w locale C. Wymiar locale jest więc pokryty częściowo (ICU zachowuje się jak C). Potrzebna decyzja: czy doinstalować locale na hoście testowym (`locale-gen pl_PL.UTF-8 en_US.UTF-8`) i powtórzyć kA–kD oraz macierz 5 plików. Ta decyzja nie blokuje zamknięcia tematu w zakresie zmierzonym.
5. PRZYJĘTE. K1 jest częściowe: zmierzono macierz data x strefa (LANG=C, 136 x 9), base + kA–kD dla `clean-test-binaries`, oraz 5 plików dat-zależnych x 36 kombinacji z locale. Pełna macierz 136 x 36 (daty x strefy x locale) NIE zmierzona; to osobna decyzja zakresu (koszt ok. 45 min wall na 4 rdzeniach, wspólnych z innymi tematami).

## TESTY

Środowisko: Node v22.24.0. `npm ci --ignore-scripts` w `src-tauri/frontend-v2` (worktree tematu). Cargo nie uruchamiano (brak zmian w Rust, brak `CARGO_TARGET_DIR` do usunięcia). Natywna aplikacja Tauri nie była uruchamiana. Przeglądarka nie była używana.

Wyniki (wszystkie artefakty w `/tmp/claude-0/s/978716030049/scratchpad/tdat/`):

- Normalne warunki: 136/136 rc 0 (`base.tsv` 133 + `missing3-base.tsv` 3). Clean-test-binaries: 85 ok, 0 FAIL, 0 SKIP.
- Data x strefa (LANG=C), 9 kombinacji (daty 2026-12-31 23:59Z, 2027-01-01 00:00Z, 2027-01-28 23:59Z; strefy UTC, Pacific/Kiritimati, America/Adak): 1197 (`full-matrix.tsv`, 133 pozycji) + 27 (`missing3-matrix.tsv`, 3 pozycje) = 1224, 0 rc != 0. `perf-report-pl-en.test.mjs:72` zielony we wszystkich 9.
- kA–kD (`kAkD.tsv`, skrypt `tools/clean-test-binaries.test.sh`): kA = 2027-01-01 00:00Z, Pacific/Kiritimati, etykieta pl_PL.UTF-8; kB = 2026-12-31 23:59Z, America/Adak, etykieta en_US.UTF-8; kC = 2026-12-28 00:00Z, UTC, C; kD = 2027-01-28 23:59Z, UTC, etykieta pl_PL.UTF-8. Wynik: 4 x rc 0, 85 ok, 0 FAIL, 0 SKIP. UWAGA: w kA, kB i kD locale NIE zostało zmierzone. Locale pl_PL.UTF-8 i en_US.UTF-8 nie istnieją na hoście (`locale -a`: C, C.utf8, POSIX), więc każdy z tych przebiegów wykonał się w locale C. Etykiety w kolumnie opisu nie oznaczają pokrycia locale; wymiar locale w kA, kB i kD jest niezmierzony.
- Locale x data x strefa, 5 plików dat-zależnych (`tools/ci-raport`, `src/controller/saveSlots`, `src/i18n/perf-report-pl-en`, `src/ui/formatPlOdmiana`, `tools/i18n/locale-format`): 36 kombinacji x 5 = 180 (`dt-matrix2.tsv`) + 60 (`dt-matrix.tsv`), 0 rc != 0. UWAGA: wymiar locale w tej macierzy NIE został zmierzony. Z powodu braku locale pl_PL/en_US wszystkie 36 kombinacji (etykiety locale) wykonano w locale C; macierz potwierdza brak rc != 0 dla daty i strefy przy LANG=C, nie dla locale.
- Sprawdzenie liczby rc != 0 we wszystkich zbiorach: 0.
- Flake map-state (kD, 5 x pojedynczo): 5/5 rc 0 (`flake-kD.tsv`). Obrona r2 (przebieg pod obciążeniem): 5 równoległych uruchomień `src/main.mapState.test.mjs` w tym samym zegarze kD (`FAKE_NOW_MS` dla 2027-01-28 23:59Z, TZ=UTC, LANG=C), 5/5 rc 0, czasy 24,7–25,8 s wall (`logs/par-kD-1..5`). Czerwień zgłoszona przez Final Control nie została odtworzona ani w izolacji, ani pod 5-krotnym obciążeniem równoległym.

Pomiary czasu: w tej rundzie nie mierzono czasu w warunkach porównywalnych (obciążenie współdzielone), poza czasem pojedynczego `clean-test-binaries` (ok. 12 s wall w kA–kD, 15 s w macierzy).

## LISTA CZERWONYCH / ZGŁOSZEŃ

- `src-tauri/frontend-v2/src/main.mapState.test.mjs:194-199` (helper `until()`, pętla 400 x `wait(5)`, budżet ok. 2 s): zgłoszony, nieodtworzony w izolacji (5/5 rc 0, kD pojedynczo) ani pod obciążeniem równoległym (5/5 rc 0). Nie jest częścią K1 jako czerwień zmierzona; zgłoszenie do osobnego tematu `R-CLAUDE-D5-FLAKE-MAPSTATE-20261231`.
- Czerwone zmierzone w tym temacie: brak. Jedyna czerwień zmierzona w poz. 198 (`perf-report-pl-en.test.mjs:72`, regex `\d{2}`) jest usunięta w `0c0a988037` (odwołanie, bez nowej poprawki).

## BLOKADY

- Locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane w sandboxie: DO DECYZJI CZŁOWIEKA (ustalenie 4). Do tego czasu wymiar locale NIE został zmierzony w żadnym przebiegu tego tematu (kA, kB, kD i macierz 5 plików wykonano w locale C).
- K1 jest CZĘŚCIOWE, nie kompletne: zmierzono 136 x 9 (data x strefa, LANG=C) + kA–kD (`clean-test-binaries`) + 5 plików dat-zależnych x 36 kombinacji (daty, strefy, etykiety locale; wszystkie w locale C). NIE zmierzono 136 x locale, w tym pełnej macierzy 136 x 36. Pełna macierz: DO DECYZJI CZŁOWIEKA (ustalenie 5).
- Flake `main.mapState.test.mjs`: zgłoszony, nieodtworzony; osobny temat (patrz LISTA CZERWONYCH).
- Fałszywa data to preload `Date` (`fakeclock.mjs`, `FAKE_NOW_MS`), nie `faketime`; nie obejmuje `performance.now()` ani `setTimeout`.
- Baza wip: w repo jest nowsze `FETCH_HEAD` (`1c689dba1a`, pobrane dispatchem). Gałąź tematu nie została przerebazowana na nowszy wip: poza zakresem tej rundy (FC nie zlecił).
- Brak push, merge, PR, deployu, zmian w `gra/`, brak wpisu WERSJE.md.

## RUNDY

2/10. Runda 1: PASS-WITH-NOTES, zarzuty 1-3 Evaluatora i zarzut 1 FC wykonane w rundzie 2. Brak FAIL do naprawy w tej rundzie; brak zarzutów nierozstrzygniętych po stronie Operatora.

## NASTĘPNY KROK

Evaluator, potem Final Control: zweryfikować `10-operator-r1.md` (korekta) i `14-operator-r2.md` względem artefaktów w `scratchpad/tdat/`. Decyzje właściciela: (a) locale na hoście testowym (ustalenie 4), (b) zakres pełnej macierzy 136 x 36 (ustalenie 5). Flake `main.mapState.test.mjs` zarejestrować jako osobny temat. Integracja i push tylko po osobnej decyzji po `READY_FOR_DEPLOY`.

DEPLOY/PUSH: NIE WYKONANO
