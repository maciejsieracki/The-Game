STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-JEZYK-DLUG-20270101
GOAL: Poz. 207: przełożyć na angielski zaległe polskie linie (kod, komentarze, komunikaty, nazwy testów) w harnessach D5 (src-tauri/frontend-v2/tools/dom-harness*, run-k08c i sąsiednie pliki z listy czerwieni CI "Code language"), bez zmiany zachowania harnessów.
ZMIANY/COMMIT: brak zmian kodu. Nie wykonano edycji plików; worktree tematu czysty, baza a108aa25c7 (ancestor HEAD 1c9469cdb1 potwierdzony). Commit tylko tego raportu (jeśli zostanie zatwierdzony przez orkiestratora).
TESTY:
- Pomiar PRZED (bez zmian w kodzie):
  - Polskie znaki diakrytyczne w src-tauri/frontend-v2/tools i tools/: 281 plików, 9111 linii (łącznie z fixture'ami JSON, danymi i README).
  - Bramka tools/i18n/check-new-code-en.mjs w trybie raportu, zakres pełnej historii (--base 9defa84658 --head HEAD --mode warn --json): hits ogółem 25827; hits w zakresie tools/ i dom-harness/ oraz run-k08c: 5663. Raport zapisany w scratchpadzie: /tmp/claude-0/s/978716030049/scratchpad/hjd-gate-before.json.
  - Uwaga metodyczna: ta bramka w trybie raportu nie odtwarza dokładnie listy czerwieni CI (CI liczy tylko linie własnych commitów w zakresie push/PR). Plik:linia z CI nie został więc odtworzony; K1 (lista przed/po) wymaga strażnika w trybie raportu na bazie a108aa25, którego nie zidentyfikowano.
- Pomiar PO: nie wykonano (brak zmian).
- node --test harnessów (K2): nie uruchomiono. Brak node_modules w src-tauri/frontend-v2 (wymagane npm ci w worktree), a dla harnessów dom-harness potrzebne są przebiegi z przeglądarką i mutacje, których dotąd nie zmierzono przed zmianą.
- Cargo: nie uruchamiano; CARGO_TARGET_DIR nie utworzony, nic do usunięcia.
BLOKADY:
1. Zakres GOAL jest o rząd wielkości większy niż jedna runda: ok. 5,6 tys. trafień bramki w samych harnessach i ok. 9,1 tys. polskich linii w tools/ (w tym fixture'y JSON i dane gry, które wg dispatchu zostają z i18n-allow). Jedna runda Operatora na haiku nie da rzetelnego K1 (lista przed/po) i K2 (te same wyniki, mutanty, node --test) dla takiego zakresu.
2. Brak strażnika trybu raportu zgodnego z CI, więc lista plik:linia "czerwieni CI" nie jest odtwarzalna z tego worktree.
3. Środowisko: brak node_modules frontendu, wymagany npm ci w worktree; przebiegi dom-harness wymagają przeglądarki (nie zweryfikowano dostępności).
4. Ryzyko: część literałów w harnessach to porównania z wynikami gry lub z pinami web (K2); zamiana bez przebiegu przed/po mogłaby zmienić wynik testów. Nie podjęto częściowej, niezweryfikowanej zmiany.
RUNDY: 1/10 (zużyte 1; ostatni werdykt: brak; decyzja wymagana przez właściciela, patrz niżej).
NASTĘPNY KROK: DECISION_REQUIRED dla właściciela (do czatu orkiestratora). Proponowane decyzje:
  a) zawęzić GOAL do jednej grupy plików (np. run-k08c-* i k08c-subs/gen-k08c/mutate-k08c/verify-k08c oraz pliki wskazane w czerwieni CI), z podaniem listy plik:linia z CI;
  b) podzielić temat na kolejne tematy po grupach (dom-harness run-*, mutate-*, fixtures, tools/*.json), każdy z własnym pomiarem przed/po;
  c) wskazać, który strażnik trybu raportu na bazie a108aa25 ma służyć do listy K1, albo zaakceptować bramkę check-new-code-en w trybie warn jako pomiar;
  d) wskazać, czy dla tego tematu dozwolone jest npm ci w worktree (registry dostępny przez proxy) i przebiegi przeglądarkowe.
  Po decyzji: kolejna runda Operatora z zawężonym GOAL i tym samym ID.
DEPLOY/PUSH: NIE WYKONANO
