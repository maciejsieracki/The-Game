STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-K08B-NAGLOWEK-20270101
GOAL: Poz. 244: nagłówek skryptu verify-k08b-copies wymienia tylko partie rail|title, a skrypt ma 4 partie (uwaga z poz. 212). Opis w nagłówku i w README narzędzi ma zgadzać się z kodem.

ZMIANY/COMMIT: brak nowego commita w tej rundzie (Obrona). Commit tematu pozostaje 502d9b375b2dd2f6be4cc9039c79b9e4b7bb9dbe (claude-wip/d5-k8hd). Nie zmieniano żadnego pliku kodu ani dokumentacji; ten raport jest jedynym nowym plikiem (untracked, jak 10-operator-r1.md i 11-evaluator-r1.md). Przyczyna braku zmian: dwa trafne zarzuty (1, 2) dotyczą stringów w kodzie (console.error / komentarz usage w pliku generatora), a allowlista tematu i K2 dopuszczają tylko komentarze w verify-k08b-copies.mjs. Rozszerzenie allowlisty jest decyzją właściciela/orkiestratora, nie Obrony.

TESTY: w tej rundzie nie uruchamiano bramek (brak zmian w kodzie). Dowody wykorzystane w odpowiedziach:
- git diff --stat 1e1ab75e1e HEAD: 2 pliki (00-dispatch.md w katalogu runu, verify-k08b-copies.mjs 3 wiersze), git diff --check rc=0.
- grep 'rail\|title' w src-tauri/frontend-v2/tools: trafienia tylko w gen-k08b-port.mjs:9, verify-k08b-copies.mjs:16 (już poprawne), verify-k08b-copies.mjs:33.
- Pomiary operatora i ewaluatora (commit 502d9b375b, verify --pin-dir ... --batch rail|title|owned|purchase: EXIT 0 ×4; node --test 955/955 wg operatora; bramka języka check-new-code-en 0 trafień) — nie powtarzane, bo kod się nie zmienił.
- Cargo: nie uruchamiano, CARGO_TARGET_DIR nie powstał, nic do usunięcia.

ODPOWIEDZI NA ZARZUTY:
1. DO DECYZJI CZŁOWIEKA — zarzut trafny. Dowód: src-tauri/frontend-v2/tools/dom-harness/verify-k08b-copies.mjs:33 zawiera w stringu console.error `[--batch rail|title]`, a linia 16 (nagłówek) wymienia już `rail|title|owned|purchase`. Nie naprawiono: string jest kodem wykonywanym (stderr), a dispatch wyraźnie ogranicza allowlistę tego pliku do komentarzy (K2: „diff tylko komentarze/dokumentacja”). Zmiana wymaga decyzji, czy rozszerzyć allowlistę o tę linię. Jeśli nie — ujęte w BLOKADACH jako odłożone zadanie porządkowe.
2. DO DECYZJI CZŁOWIEKA — zarzut trafny w części dotyczącej linii 9. Dowód: src-tauri/frontend-v2/tools/dom-harness/gen-k08b-port.mjs:9 (usage) nadal ma `[--batch rail|title]`, a generator przyjmuje cztery partie przez batchByName (linia 28 → k08b-subs.mjs:111-113). Linia 10 (`--batch title` -> `k08b-title.ts`) nie jest nieaktualna: to poprawny opis mapowania, a nie lista partii. Plik jest poza allowlistą tematu, więc nie zmieniono. Decyzja: rozszerzyć allowlistę o gen-k08b-port.mjs:9 (poprawka jednolinijkowa w komentarzu), albo zgłosić jako zadanie porządkowe.
3. PRZYJMUJĘ — nota bez wymaganej zmiany. Sprawdzone: plik tools/README.md istnieje w korzeniu repo (69 linii) i nie zawiera wzmianek o K08B/verify-k08b/gen-k08b/dom-harness (grep bez trafień). Ewaluator sprawdzał ścieżkę src-tauri/frontend-v2/tools/README.md, której rzeczywiście nie ma. Nic do zmiany.

BLOKADY:
- Odłożone (poza allowlistą tematu, decyzja właściciela/orkiestratora): stary string usage w verify-k08b-copies.mjs:33 (`[--batch rail|title]`) oraz komentarz usage w gen-k08b-port.mjs:9 (`[--batch rail|title]`). Oba mają w kodzie cztery partie; poprawka to zmiana tekstu, bez zmiany zachowania.
- Brak blokad technicznych.

RUNDY: 1/10 (runda Obrony 1; poprzedni werdykt Ewaluatora: PASS-WITH-NOTES)
NASTĘPNY KROK: decyzja orkiestratora/właściciela: (a) rozszerzyć allowlistę o verify-k08b-copies.mjs:33 i gen-k08b-port.mjs:9 i wykonać poprawkę w rundzie 2 na tym samym ID, albo (b) zamknąć temat z odnotowaniem obu pozycji jako zadań porządkowych. Następnie Evaluator i Final Control zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO
