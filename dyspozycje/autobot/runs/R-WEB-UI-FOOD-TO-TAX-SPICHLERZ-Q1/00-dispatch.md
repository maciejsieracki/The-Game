STATUS: IN_PROGRESS
DOMAIN: GAME
TEMAT: R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1
GOAL: Przenieść formularz ręcznej zamiany Żywności na Podatek z sekcji Praca do sekcji Spichlerz. Formularz zamiany Pracy na Podatek pozostaje w Pracy. Zachować bramkę Targowiska, kurs, podgląd, potwierdzenie i submit dla aktywnego właściciela, aktualizację zapasu/limitu/podglądu po submit oraz istniejące hooki silnika.
BAZA: origin/main `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`; gałąź operatora `codex/food-tax-granary`.
ALLOWLISTA: `gra/src/ui/empireDetailPanel.ts`, `gra/tools/food-to-tax-conversion-test.cjs`, `dyspozycje/autobot/runs/R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1/**`.
KRYTERIA: 1) sekcja Praca renderuje tylko formularz pracy; 2) sekcja Spichlerz renderuje formularz Żywności; 3) Targowisko/kurs/zapas/podgląd/submit/odświeżenie pozostają; 4) focused regression i typecheck przechodzą.
OGRANICZENIA: Bez zmian silnika i stawek; bez integracji ani deployu. Weryfikacja Chromium wymaga koordynacji z orkiestratorem ze względu na obciążenie i limit miejsca.
