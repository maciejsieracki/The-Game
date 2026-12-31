STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Kod i komunikaty tools/ignorowane-testy.mjs oraz jego testu po angielsku, zachowanie bez zmian (ocena rundy 2 Evaluatora, commit a2b416578c).
ZMIANY/COMMIT: Oceniany commit a2b416578c (gałąź claude-wip/d5-ignor-en). Względem bazy 1fc832d0 zmienione pliki: tools/ignorowane-testy.mjs (774 linie diffu), tools/ignorowane-testy.test.mjs (640 linii diffu), katalog runu R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231/ (00, 10, 12, 14). Poza allowlistą: nic. gra/: 0 zmian. Workflow tauri-gpu3d.yml nietknięty. Diff bez białych znaków: 708+/706-, czyli zmiana to głównie przemianowania. Pliki bez CRLF, jak w bazie.
TESTY:
- K1 (przed, reprodukcja Evaluatora): node tools/i18n/check-new-code-en.mjs --base 38e8e9e9 --head 774b39e884 -> 0 hit(s); 22 warning(s); 25539 linii. Zgodne z raportem Operatora r1 (16 w mjs + 6 w test). Dispatch podaje 42; tej liczby nie odtworzyłem (patrz ustalenie 4).
- K1 (po): --base 38e8e9e9 --head a2b416578c -> 0 hit(s); 0 warning(s); 25541 linii. Potwierdzone.
- K4 (KOD-EN na bazie 1fc832d0): 0 hit(s); 0 warning(s); 715 linii w 2 plikach. Potwierdzone.
- node --test tools/ignorowane-testy.test.mjs: 52/52 pass (ta sama liczba co w bazie 52, asercje 142 vs 142, literały liczbowe w teście identyczne).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 767/767 pass, 0 fail.
- node tools/ignorowane-testy.mjs --straznik: rc 0, OK: 17 #[ignore], 17 wpisów (w bazie ten sam wynik, po polsku).
- node tools/ignorowane-testy.mjs --grupy: JSON identyczny z bazą (5 grup).
- Porównanie wyjść base vs head: --uruchom --tylko T99 i --uruchom --grupa nie-ma: rc 2 w obu, ten sam tekst po angielsku. Nieznany argument: rc 0 w obu. Kody wyjścia zachowane.
- Literały regex (startsWith, includes, indexOf, RegExp libtest/cargo: "running 1 test", "test result: ok. 1 passed; 0 failed;", SKIPPED, TIME real, Compiling) są identyczne z bazą. Wartości z listy JSON (ENTRY_FIELDS, klucze powod, plik, funkcja, dzial, srodowisko itd.) zachowane.
- Reguła przeciw samooszukiwaniu, mutacje wykonane przeze mnie w świeżym worktree (po teście worktree usunięty):
  - mutant A: strażnik braku powodu (mjs:213) -> else if (false): pass 51 / fail 1.
  - mutant B: wykrywanie SKIPPED (mjs:253) -> if (false): pass 51 / fail 1.
  - mutant C: findIgnored (mjs:138) reason: pending.reason -> null: pass 48 / fail 4.
  Każda mutacja czerwieni test, który ją sprawdza.
- Grep literałów i nazw w kodzie: brak polskich diakrytyków w obu plikach (checker 0). Pozostałe polskie słowa to klucze JSON i flagi CLI, objęte K2 (uzasadnione w raporcie Operatora) oraz dane testowe (np. zapisuje: 'nie', pomiar koszt 4 ms).
- Cargo: nie użyto, brak katalogu .target do usunięcia. Nie uruchomiono aplikacji Tauri.
- git diff --check (zakres tools/): czysto.

BLOKADY: brak blokad technicznych.

Ustalenia (wady w zakresie tematu, nie blokujące, do poprawy przed FC):
1. tools/ignorowane-testy.mjs:133 `export function findIgnored(text, plik)` oraz :138 `found.push({ plik, line: ..., ... })`: parametr i właściwość nadal po polsku w kodzie. K2 chroni klucz JSON `plik` (ENTRY_FIELDS, :80, oraz :173, :198), ale lokalny parametr funkcji nie jest kluczem danych. Oczekiwana poprawka: parametr `file` (lub `sourceFile`) i wewnętrzna właściwość zwracanych obiektów `file`, przy zachowaniu odczytu `e.plik` i `z.plik` w porównaniu z listą (lub jawne mapowanie `file: plik`). Nie zmienia zachowania. Nit.
2. tools/ignorowane-testy.test.mjs:144-146 `const withoutLinia = ...; delete withoutLinia.linia;`: lokalny identyfikator po polsku (klucz `linia` jest martwym polem JSON, który test celowo usuwa; sam klucz zostaje). Oczekiwana poprawka: `withoutLine`. Nit.
3. (Do wiadomości, nie wada kodu) Raport Operatora r2, punkt 6 twierdzi, że pomiar K1 „przed” jest niemiarodajny. Reprodukuję go: base 38e8e9e9 -> head 774b39e884 daje 22 ostrzeżenia, czyli dokładnie 16+6 z raportu r1. Wartość 42 z dispatchu nie została odtworzona żadnym z pomiarów. Final Control powinien w zamknięciu przyjąć przed = 22, po = 0, a nie „nieodtwarzalne”.
4. (Do wiadomości) Dispatch zawiera w ustaleniach wartość 42 („poz. 110 policzyła 42”); nie jest to wada kodu, ale raport zamknięcia powinien podawać 22 z zapisanym poleceniem pomiaru.
5. Pozostałe polskie elementy (wartości `opis`/`powod` w tools/ignorowane-testy-lista.json, komentarze w .github/workflows/tauri-gpu3d.yml, flagi CLI --straznik/--uruchom/--grupa/--grupy/--tylko/--grupa, matrix `grupa:`, GRUPA env, nazwa zadania ignorowane) są poza allowlistą lub związane z workflow i K2. Decyzja właściciela (zgodnie z ustaleniami Operatora r2 pkt 3 i 5); nie blokuje zamknięcia tematu wg K2.

RUNDY: 2/10 (ocena Evaluatora, runda 2; poprzedni werdykt: obrona r1 z zarzutami 1-4)
NASTĘPNY KROK: Operator (ustalenia 1-2, nity; opcjonalnie) -> Evaluator r3 -> Final Control. Integracja i READY_FOR_DEPLOY nie należą do Evaluatora. Decyzje właściciela: punkty 5 i ewentualnie allowlista listy JSON i workflow.
DEPLOY/PUSH: NIE WYKONANO
