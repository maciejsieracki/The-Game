# R-WEB-POPULATION-GROWTH-PACE-V85-Q1 — poprawka przed FC

Status: PASS. Commit lokalny na `codex/population-growth-pace-v85`; bez push.

## Poprawka

- Save v3 dostał opcjonalne pole `wzrostLudnosciPaceV85`, bez podbijania wersji formatu.
- Brak pola oznacza zapis sprzed aktywacji V85. Wczytanie ustawia wtedy globalne tempo na `normalny` (×1, czyli zachowane stare 100%), niezależnie od historycznego `gracze[].wzrostLudnosciPace` i parametrów kreatora.
- Nowa gra ustawia jedną globalną wartość z kreatora. Ta sama wartość zasila panel miasta, obliczenie wzrostu w turze i snapshot.
- Zapis po wczytaniu starej gry zapisuje już jawne `normalny`; ponowne wczytanie nadal daje 100%. Nowa gra z wybranym tempem zapisuje i odtwarza tę wartość.

## Testy

- `npm run typecheck` — PASS.
- `node tools/population-growth-pace-save-migration-test.cjs` — 10/10: deserialize starego v3 → migracja do 100% mimo starego `wysoki` → serialize → reload nadal 100%; nowy zapis `wolny` zachowuje `wolny`; sprawdzone punkty main/UI/tury.
- `node tools/population-growth-tempo-test.cjs` — 20/20.
- `node tools/population-growth-v85-test.cjs` — 86/86.
- `node tools/hotseat-etap7-saveload-test.cjs` — 59/59.
- `git diff --check` — PASS.

Build produkcyjny nie był ponownie uruchamiany w tej poprawce; poprzedni build po zmianie UI przeszedł, a nowa ścieżka save/migration przeszła typecheck i rzeczywisty roundtrip save testem.
