# 11-evaluator-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).
OCENIANY COMMIT: 796f584535 (gałąź claude-wip/d5-tdat), baza dispatchu 910c15ff53, wip 3406c5b98d.

## ZMIANY/COMMIT

- Zakres commita 796f584535 (diff względem 4ceb06b6c5): jeden plik, `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/10-operator-r1.md` (+75). Mieści się w allowliście (katalog runu). Brak zmian w testach, kodzie i `gra/`.
- Commit dispatchu 4ceb06b6c5: jeden plik, `00-dispatch.md` (+27).
- Ancestry sprawdzona: 0c0a988037 (poprawka perf-report, hkbm), 3406c5b98d (wip) i 910c15ff53 są przodkami 796f584535.
- `git diff --check` i `git show --check` dla zakresu: czysto.
- Brak zmian w worktree tematu po ocenie (`git status` puste). Worktree ewaluatora i tymczasowy base usunięte. Cargo nie uruchamiano (brak CARGO_TARGET_DIR do usunięcia). Brak push, merge, PR, deployu. Nie uruchomiono natywnej aplikacji Tauri.

## TESTY (własny pomiar, świeży worktree na 796f584535, `npm ci --ignore-scripts` w src-tauri/frontend-v2)

1. Inwentarz: 135 plików `*.test.mjs` i 1 plik `*.test.sh` (`tools/clean-test-binaries.test.sh`), razem 136 w zakresie tools/** i src-tauri/frontend-v2/{src,tools}/**. Raport operatora podaje „133 pliki” i „*.test.sh brak” — liczba jest błędna, patrz ustalenie 1.
2. Normalne warunki (zegar rzeczywisty, strefa i LANG sandboxa): 136/136 zielone.
3. Pełny zestaw pod sztucznym zegarem i strefą/locale, 3 kombinacje (preload `Date` ustawiający stały czas, `NODE_OPTIONS=--require`):
   - A: 2027-01-01 00:00Z, Pacific/Kiritimati, LANG/LC_ALL=pl_PL.UTF-8 → 136/136 zielone.
   - B: 2026-12-31 23:59Z, America/Adak, en_US.UTF-8 → 136/136 zielone.
   - C: 2026-12-28 00:00Z, UTC, C → 136/136 zielone.
4. Macierz 5 plików wrażliwych na datę (tools/ci-raport.test.mjs, src/controller/saveSlots.test.mjs, src/i18n/perf-report-pl-en.test.mjs, src/ui/formatPlOdmiana.test.mjs, tools/i18n/locale-format.test.mjs): 5 dat (2027-01-01 00:00Z, 2026-12-31 23:59Z, 2026-12-28 00:00Z, 2027-01-28 23:59Z, 2026-12-01 12:00Z) × 3 strefy (UTC, Pacific/Kiritimati, America/Adak) × 3 LANG (C, pl_PL.UTF-8, en_US.UTF-8) = 45 kombinacji × 5 plików = 225 przebiegów, 0 czerwonych.
5. Kontrola czerwieni na bazie 910c15ff53 (perf-report-pl-en.test.mjs, preload daty): 2027-01-01 00:00Z przy UTC i Pacific/Kiritimati → `# pass 3 # fail 1` (czerwono); przy America/Adak (lokalnie 31.12) i dla 2027-01-28 23:59Z we wszystkich strefach → zielono. Potwierdza diagnozę operatora.
6. Poprawka na 796f584535: te same daty/strefy → `# pass 4 # fail 0`.
7. Mutacja (kopia pliku, bez git checkout): regex `Data: \d{2}\.\d{2}\.\d{4}` w 796f584535 przy 2027-01-01 UTC → `# pass 3 # fail 1`; plik przywrócony z kopii, `git status` czysty, ponownie 4/4 zielone.
8. Przy 2027-01-01 test jest właściwie zależny od formatu: linia 73 (`text.includes(new Date().toLocaleDateString('pl-PL'))`) nadal pinuje dokładny format pl-PL, więc luzowanie regexu do `\d{1,2}` nie osłabia asercji formatu daty.

## PORÓWNANIE Z RAPORTEM OPERATORA

- Zgodne: diagnoza czerwieni (perf-report-pl-en.test.mjs:72, dzień 1, pl-PL), brak duplikatu poprawki, macierz dat dla 5 plików, brak zmian kodu w temacie, DEPLOY/PUSH NIE WYKONANO.
- Niezgodne: liczba plików (133 vs 135 .mjs + 1 .sh), stwierdzenie „*.test.sh w zakresie brak” (jest jeden), „macierz 1197 przebiegów 133×9” (należy do niezweryfikowanego zakresu; poprawnie 136×N). Wynik zielony dla brakującego pliku .sh potwierdzony przeze mnie.

## BLOKADY / NOTATKI

- Locale pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane w sandboxie; wymiar LANG jest tylko częściowo sprawdzony (Node ma wbudowane ICU, więc formatowanie Intl pl-PL działa niezależnie od locale systemowego). Operator to zgłosił; nie jest to wada commita.
- Fałszywy zegar to preload `Date`: nie obejmuje `performance.now()` ani `setTimeout`. Operator też to zgłosił.
- Pełny zestaw 136 plików uruchomiono w 3 kombinacjach (nie w 45); 45 kombinacji objęto tylko 5 plikami wrażliwymi na datę.

## USTALENIA

1. `10-operator-r1.md` (sekcje „ZMIANY/COMMIT”, „POMIAR PRZED”, „POMIAR PO”, „MACIERZ K1”): błędny inwentarz. Poprawna liczba to 135 plików `*.test.mjs` plus 1 plik `*.test.sh` (`tools/clean-test-binaries.test.sh`), razem 136 — nie 133, a nie „*.test.sh brak”. Oczekiwana poprawka: skorygować liczby w raporcie operatora (133 → 135 mjs + 1 sh, „133/133” → „136/136”, „1197 = 133×9” → przeliczyć dla 136), dopisać wynik `clean-test-binaries.test.sh` (zielony pod normalnymi warunkami i w kombinacjach A–C). Bez zmian w testach. Brak zmian w kodzie.
2. Gałąź nie ma własnego commita z kodem testów. Raport operatora jest poprawny tylko jako wynik bez zmian; jeśli Final Control ma zamknąć poz. 198 jako „naprawiona”, należy wskazać, że naprawa to 0c0a988037 (hkbm), a ten temat wnosi wyłącznie pomiar i raport.

## RUNDY

1/10. Werdykt PASS-WITH-NOTES; ustalenie 1 wymaga korekty raportu (nie zmiany kodu), więc defenseNeeded=true, ale bez podnoszenia rundy do FAIL.

## NASTĘPNY KROK

Obrona/operator: skorygować liczby w 10-operator-r1.md (ustalenie 1) i dopisać wynik pliku .sh; następnie Final Control. Integracja i push tylko po osobnej decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO
