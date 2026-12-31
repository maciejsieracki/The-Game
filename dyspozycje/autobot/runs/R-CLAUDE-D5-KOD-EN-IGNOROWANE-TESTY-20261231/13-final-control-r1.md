# 13-final-control-r1 — R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Kod i komunikaty tools/ignorowane-testy.mjs oraz jego testu po angielsku, zachowanie bez zmian.
RUNDA: 1/10
STAN BADANY: 56bee4da5f230741bcef95767c0996134c230157 (gałąź claude-wip/d5-ignor-en), worktree detached, usunięty po pomiarach.
ZAKRES: merge-base(1fc832d0012104d3c1f5f29bda601d53b2ac6eb7, HEAD) = 1fc832d0. Diff: tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Allowlista zachowana. gra/ nietknięte. Workflow tauri-gpu3d.yml nietknięty. Lista JSON nietknięta.

## Odpowiedzi na zarzuty

Zarzut 1 (powod -> reason w polach wewnętrznych, linie 131-132, 138, 148, 213 i komentarze): ODDAL. Teza jest nieprawdziwa na stanie 56bee4da. Pole wewnętrzne wyniku to `reason` (classifyAttribute, findIgnored, pending, compareWithList, judgeResult), a wszystkie komentarze mówią `reason`. Pozostałe wystąpienia `powod` to klucze JSON listy, które zgodnie z K2 mają zostać: tools/ignorowane-testy.mjs:81 (ENTRY_FIELDS), :173 (checkList, komunikat "missing field powod"), oraz w testach fixture `powod:` (test:69) i asercje `missing field powod` (test:132, 134). Zmiana zrobiona w commicie fef14b19.

Zarzut 2 (wartości opis/powod w tools/ignorowane-testy-lista.json po polsku): DO DECYZJI CZŁOWIEKA. Plik jest poza allowlistą tematu, nie został zmieniony (git diff: nie figuruje). Klucze JSON zostają zgodnie z K2. Wartości są danymi, nie kodem. Czy przetłumaczyć dane, to decyzja właściciela i wymaga osobnego tematu z rozszerzoną allowlistą. Nie blokuje tego tematu.

Zarzut 3 (polskie komentarze w .github/workflows/tauri-gpu3d.yml): ODDAL. Plik jest poza allowlistą tematu i nie został zmieniony, zgodnie z dispatchem. Nie blokuje.

## Ustalenia własne Final Control (poza zarzutami)

F1 (do naprawy w kolejnej rundzie, defenseNeeded=true): tools/ignorowane-testy.test.mjs:144-146, test "checkList: the list has no linia field..." używa polskiej nazwy zmiennej `const bez = { ...entry() }` (oraz `checkList([bez])`). Narusza GOAL "kod po angielsku". Oczekiwana poprawka: zmienna `bez` -> np. `withoutLinia`, bez zmiany klucza `linia` w delete (to dane testu, nie identyfikator kodu) i bez zmiany asercji. Plik w allowlist.

F2 (do decyzji człowieka): flagi CLI w tools/ignorowane-testy.mjs pozostają polskie: `--uruchom` (linie 20, 41, 48), `--tylko` (41, 453-464), `--grupa` (41, 421-432), `--grupy` (42, 700), `--straznik` (40, 45, 176 w kodzie usage). Są też w komunikatach błędów (np. "ignorowane-testy: --tylko needs a test id..."). Zmiana nazw flag wymaga zmiany workflow .github/workflows/tauri-gpu3d.yml (linie 176, 315, 332: --straznik, --uruchom --grupa), który jest poza allowlistą. Zostawienie flag jest zgodne z K3 (workflow nietknięty). Decyzja: zostawić jako interfejs CLI, czy rozszerzyć temat o workflow.

F3 (nota): nazwa pliku ignorowane-testy.mjs i klucz JSON "testy" pozostają polskie. Zgodnie z K2 (klucz JSON listy/danych) i dispatchem to dopuszczalne.

## Tabela kryteriów końca (K1-K4) — pomiar na 56bee4da

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 liczba ostrzeżeń PRZED (--base 38e8e9e9) | `git cat-file -e 38e8e9e9:tools/ignorowane-testy.mjs` -> brak pliku w 38e8e9e9 (pliki pojawiają się później). `node tools/i18n/check-new-code-en.mjs --base 38e8e9e9 --mode warn` -> 0 hit(s), exit 0. Pomiar przed jest więc niemiarodajny w podanej formie. | niemierzalne w tej formie (pomiar przed na właściwej bazie niżej) |
| K1 przed na bazie 1fc832d0 | `git show 1fc832d0:<plik> \| grep -cP '[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]'`: mjs 0, test 0. Checker na bazie 1fc832d0 -> 0 hit. | 0 wg checkera; patrz uwaga |
| K1 po (cel 0) | `node tools/i18n/check-new-code-en.mjs --base 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7 --mode error` -> `0 hit(s); 0 warning(s); 712 in-scope added line(s) in 2 file(s)`, exit 0. Diakrytyki w obu plikach: 0. | spełnione (wg checkera) |
| K1 uwaga o pomiarze | Checker wykrywa tylko polskie znaki diakrytyczne. Polskie identyfikatory na bazie 1fc832d0 były zapisane bez diakrytyków (np. znajdzIgnorowane, porownaj, ocenWynik, wybierzBinarke, uruchomWszystkie, czytajAtrybuty, wybierzTesty w nazwach testów i kodzie). Premisa "42 ostrzeżeń" z poz. 110 nie da się odtworzyć tym checkerem. Realna miara to przegląd identyfikatorów (poniżej K2). | nota |
| K2 identyfikatory, komentarze, komunikaty, nazwy testów po angielsku; klucze JSON zostają | `git show 1fc832d0:tools/ignorowane-testy.test.mjs \| grep -oE "^test\('[^']*'"` vs HEAD: nazwy testów po angielsku (findIgnored, compareWithList, judgeResult...). Identyfikatory JS w mjs po angielsku (lista z `grep -oE "(const\|let\|function\|export) ..."`). Wyjątek: `const bez` w teście (F1). Flagi CLI pozostają polskie (F2). Klucze JSON (powod, dzial, srodowisko, zapisuje, opis, linia, testy) zostają. tools/ignorowane-testy-lista.json: `git diff --quiet 1fc832d0 HEAD -- ...` -> nietknięty. | niespełnione częściowo: F1 (bez) do naprawy, F2 do decyzji |
| K3 te same testy, ta sama liczba | `node --test tools/ignorowane-testy.test.mjs` na HEAD: 52 tests, 52 pass, 0 fail. Baza 1fc832d0 ma tę samą liczbę testów (52); w wyizolowanej kopii z samego `tools/` 9 testów padało wyłącznie z powodu brakujących src-tauri/ i .github/ (ENOENT), a nie z różnicy zachowania. | spełnione |
| K3 strażnik | `node tools/ignorowane-testy.mjs --straznik` na HEAD: `OK: 17 #[ignore] in the source, 17 list entries, all with a reason`, exit 0. Baza: ten sam wynik liczbowy, komunikat po polsku. | spełnione |
| K3 tryb --grupy | `node tools/ignorowane-testy.mjs --grupy` na HEAD i na bazie 1fc832d0: wyjścia identyczne (`diff` pusty). | spełnione |
| K3 workflow wywołujący narzędzie | Workflow tauri-gpu3d.yml nie jest w diffie. Wywołania (--straznik, --uruchom --grupa, matrix grupa) nadal pasują do flag w kodzie. | spełnione |
| K3 anty-samooszukiwanie (mutacje na kopii narzędzia) | Mutacja 1: usunięty warunek braku powodu -> czerwony "compareWithList: an ignore without a reason is red" (test 12). Mutacja 2: usunięte wykrywanie zdublowanej nazwy -> czerwony test 10 (round-3 objection 1). Mutacja 3: usunięta walidacja pól -> czerwony test 6 "checkList: valid entry passes; broken fields are named". Pozostałe czerwone w mutantach (33, 44-46) wynikały z brakujących plików w kopii, nie z mutacji. | spełnione |
| K4 node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` -> tests 767, pass 767, fail 0, exit 0. | spełnione |
| K4 actionlint | `actionlint .github/workflows/tauri-gpu3d.yml` -> exit 0 (plik niezmieniony). | spełnione |
| K4 KOD-EN --base 1fc832d0 | patrz K1 po: 0 hit, exit 0 (tryb error). | spełnione |
| K4 git diff --check | `git diff --check 1fc832d0 HEAD` -> bez wyjścia, exit 0. | spełnione |

Kryteria niemierzalne: brak. Pomiar K1 przed na bazie 38e8e9e9 nie jest możliwy, bo plik tam nie istnieje; zastąpiony pomiarem na bazie 1fc832d0 (dispatch podaje tę bazę jako BAZA).

## Przegląd zakresu

- Allowlista: diff zawiera tylko tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs i katalog runu. Zgodne.
- gra/: nietknięte. Brak zmian w .github/, WERSJE.md, src-tauri/.
- Brak commitów poza gałęzią tematu, brak push, brak PR, brak merge. Brak uruchomienia natywnej aplikacji Tauri. Brak cargo (bramki cargo nie były wymagane dispatchem).
- Worktree tymczasowe usunięte, git worktree prune wykonany.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=true, bo jedna wada wymaga kolejnej rundy:
1. F1: tools/ignorowane-testy.test.mjs:144-146 — zmienna `bez` -> nazwa angielska (kod po angielsku wg GOAL).
Decyzja człowieka: F2 (flagi CLI, wymaga rozszerzenia allowlisty o workflow) i zarzut 2 (wartości danych listy, poza allowlistą).
Zarzut 1: ODDAL (teza fałszywa). Zarzut 3: ODDAL (poza allowlistą).

NASTĘPNY KROK: Operator rundy 2 naprawia F1 w allowlist (jedna zmienna w teście, z reguły ten sam ID). Po naprawie ponowny pomiar K2 i K4 (test + KOD-EN). Decyzja właściciela o F2 i zarzucie 2.
DEPLOY/PUSH: NIE WYKONANO
