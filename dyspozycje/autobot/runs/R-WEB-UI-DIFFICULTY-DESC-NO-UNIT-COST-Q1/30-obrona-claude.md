# R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1 — obrona Operatora (runda 1, odpowiedź na zarzuty Evaluatora 266ffb951)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (teksty UI opisu trudności; zero zmian logiki)
TEMAT: R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1
GOAL: opisy trudności w kreatorze nie wymieniają kosztu jednostek; mnożniki budynków i badań zachowane wg kodu.
BAZA: 24f3bdaed (kandydat); origin/main 032cc1cc5.

## Weryfikacja decyzji (kod)
Kod potwierdza decyzję właściciela (2026-11-19): gra/src/game/production.ts `unitMoneyCost` (ok. l. 682–686) ignoruje trudność
("Trudnosc NIE wplywa na koszt jednostek"). Trudność mnoży budynki i badania (gra/src/game/difficulty-cost.ts).
Brak konfliktu, więc DECISION_REQUIRED nie zachodzi; wykonano GOAL (2).

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ (poprawiono). gra/src/ui/newGameFlow.ts l. 808 (Łatwy) i l. 816 (Trudny), `applyDifficultyTooltipContent`:
   usunięto „/jednostki”. Teraz: „×1 (AI/miasta-państwa ×2 za budynki/badania)” oraz „×2 za budynki/badania”.
   Mój wcześniejszy raport (10-operator-claude.md) błędnie twierdził, że poza ui-params.json nie ma kopii. To był błąd.
2. PRZYJMUJĘ (poprawiono strażnik i kotwicę):
   - gra/tools/difficulty-desc-no-unit-cost-test.cjs: dodano sprawdzenie tekstów tooltipów w newGameFlow.ts
     (funkcja applyDifficultyTooltipContent: 3 przypisania row.descs; literały tekstu bez „jednost”; budynki i badania poza „Symetryczne”).
   - gra/tools/menu-trudnosc-tooltip-real-render-test.cjs: kotwice EXPECTED zawężone do „za budynki/badania” (Łatwy i Trudny),
     tak że tekst z „jednostkami” nie przechodzi kotwicy. Test renderu (Playwright) NIE_ZMIERZONO, bo brak Playwright w sesji.
3. PRZYJMUJĘ (poprawiono komentarze, bez logiki): gra/src/game/difficulty-cost.ts l. 3 i l. 10. Usunięto „jednostki” i dopisano odniesienie do production.ts unitMoneyCost.

Poza allowlistą dispatchu zmieniono newGameFlow.ts (tooltip = zarzut 1, GOAL 2 „tooltipy kreatora”) oraz difficulty-cost.ts (komentarze = zarzut 3).

## Przegląd kopii (grep w gra/, dyspozycje/)
- gra/data/ui-params.json l. 93/95: już bez „jednostek” (zmiana w kandydacie 24f3bdaed). OK.
- gra/src/ui/newGameFlow.ts l. 808/816: POPRAWIONE w tej rundzie.
- gra/src/game/difficulty-cost.ts: komentarze POPRAWIONE.
- gra/tools/menu-trudnosc-tooltip-real-render-test.cjs: kotwice POPRAWIONE.
- wiki/poradnik/encyklopedia/wikiBundle.json: brak tekstu „×2 … jednostki” o trudności (grep bez trafień). Nie zmieniano.
- dyspozycje (poza tym runem) i artefakty Gra-ROBOCZA.html / Gra-FINALNA.html zawierają stary tekst. Artefakty zbudowane są poza allowlistą i NIE zmieniano ich tą rundą; odświeżą się przy następnym buildzie.

## Testy (dane z surowego wyjścia)
- node gra/tools/difficulty-desc-no-unit-cost-test.cjs (zielony, po poprawce): `WYNIK: 14 ok, 0 FAIL`, exit 0.
- Mutacja (newGameFlow.ts z 24f3bdaed, czyli sprzed poprawki): `WYNIK: 12 ok, 2 FAIL`, FAIL „tooltip kreatora 0” i „2” (wymieniają „jednostki”). Strażnik wykrywa zarzut 1.
- node gra/tools/wiki-rules-text-guard-test.cjs: `GREEN: wiki-rules-text-guard-test: 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL`.
- node --check obu zmienionych skryptów .cjs: OK.
- git diff --check: bez błędów.
- NIE_ZMIERZONO: tsc --noEmit (brak node_modules/tsc w worktree; npm ci nie uruchamiano, a zmiany to literały stringów i komentarze); logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, testy kreatora na żywo i render (Playwright). Zmiany nie dotykają logiki, więc wpływ na te testy zakładam jako zerowy (założenie, nie pomiar).
- Uwaga: komentarz w difficulty-desc-no-unit-cost-test.cjs odwołuje się do unit-cost-difficulty-removed-test.cjs, którego nie ma w gra/tools (node zwraca błąd przy uruchomieniu). Nie zmieniano odwołania; do wyjaśnienia przez orkiestratora.

## Zakres zmian (allowlista + wyjątki opisane wyżej)
- gra/src/ui/newGameFlow.ts (2 linie tekstu)
- gra/src/game/difficulty-cost.ts (komentarze)
- gra/tools/difficulty-desc-no-unit-cost-test.cjs (rozszerzenie strażnika)
- gra/tools/menu-trudnosc-tooltip-real-render-test.cjs (kotwice)
- dyspozycje/autobot/runs/R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1/30-obrona-claude.md (ten raport)

## Wartości mnożników (z kodu, bez zmian)
Łatwy: gracz ×1, AI/miasta-państwa ×2 za budynki i badania. Trudny: gracz ×2 za budynki i badania, AI ×1 (difficulty-cost.ts).

RUNDY: 1/5 (obrona)
NASTĘPNY KROK: Evaluator (runda 2) weryfikuje commit i strażnik; FC po PASS.
DEPLOY/PUSH: NIE WYKONANO
