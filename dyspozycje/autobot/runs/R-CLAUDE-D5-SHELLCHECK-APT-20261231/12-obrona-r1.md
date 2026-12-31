STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SHELLCHECK-APT-20261231
GOAL: Bramka shellcheck-sledzone czerwona na shellcheck >=0.11: .github/scripts/apt-install.sh:33 SC2337 (grep -q za potokiem przy pipefail). Naprawić bez wyłączania reguły i bez zmiany zachowania.
ZMIANY/COMMIT: Brak zmian kodu w tej rundzie. Kod tematu pozostaje w commicie a9862b0f25c693699573a6b2cdc41a7aca926db3 (rodzic ec817fdea3, dispatch; ec817fdea3 leży na 443661c2e7). Jedyna zmiana kodu: .github/scripts/apt-install.sh:33. Commit tego raportu obrony: patrz git log gałęzi claude-wip/d5-sc-apt (SHA nie może być wpisany do własnej treści). Plik 11-evaluator-r1.md pozostaje niezacommitowany (nie dodawany). Allowlista zachowana. Nie zmieniano gra/, nie pushowano, nie tworzono PR, nie mergowano.
TESTY:
  - shellcheck 0.12.0 (sc-venv w scratchpad): `bash .github/scripts/shellcheck-sledzone.sh` -> "shellcheck-sledzone: 10 file(s)", exit 0 (PO).
  - shellcheck 0.12.0 na pliku z 443661c2e7: SC2337 (warning) linia 33, exit 1 (PRZED, potwierdza przyczynę).
  - `bash .github/scripts/apt-install.test.sh` -> "apt-install: all tests pass", exit 0.
  - `git diff --check 443661c2e7 a9862b0f25` -> exit 0.
  - Mutacja sed (linia sed -i zamieniona na `:`): test exit 1, 2 linie FAIL. Przywrócono z kopii, cmp potwierdził.
  - Mutacja grep (usunięty grep przed potokiem warunku): test exit 1, "FAIL one mirror: file not emptied". Przywrócono z kopii, cmp potwierdził.
  - Porównanie warunku old/new (pipefail, bash), 100 przebiegów: plik nieistniejący old=new=1; plik tylko azure old=new=1; plik pusty old=new=1; plik z jednym mirrorem niebędącym azure old=new=0. Pliki większe: 100 linii (3,7 kB) old=new; 1000 linii (38 kB) old fałsz 19/100, new 0/100; 3000 linii (116 kB) old fałsz 98/100, new 0/100; 6000 linii (233 kB) old fałsz 100/100, new 0/100. Próg to pojemność bufora potoku (~64 KiB); realny plik mirrorów ma kilkaset bajtów.
  - Cargo: nie uruchamiano (zmiana wyłącznie w bashu), CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control weryfikuje bramki i odpowiedzi (zarzuty 1-5 poniżej). Bez integracji i bez pusha przez Obronę.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (PASS-WITH-NOTES, runda 1)

1. PRZYJMUJĘ — Zarzut dotyczy braku wymaganych poprawek kodu; Evaluator sam ustalił, że żadnej nie wymaga. Kod nie został zmieniony w tej rundzie. Dowód: shellcheck-sledzone exit 0 (10 plików), apt-install.test.sh exit 0, `git diff --check` exit 0 (wyniki w TESTY).

2. PRZYJMUJĘ — Pełne SHA commita naprawy: a9862b0f25c693699573a6b2cdc41a7aca926db3. Potwierdzone: `git rev-parse a9862b0f25` zwraca to samo pełne SHA; `git log 443661c2e7..a9862b0f25` pokazuje jeden commit. Raport Operatora (10-operator-r1.md) nie został edytowany; SHA wpisane tutaj i do raportu integracji.

3. PRZYJMUJĘ (doprecyzowanie) — Relacja commitów: `git merge-base --is-ancestor 443661c2e7 ec817fdea3` zwraca sukces, czyli ec817fdea3 (commit dispatchu) leży na bazie 443661c2e7. `git rev-parse a9862b0f25^` = ec817fdea3. Diff a9862b0f25 względem 443661c2e7 obejmuje 3 pliki: .github/scripts/apt-install.sh (1 linia, 1 dodanie, 1 usunięcie), 00-dispatch.md, 10-operator-r1.md. Kodu poza apt-install.sh nie zmieniono.

4. PRZYJMUJĘ — Zweryfikowałem obie mutacje, które Evaluator pominął. Mutacja sed (`sudo sed -i` zastąpione `:`): `bash apt-install.test.sh` daje 2 linie FAIL i exit 1. Mutacja grep (grep przed potokiem usunięty w warunku linii 33): daje "FAIL one mirror: file not emptied" i exit 1. Po każdej mutacji plik przywrócono z kopii i potwierdzono `cmp`; test ponownie daje exit 0 (apt-install: all tests pass).

5. PRZYJMUJĘ z zastrzeżeniem — Równoważność old/new: potwierdzona dla przypadków z listy Evaluatora i dodatkowo dla pliku nieistniejącego oraz pustego (wszystkie old=new). Różnica istnieje tylko dla plików większych niż bufor potoku (~64 KiB): tam stara forma `grep -v | grep -q` pod pipefail zwraca fałsz z powodu SIGPIPE (19/100 przebiegów przy 38 kB, 100/100 przy 233 kB), nowa forma zwraca wynik zgodny z intencją. Realny plik mirrorów ma kilkaset bajtów, więc „bez zmiany zachowania” dotyczy praktycznego wejścia. Ta różnica jest dokładnie wyścigiem, który usuwa SC2337; nie wymaga poprawki kodu, ale Final Control powinien ją mieć w pamięci przy ocenie zdania „bez zmiany zachowania”.
