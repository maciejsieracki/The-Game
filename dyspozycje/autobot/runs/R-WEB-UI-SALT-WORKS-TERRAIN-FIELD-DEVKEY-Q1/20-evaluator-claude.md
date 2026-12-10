STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SALT-WORKS-TERRAIN-FIELD-DEVKEY-Q1
GOAL: pole „Teren” (i „Warunek”) karty ulepszenia bez kluczy technicznych; żadne pole widoczne graczowi nie ma „(klucz=wartość)”.
ZMIANY/COMMIT: oceniany kandydat 76d736f9b, baza c7e4fc36e. Allowlista OK (git diff --name-only: improvementAdapter.ts, nowy improvement-card-terrain-label-test.cjs, 10-operator-claude.md); terrain-improvements.json niezmieniony; brak osłabionych testów; logika gry nietknięta (zmiana tylko prezentacyjna w adapterze).
TESTY (własne, surowe wyjście):
 - tsc --noEmit: 1 błąd, znany eventViewport.ts:38.
 - improvement-card-terrain-label-test: 51 pass / 0 fail.
 - terrain-names-display-guard 14/0; terrain-names-equivalence 23/0; wiki-rules-text-guard 18 PASS/0 FAIL; resource-zero-mark 19/0; tech-tree 20/0; research 33/0; logic-test 213/213; unit-replace 21/21; combat 6/6.
 - Mutacje: M1 (usunięcie reguły nawiasów) -> 8 FAIL; M2 (usunięcie reguły legacy) -> 2 FAIL; M3 (adapter nie woła sanitizera dla Teren) -> 51 pass / 0 fail (NIEWYKRYTA).
ZARZUTY:
 1. (istotny, nie blokujący) wikiBundle.json (src/data/wikiBundle.json) nadal pokazuje graczowi „złoże soli (Pustynia/Równina — hex.zloze=sol)” w tabeli i opisie Warzelni (3 miejsca). GOAL mówi o „żadne pole wyświetlane graczowi”; dispatch dopuszczał wiki tylko narzędziem bundle-wiki-for-game.cjs. Poza zakresem karty ulepszenia, do osobnego tematu/decyzji orkiestratora.
 2. (test) Mutacja M3: test wyciąga tylko funkcję sanitizeTerrainProse, więc nie dowodzi, że adapter ją woła w wierszach Teren/Warunek; usunięcie wywołania pozostaje zielone. Dowód czerwony->zielony dotyczy funkcji, nie ścieżki renderu.
 3. (proces) Brak tabeli K1 (plik|pole|wartość|renderowane) w raporcie operatora; K5 render na żywo NIE ZMIERZONO (dopuszczone); logic/tech-tree/research/unit-replace/combat Operator nie uruchomił (Evaluator uruchomił: zielone).
 4. (drobne) Sanitizer w warunku soli zostawia „(kanon: złoża soli przy brzegu)” — nie klucz techniczny; zgodne z GOAL, zgłoszone przez operatora.
BLOKADY: brak.
RUNDY: ocena r1/5
NASTĘPNY KROK: Obrona -> Final Control (rozstrzygnięcie zarzutów 1-2).
DEPLOY/PUSH: NIE WYKONANO
