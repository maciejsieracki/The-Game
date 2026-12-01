# R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1 — Final Control

STATUS: PASS-WITH-NOTES  
ROLE: independent Final Control (`gpt-6-luna / high`)  
ROUND: 1/5  
CANDIDATE: `37c0ad089c31b62ed4c32345d99fac4d245755ed` (`codex/pop-growth-civ-era-balance`)  
BASE: `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc` (`origin/main`, latest remote readback at 2026-12-01)

## Werdykt

Zatwierdzona macierz wzrostu i osobny bonus trudności dla gracza są zgodne z decyzją właściciela oraz dispatch. Nie stwierdzam zarzutu wymagającego naprawy ani decyzji właściciela. Praca kwalifikuje się do niezależnego przeglądu integracyjnego. Ten raport nie integruje zmian, nie wystawia `READY_FOR_DEPLOY` i nie twierdzi, że wydanie zostało opublikowane.

Evaluator nie przekazał ponumerowanych zarzutów, więc nie było odpowiedzi Obrony ani pozycji do rozstrzygnięcia per zarzut. Przeprowadziłem kontrolę bezpośrednio na diffie i wytworze kandydata.

## Kontrola Final Control (§16b)

1. **Dispatch i GOAL:** `00-dispatch.md` istnieje, ID jest spójne; wymagania odpowiadają decyzji właściciela: wszystkie 15 cywilizacji +1/+2/+3 p.p. według epoki, z Egiptem/Chinami/Harappą/Sumerem +2/+3/+4 p.p.; osobno premia graczowi Łatwa/Normalna/Trudna +2/+1/0 p.p.; AI bez premii trudności; limity i bramka nakarmienia bez zmian.
2. **Tożsamość i runda:** Operator, Evaluator i ten raport odnoszą się do `R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1`, runda 1. Odczyt zdalny potwierdził, że branch kandydata wskazuje `37c0ad089`; zdalny `main` nadal wskazuje `9c67e2e70`.
3. **Zarzuty/obrona:** Evaluator nie zarejestrował ponumerowanych zarzutów. Brak Obrony jest więc prawidłowy; nie ma otwartej pozycji wymagającej werdyktu `NAPRAW`, `ODDAL` lub `DO DECYZJI CZŁOWIEKA`.
4. **Uwagi i gotowość:** Uwagi Evaluatora o końcowych spacjach po liniach nagłówków Markdown nie wskazują na problem z GOAL, zakresem, działaniem ani dowodami; są użyte jako twarde podziały wierszy Markdown. Ręcznego podglądu panelu w przeglądarce nie wykonano. Automatyczne bramki potwierdzają ścieżkę prognozy i panelu; ta kontrola nie przedstawia zrzutu ani nie twierdzi, że odbył się live readback UI.
5. **Licznik rund:** Operator, Evaluator i Final Control są w rundzie 1; brak resetu licznika.
6. **Rejestr:** Wpis uzupełniono o wynik FC i stan kandydata; status nie oznacza jeszcze integracji ani publikacji.
7. **Węzły:** Temat nie jest podzielony na węzły; kryterium najsłabszego węzła nie dotyczy.
8. **Agregat:** Brak `NAPRAW` i `DO DECYZJI CZŁOWIEKA`; agregat per-zarzut nie blokuje. Werdykt końcowy `PASS-WITH-NOTES` uwzględnia brak ręcznego odczytu wizualnego.

## Niezależna kontrola zakresu

Diff względem bazy zawiera wyłącznie zatwierdzoną decyzję, wpis rejestru i ślad tego runu oraz wdrożenie premii cywilizacja/epoka i ludzkiej premii trudności wraz z odpowiednimi testami. Nie znalazłem niezwiązanej zmiany ani naruszenia zakresu. Zmiana nie dodaje nowego trwałego pola zapisu. Przegląd diffu nie ujawnił danych sekretów. Wyzerowanie dawnych wartości `lud_wzrost_proc` i etykieta pola jako prezentacyjnego usuwają stare działanie gameplayowe wymagane przez GOAL; nie zmieniają capu ani progu nakarmienia.

Kontrole domenowe obejmują dodatnie i neutralne bonusy, trzy epoki, 15 profili, wszystkie trudności, AI vs. człowiek i hotseat, nieujętych właścicieli oraz miasto nienakarmione. Testy regresji obejmują utrzymanie istniejącego capu.

## Weryfikacja uruchomiona niezależnie

Wszystkie bramki uruchomiłem na kandydacie `37c0ad089` w jego checkoutcie `gra/`:

- `node tools/civ-matrix-difficulty-test.cjs` — **66 PASS, 0 FAIL**.
- `node tools/population-growth-v85-bonus-test.cjs` — **71 PASS, 0 FAIL**.
- `node tools/pr141-population-behavior-test.cjs` — **20 PASS, 0 FAIL**.
- `node tools/pr141-population-main-happiness-hookup-test.cjs` — **7 PASS, 0 FAIL**.
- `node tools/population-civ-matrix-wiring-test.cjs` — **122 PASS, 0 FAIL**.
- `node tools/civ-matrix-semantic-labels-test.cjs` — **489 PASS, 0 FAIL**.
- `npx tsc --noEmit -p tsconfig.json` — **exit 0**.
- `git diff --check origin/main...HEAD` — zgłasza wyłącznie końcowe spacje w nagłówkach Markdown decyzji i raportów; runtime diff jest czysty. Nie zmienia to zachowania. `git ls-remote` potwierdził SHA zdalnego `main` oraz kandydata podane powyżej.

## Granica etapu

Pozostaje osobny przegląd integracji przez orkiestratora. Nie wykonano merge do `main`, publikacji ROBOCZEJ, pushu wydania ani wizualnego readbacku w grze/przeglądarce. Po integracji należy ponownie odczytać SHA `main`, uruchomione artefakty i wymagane bramki wydania.
