# R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tekst UI; zero zmian logiki)
TEMAT: R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1
GOAL: niezależna ocena kandydata c9b06c10a (baza bcb2d7c11de73f4c71acf5687d45c4c796962d78)
ZMIANY-COMMIT: Evaluator nie zmienia kodu; ten raport.

## Allowlista
`git diff --name-only bcb2d7c11..c9b06c10a`: runs/.../10-operator-claude.md, gra/src/ui/newGameFlow.ts, gra/tools/wiki-rules-text-guard-test.cjs. Wszystko w allowliście. Diff newGameFlow.ts = jeden string (hint cityStateDifficulty); brak zmian logiki, brak osłabionych testów (strażnik tylko rozszerzony).

## Bramki (odtworzone samodzielnie na c9b06c10a, npm ci --ignore-scripts)
tsc exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; civpedia-glod-karencja 8/0; civpedia-okno-laski-zapis 10/0; polish-language-audit-q1-guard UI 5456/0 i 7623/0; diplo-trust-war-n6 17/0; wiki-rules-text-guard GREEN 17+2, 0 FAIL.

## Mutacja
Podmiana frazy w newGameFlow.ts na „rośnie jak inne" -> strażnik: `RED: 1 FAIL: UI newGameFlow.ts zawiera (R14 ...)`. Po przywróceniu plik bez zmian (git status czysty).

## Weryfikacja treści
R14: reguła w population-growth-v85.ts:157-180 (growthCivMapForSameTypeRivals) i poradnik 12-dyplomacja.md:84 zgodne z nowym stringiem. Operator słusznie odstąpił od opisu z dispatchu („niezależnie od cywilizacji gracza"), bo kod zależy od zgodności cywilizacji. R03/R26/R29/R30 werdykty zgodne z odczytem kodu (main.ts triggerRebelProtectionWarConsequence; blokada zapisu).

## Zarzuty
1. R16 ROZBIEŻNE, nienaprawione mimo możliwości: docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344 („Wzrost miast nadal idzie z lokalnego bufora, nie z magazynu państwa") jest w allowliście (docs/PORADNIK-GRACZA/**), a kod ma składnik growthPctDelta = missing.length * CITIZEN_UPKEEP_GROWTH_PCT_PER_MISSING (citizen-resource-upkeep.ts:257) liczony z magazynu centralnego. Dispatch pkt 2 wymagał poprawy tekstów ROZBIEŻNYCH w poradniku + frazy w strażniku + bundle; operator uznał całość za „poza allowlistą" tylko przez empireDetailPanel.ts, pomijając poradnik. Kryterium dla R16 (część poradnikowa) niespełnione.
2. Hint R14 mówi tylko o „wzroście ludności", a poradnik 12-dyplomacja.md:84 i kod obejmują też limit ludności; drobna niepełność (nota).
3. newGameFlow.ts:804 (opis trudności Łatwy: „AI/miasta-państwa ×2 ... AI ×2 wolniej") nie zweryfikowano względem reguły wzrostu miast-państw, mimo że dispatch wskazywał tę linię; operator tylko odnotował w UWAGACH (nota).
4. R14 na Trudnym: NIE ZMIERZONO (dopuszczone przez dispatch, z powodem) (nota).
5. R29 „zwykle" w 17-zaawansowane.md:14 pozostawione; kosmetyka (nota).

## TESTY
Jak wyżej (surowe wyjścia z własnego przebiegu).
BLOKADY: brak. RUNDY: 1/5. NASTĘPNY KROK: Obrona, potem Final Control; zarzut 1 do rozstrzygnięcia (poprawka poradnika albo jawne odłożenie).
DEPLOY/PUSH: NIE WYKONANO
