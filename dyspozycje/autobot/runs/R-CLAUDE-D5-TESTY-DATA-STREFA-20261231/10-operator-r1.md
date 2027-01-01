# 10-operator-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).

## ZMIANY/COMMIT

- Baza przed pracą: `910c15ff53` (gałąź `claude-wip/d5-tdat`, commit dispatchu `bcd6912821`).
- Gałąź zrebasowana na wip `b55d7bb768` (reflog: rebase 2027-01-01 04:28; poprzednio błędnie podano `3406c5b98d`, korekta w rundzie 2). Powód: poprawka perf-report już tam jest (`0c0a988037`, scalenie `hkb-fc`/`hkbm`: regex `Data: \d{1,2}\.\d{1,2}\.\d{4}`, test `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72`). Zgodnie z dispatchem („nie dubluj”) nie napisano drugiej poprawki. Commit dispatchu po rebase: `4ceb06b6c5` (poprzednio `bcd6912821`).
- Zmiany kodu/testów w tym temacie: BRAK (czerwień z K1 już usunięta przez `0c0a988037`, weryfikacja poniżej).
- Poz. 198 zamykana jako POMIAR i RAPORT z odwołaniem do `0c0a988037` (hkbm). Ten temat nie wnosi własnej naprawy testu; gałąź nie zawiera commita z poprawką testu.
- Jedyny nowy plik: ten raport (`dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/10-operator-r1.md`).
- Poza worktree tematu nic nie zmieniono. `gra/` nietknięte. Brak push, merge, PR, deployu.
- Narzędzia pomocnicze (poza git, w scratchpadzie): `scratchpad/tdat/fakeclock.mjs` (preload Date z ustalonym czasem przez `FAKE_NOW_MS`), `scratchpad/tdat/run-one.sh`, `scratchpad/tdat/matrix.sh`.
- `npm ci --ignore-scripts` w `src-tauri/frontend-v2` worktree tematu (node_modules nie jest w git).

## POMIAR PRZED (baza 910c15ff53, czas rzeczywisty)

- Inwentarz (poprawiony, patrz ustalenie 1 Evaluatora): 136 plików testów = 135 `*.test.mjs` + 1 `*.test.sh` (`tools/clean-test-binaries.test.sh`) w `tools/**` i `src-tauri/frontend-v2/{src,tools}/**`.
- Przebieg przed poprawką objął 133 pozycje = 132 `*.test.mjs` + 1 `*.test.sh` (`tools/clean-test-binaries.test.sh`). Brakowało 3 plików `*.test.mjs`: `src-tauri/frontend-v2/src/controller/gameEnd.test.mjs`, `src-tauri/frontend-v2/src/main.map3dBoard.test.mjs`, `src-tauri/frontend-v2/tools/k-odstepstwa.test.mjs`. Poprawka rundy 2: wszystkie 136 uruchomione (sekcja POMIAR PO). Uwaga: poprzednia wersja tego raportu pisała „133 mjs, brak .sh” — błędnie.
- Wynik: 132 zielone, 1 czerwony: `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72`
  (`Data: \d{2}\.\d{2}\.\d{4}` przy dacie `1.01.2027` — brak zera wiodącego w pl-PL, `perfReport.ts:85` `toLocaleString('pl-PL')`).
- Czas całego zestawu: ~4m46s wall, user 5m44s, sys 57s (4 równoległe procesy, na współdzielonych 4 rdzeniach).
- Pierwsze przebiegi (76 czerwonych) to brak `node_modules`, nie defekt testu; naprawione przez `npm ci`.

## MACIERZ K1 (przed poprawką, baza 910c15ff53)

Testy zależne od daty/locale: grep po `Date`, `toLocale`, `Intl`, `getHours`/`getDate`, `LANG`, `localeCompare` itd. dał 5 plików; ten sam zestaw uruchomiono w macierzy:

- Daty (UTC): 2027-01-01 00:00, 2026-12-31 23:59, 2026-12-28 00:00, 2027-01-28 23:59. Godziny 00:00 i 23:59 są w UTC (wartość przekazana do `FAKE_NOW_MS`); czas lokalny strefy wynika z TZ, np. 2027-01-01 00:00 UTC = 1.01 14:00 w Kiritimati = 31.12 14:00 w Adak.
- Strefy: UTC, Pacific/Kiritimati (UTC+14), America/Adak (UTC-10).
- LANG/LC_ALL: C, pl_PL.UTF-8, en_US.UTF-8. UWAGA: locale pl_PL.UTF-8 i en_US.UTF-8 NIE są zainstalowane na hoście (`locale -a`: C, C.utf8, POSIX); wszystkie przebiegi tej macierzy wykonano w LANG=C, więc wymiar locale NIE zmierzono.
- Razem 36 kombinacji x 5 plików (wymiar locale w tej macierzy NIE zmierzony, patrz wyżej).
- Czerwone (9 przebiegów = 3 kombinacje daty/strefy x 3 etykiety locale, wszystkie w LANG=C; wymiar locale NIE zmierzony): `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72`, gdy lokalny dzień = 1:
  - 2027-01-01 00:00 UTC, strefa UTC (lokalnie 1.01),
  - 2027-01-01 00:00 UTC, Kiritimati (1.01 14:00),
  - 2026-12-31 23:59 UTC, Kiritimati (1.01 13:59).
- Przy Adak (lokalnie 31.12) i dla dni 28 oraz 28.12 test był zielony.
- Pozostałe 4 pliki z grepu zielone we wszystkich kombinacjach.

## POPRAWKA (K2)

- Brak nowej zmiany w tym temacie. Poprawka `\d{1,2}` jest w `0c0a988037` (hkbm, już na wip). Zgodnie z K2 dotyczy testu, nie produktu: `perfReport.ts` nie zmieniono, asercje nie osłabiono poza dopuszczeniem zera wiodącego zgodnie z formatem `toLocaleString('pl-PL')`.
- Mutacja czerwieni (kopia pliku, bez `git checkout`): regex cofnięto do `\d{2}` w kopii roboczej testu na HEAD:
  - 2027-01-01 00:00 UTC: `# pass 3 / # fail 1` (czerwono),
  - 2027-01-28 23:59 UTC: `# pass 4 / # fail 0` (zielono, dzień 28 nie zależy od zera wiodącego).
  - Plik przywrócony z kopii, `git status` czysty, po przywróceniu 4/4 zielone.

## POMIAR PO (stan historyczny: HEAD `4ceb06b6c5`, wip `3406c5b98d`; to błędne wskazanie bazy, patrz ZMIANY; aktualnie HEAD `dcdceaccb0`, baza wip `b55d7bb768`)

- Normalne warunki (zegar, strefa i LANG sandboxa): 136/136 rc 0 (133 z przebiegu bazowego `tdat/base.tsv` + 3 brakujące `tdat/missing3-base.tsv`). Pomiar Evaluatora 136/136 potwierdzony.
- Macierz data x strefa (LANG=C), 9 kombinacji: 133 pozycje x 9 = 1197 przebiegów (`tdat/full-matrix.tsv`, wszystkie rc 0) + 3 brakujące x 9 = 27 przebiegów (`tdat/missing3-matrix.tsv`, rc 0). Razem 136 x 9 = 1224 przebiegów, 0 rc != 0. `perf-report-pl-en.test.mjs:72` zielony we wszystkich 9. Pomiar sprzed tej rundy (1197) dotyczy tej samej treści testów: od rebase (04:28) zmieniały się tylko pliki katalogu runu.
- `tools/clean-test-binaries.test.sh`: `== wynik: 85 ok, 0 FAIL, 0 SKIP` w normalnych warunkach, w 9 kombinacjach macierzy (rc 0, logi `tdat/logs/d=*/tools_clean-test-binaries.test.sh.log`) i w kA–kD (poniżej). Skrypt nie zależy od daty ani locale, więc zielony wynik świadczy o braku wrażliwości, nie o pokryciu locale.
- Kombinacje kA–kD (zdefiniowane w rundzie 2, skrypt `tdat/run-one.sh` z env): kA = 2027-01-01 00:00Z, Pacific/Kiritimati, pl_PL.UTF-8; kB = 2026-12-31 23:59Z, America/Adak, en_US.UTF-8; kC = 2026-12-28 00:00Z, UTC, C; kD = 2027-01-28 23:59Z, UTC, pl_PL.UTF-8. Wyniki: 4 x rc 0, 85 ok, 0 FAIL, 0 SKIP (`tdat/kAkD.tsv`). UWAGA: etykiety pl_PL.UTF-8 i en_US.UTF-8 w kA, kB i kD NIE oznaczają pokrycia locale; każdy z tych przebiegów wykonano w LANG=C (locale niezainstalowane), wymiar locale w kA, kB i kD NIE zmierzono.
- Macierz 5 plików dat-zależnych (etykiety locale; wszystkie przebiegi w LANG=C, wymiar locale NIE zmierzono): 36 kombinacji x 5 = 180 przebiegów (`tdat/dt-matrix2.tsv`), 0 rc != 0; dodatkowo 60 przebiegów (`tdat/dt-matrix.tsv`), 0 rc != 0.
- Pełna macierz 136 x 36 (daty x strefy x locale) NIE zmierzona: osobna decyzja zakresu (FC ustalenie 5).

## TESTY

- Node v22.24.0. Cargo nie uruchamiano: zakres tematu to testy node, a gałąź nie zmienia kodu Rust. Nie utworzono `CARGO_TARGET_DIR`, nic do usuwania.
- Natywna aplikacja Tauri nie była uruchamiana. Przeglądarka nie była używana.
- Pozostałe wyniki: patrz sekcje wyżej.

## BLOKADY

- Locale pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane w sandboxie (`locale -a`: C, C.utf8, POSIX). Zmienne LANG/LC_ALL są ustawiane, ale wymuszanie prawdziwego locale nie działa. Wymiar locale jest więc NIE zmierzony (ICU zachowuje się jak C). Wykrycie defektów zależnych od prawdziwego pl-PL wymagałoby `locale-gen` na hoście CI, czego nie robiono.
- Fałszywa data to preload `Date` (`FAKE_NOW_MS`), a nie `faketime` (niedostępne). Obejmuje `new Date()` i `Date.now()`, nie `performance.now()` ani `setTimeout`.
- Brak CI i push (zgodnie z granicami). Brak wpisu WERSJE.md.

## RUNDY

1/10 (runda 1 zamknięta STATUS: PASS-WITH-NOTES; brak FAIL do naprawy, więc brak rundy 2).

## NASTĘPNY KROK

Final Control: zweryfikować gałąź `claude-wip/d5-tdat` (stan historyczny: rebase na `3406c5b98d`; poprawna baza to wip `b55d7bb768`, commit raportu), że `0c0a988037` jest w historii, oraz że macierz z sekcji POMIAR PO jest odtwarzalna. Integracja i push tylko po osobnej decyzji. Opcjonalnie: zainstalować locale pl_PL/en_US na hoście CI, żeby domknąć wymiar locale.

DEPLOY/PUSH: NIE WYKONANO
