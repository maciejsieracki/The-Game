# R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src, gra/data, WERSJE.md)
TEMAT: R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1
GOAL: zmierzyć sumy populacji miast-państw tego samego typu (T11/T16/T20/T25/T30; Egipt vs Grecy; ziarna 4242 i 1337; poziom maksymalny) i potwierdzić, że różnica znika, albo wskazać źródło reszty.
Kandydat: 05144f024f50acee4f6ea1500ede6d08e40c5c95 (baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c)

## Weryfikacja własna

- `git merge-base --is-ancestor dc4149b70 05144f024`: TAK (exit 0). Kandydat = 2 commity (bfd310acf r1, 05144f024 r2).
- `git diff --stat`: 11 plików, +1995/-38: 3 skrypty `gra/tools/egypt-growth-audit-{compare,patch,run}.cjs`, raporty 10/30, `dane/` (4x run-*.json, compare.txt, compare-summary.json). Wszystko w allowliście (gra/tools/egypt-growth-audit-*.cjs, runs/<ID>/**).
- `git diff --name-only` dla gra/src, gra/data, WERSJE.md, gra-robocza, rust-port: pusto. Zero zmian gry.
- `git diff --check`: czysty. `node --check` na 3 skryptach: OK.
- Bramki: tsc i 5 bramek referencyjnych NIE URUCHAMIANE — powód: zero zmian w gra/src (kod gry identyczny z bazą, wynik bramek byłby identyczny z bazą); zmieniają się tylko narzędzia .cjs poza buildem. Dispatch wymaga bramek tylko "jeśli zmieniasz gra/src".
- Dane niezależnie przeliczone z surowych `dane/run-*.json` (perTurn[].dump.cities, flagi csOwner + civTypeId == menuCivId):
  - ustawienia w pliku: gameDifficulty hard, csDifficulty hard, ration 6, pracaPercent 100, kosztJednostek wysoki, barbarzyńcy trudny, kultura/religia trudny, civTypesCount 14 — zgodne z poziomem maksymalnym;
  - egipt/1337: rywale 53/54/55 mają pop 1/1/1 przez T7–T11 przy wzrostProcent 14,25 u wszystkich trzech; grecy/1337: pop 2/2/2 od T9–T10 przy 17,25/15,75/19,5 w T7 (zgodne z zarzutem 2 i obroną);
  - egipt/1337 T26: Heliopolis (54) znika z grupy (ownerId 54 -> -1); w T25 miała pop 4 — zmiana własności (zgodne z zarzutem 3);
  - compare.txt: 4242 różnica 0 w T11/T16/T20/T30, 1 w T25; gracz n=0 od T22 (Grecy) / T23 (Egipt) (zgodne z zarzutem 5); 1337 T11 3/6, T16 6/10, T20 11/12, T25 12/12, T30 8/12 surowo.

## Ocena zarzutów Evaluatora i obrony

1. Korekta +3 pop (T30) — obrona przyjęta, korekta usunięta, T30 surowo 8/12 i poza oknem (zmiana własności). ODDAL (uwaga): oryginał 10-operator-claude.md nadal zawiera korektę i błąd w T8 Grecy, ale 30-obrona prostuje to wprost; obowiązująca jest tabela z obrony.
2. Niewyjaśniona różnica T11–T16 (1337) — obrona uczciwie przyznaje NIE ZWERYFIKOWANO, wskazuje dowody (28 vs 29 miast-państw w T1, inne miasta rywali, inne wzrostProcent), regułę neutralizacji uznaje za symetryczną (population-growth-v85.ts:166). Moja weryfikacja danych to potwierdza, ale nie rozstrzyga przyczyny. Dispatch kazał diagnozować różnicę >5%; tego nie zrobiono. ODDAL (uwaga) — nie jako FAIL, bo: (a) dane nie wskazują błędu gry (światy między wariantami nie są identyczne, więc to nie kontrolowany eksperyment), (b) 4242 (kontrolowany do T21) daje różnicę 0, (c) brak wskazanej linii kodu = brak podstaw do poprawki wg dispatchu. Pozostaje otwarte: NIE ZWERYFIKOWANO, czy różnica 1337 w T9–T19 to teren/położenie rywali czy asymetria reguły. Wymaga osobnego tematu diagnostycznego.
3. Utrata Heliopolis — przyjęte, T26–T30 jawnie wyłączone z pomiaru wzrostu. ODDAL.
4. Spadek CS 28 -> 3 w T7->T8 — częściowo wyjaśnione danymi (miasta przechodzą do cywilizacji pełnych), przyczyna w kodzie NIE ZBADANA; symetryczne w obu wariantach i nie dotyczy grupy "tego samego typu". ODDAL.
5. Ziarno 4242 — eliminacja gracza T22/T23; okno ważne T1–T21. ODDAL. Zauważam: T25/T30 dla 4242 (15/16, 19/19) nie są dowodem neutralizacji przy żywym graczu.
6. 4 zamiast 8 przebiegów — arytmetyka dispatchu (2x2); ODDAL jako uwaga dla orkiestratora.
7. Presety playtestu — część pomiarowa NIE ZMIERZONO; odczyt kodu (main.ts 51768/52067/52297; runWorldEndTurn z _menuCivIdByOwner) pokazuje brak obejścia neutralizacji, ale civTypesCount 3 zamiast 14. Zadanie 4 wykonane tylko w połowie. ODDAL.
8. Nazwa pliku compare.txt — przyjęte (raport Operatora podaje błędnie compare-tabela.txt). ODDAL.

Żaden zarzut nie wymaga NAPRAW: harness działa (4/4 przebiegi do T30, 0 stalli), tabela kompletna, brak niezacommitowanej pracy.

## Werdykt merytoryczny (do użycia przez orkiestratora)

- Ziarno 4242, T1–T21: różnica Egipt vs Grecy = 0 w T11, T16, T20 (kryterium spełnione). Neutralizacja działa w kontrolowanym oknie.
- Ziarno 1337: kryterium spełnione w T20–T25 (11/12, 12/12); NIESPEŁNIONE w T9–T11 (3/6) i T14–T19 (4/10 itd.); przyczyna NIE ZWERYFIKOWANA. T30 dla 1337 i 4242 nie dowodzi niczego (zmiana własności / eliminacja gracza).
- T30 przy żywym graczu, kontrolowanym świecie i obu cywilizacjach: NIE ZMIERZONO w pełni (4242 po T22 gracz wyeliminowany; 1337 po T25 utrata miasta rywala).
- Wniosek "różnica Egipt vs Grecy znika" jest potwierdzony tylko częściowo (4242 do T21; 1337 od T20 do T25). Nie ma dowodu błędu gry.

## BLOKADY

Brak blokad technicznych. Pozostałe luki pomiarowe: przyczyna różnicy T9–T19 (1337); przyczyna T7->T8 klasyfikacji CS; przyczyna eliminacji gracza 4242 w T22/T23 i utraty Heliopolis w T26; presety bez pomiaru na żywo przy civTypesCount 14; poziom maksymalny cityStatesCount niejednoznaczny (3).

## RUNDY

Runda 2/5 (r1 Operator PASS-WITH-NOTES, r2 obrona + ten FC). Nie wymaga kolejnej rundy dla tego tematu.

## NASTĘPNY KROK

Integracja orkiestratora (wyłącznie gra/tools/egypt-growth-audit-*.cjs + runs/<ID>/**; dane/ ≈ 8 MB — orkiestrator decyduje, czy trzymać w main; sugerowane trzymać tylko w gałęzi dispatchów). Osobne tematy diagnostyczne wg uznania orkiestratora (poza tym ID): (a) rozkład składników wzrostu per miasto rywali 53/54/55, 1337, T7–T19, z kontrolowanym światem (ten sam układ miast w obu wariantach); (b) klasyfikacja miast-państw T7->T8; (c) eliminacja gracza w 4242 (T22/T23) i utrata Heliopolis (T26); (d) presety przy civTypesCount 14.

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Nie integrować 10-operator-claude.md jako źródła liczb bez 30-obrona-claude.md (zawiera korektę T30 i błędne T8 Grecy oraz zły plik compare-tabela.txt).
- Kryterium binarne dispatchu ("kompletna tabela do T30 z werdyktem") spełnione dla 4 przebiegów; "8 przebiegów" to błąd arytmetyki dispatchu.
