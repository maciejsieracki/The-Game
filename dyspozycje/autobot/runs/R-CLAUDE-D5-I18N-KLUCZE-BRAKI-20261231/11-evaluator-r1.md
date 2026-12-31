STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231
GOAL: Poz. 166 — porównać klucze locales/pl i locales/en (.ftl); test lub strażnik brakujących kluczy. Najpierw sprawdzić istniejące mechanizmy, nie dublować; jeśli istnieje i działa, raport z dowodem mutacją.
ZMIANY/COMMIT: Oceniany commit eab23761663afabcb0564bb17bc248e5d400da37 (gałąź claude-wip/d5-klucze). Diff względem bazy 061a4675fc: wyłącznie dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/00-dispatch.md i 10-operator-r1.md (A, 50 insercji). Zero zmian w tools/**, src-tauri/frontend-v2/tools/**, locales/**, gra/. Allowlista zachowana. git diff --check 061a4675fc..HEAD: czysto. Ewaluator niczego nie zmienił ani nie commitował.
TESTY (wykonane niezależnie w świeżym worktree eval-8N-KLUCZE-BRAKI-20261231-r1 na eab2376166, usunięty po ocenie):
- Liczba kluczy (własny skrypt, regex jak w teście): en 5192, pl 4830. Zgodne z raportem operatora.
- Klucze tylko w en: 362, wszystkie w locales/en/data.ftl, linie 7–393. Klucze tylko w pl: 0. Duplikatów w obrębie języka: 0. Zgodne z raportem.
- src-tauri/frontend-v2: npm ci --ignore-scripts (60 pakietów), node --test tools/i18n-parity.test.mjs: 9/9 pass, real 2.14 s, user 3.10 s.
- Mutacja własna: usunięto linię `turn-counter` z locales/pl/common.ftl (linia 2). Strażnik: 3 testy czerwone, komunikat `K1 turn-counter: tylko w en (common.ftl:2)` oraz K2 `zmienne` dla turn-counter. Po przywróceniu pliku (cmp z kopią) 9/9 pass, git status czysty.
- Root: node --test tools/i18n/check-new-code-en.test.mjs: 122/122 pass.
- CI: .github/workflows/frontend-v2.yml, job z working-directory src-tauri/frontend-v2, krok z `find src tools -name '*.test.mjs'` (linia 139) — strażnik i18n-parity biegnie w CI.
- Kryterium K1 (liczby i braki w obie strony): liczby i brak luk pl->en potwierdzone niezależnie. Patrz ustalenie 1 (forma listy braków).
- Kryterium K2 (strażnik czerwieni na brakującym kluczu, biegnie w CI): spełnione (mutacja powyżej, glob CI).
- Kryterium K3 (tools/*.test.mjs, git diff --check, check-new-code-en): spełnione (9/9, 122/122, diff --check czysty).
- Operator podał czasy PRZED/PO (2.38 s / 1.74 s). Ewaluator zmierzył 2.14 s; różnice wynikają z obciążenia równoległego, nie wpływają na werdykt.
BLOKADY: brak blokad technicznych. Uwagi operatora (zaakceptowane): klucze tylko-en to zamierzony wyjątek (DATA_FILE = data.ftl, komentarz w teście); 33 wywołania z kluczem dynamicznym są raportowane jako niesprawdzone (ograniczenie istniejącego testu).
RUNDY: 1/10
NASTĘPNY KROK: Obrona (haiku/medium) usuwa ustalenie 1 albo potwierdza zakres dowodu w katalogu runu (commit w dozwolonej allowliście katalogu runu); potem Final Control. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia:
1. K1 wymaga listy braków „plik:klucz” w obie strony. Raport operatora (10-operator-r1.md) podaje tylko liczbę 362, zakres linii 7–393 w data.ftl i podział po prefiksach. Pełna lista par plik:klucz istnieje wyłącznie w scratchpad/klucze-analiza (poza repo), więc nie jest częścią artefaktu runu. Oczekiwana poprawka: dopisać do katalogu runu (np. 10-operator-r1-braki.txt, allowlista katalog runu) pełną listę 362 pozycji w formie `locales/en/data.ftl:<linia> <klucz>` albo wygenerowaną komendę, która ją odtwarza z repo, oraz w raporcie wskazać tę ścieżkę. Poza tym bez zmian kodu.
2. Nit: raport operatora odwołuje się do „K8 w CLAUDE / decyzje właściciela” jako uzasadnienia braku tłumaczeń pl. Ewaluator nie zweryfikował istnienia K8 w CLAUDE.md ani w decyzjach właściciela. Oczekiwana poprawka: podać plik:linia źródła albo usunąć odwołanie.
