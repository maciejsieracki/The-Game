# R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (audyt tekstów; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1
GOAL: lista rozbieżności tekstów dla gracza z regułami w kodzie; kryterium: >=25 pozycji z cytatem, regułą z kodu i werdyktem.
ZMIANY/COMMIT: kandydat f6ba2c06b; `git merge-base --is-ancestor dc4149b70 f6ba2c06b` = TAK; `git diff --stat dc4149b70 f6ba2c06b` = 2 pliki (10-operator-claude.md, 30-obrona-claude.md), 197 wstawień, tylko w katalogu runu (allowlista OK, zero gra/src, gra/data).
TESTY: civpedia-glod-karencja-tekst-guard-test GREEN 8/0; civpedia-okno-laski-zapis-tekst-guard-test GREEN 10/0. tsc i polish-language-audit/diplo-trust-war-n6: NIE URUCHOMIONO (brak gra/node_modules, esbuild) — audyt bez zmian kodu, więc bramki referencyjne nie mają czego sprawdzać; powód środowiskowy.
BLOKADY: brak blokujących. NIE ZWERYFIKOWANO: R03, R16, R26, R29, R30; pomiar R14 na "Trudny" NIE ZMIERZONO (audyt tekstów).

## Ocena zarzutów Evaluatora (9) i obrony
Własny odczyt kodu na f6ba2c06b potwierdza poprawki obrony:
- 2 (R02): `diplomacy-war-limit.ts` isWarForLimit — rozejm liczy się do limitu; wiki `limit wojen` = 0 trafień. Obrona słuszna.
- 7 (R22): `diplomacy-war-peace-params.json` progZaufaniaWojny = 30. ZGODNE, obrona słuszna.
- 4 (R24): `diplomacy-harder.ts` napieciePenaltyZaTure: floor(tenure/okres)*przyrost, sufit granicaMax; obrona słusznie uznała rozbieżność za brak składnika, nie brak całego tekstu.
- 5 (R19): `diplomacy-zero-trust-params.json` (_opis): Zaufanie 0 przez 5 tur zrywa handel i NAP (nie sojusz, nie wojnę); osobny hamulec wojny 3-7 tur w wiki. Dwa liczniki rozdzielone w propozycji — poprawnie.
- 6 (R14): `newGameFlow.ts:1819-1823` cityStateDifficulty, maksimum "Trudny"; hint nie wspomina wzrostu. Korekta cytatu słuszna.
- 9 (R06): `main.ts:43277-43278` blokada bezwarunkowa vs wiki "zwykle nie jest dostępny" (17-zaawansowane.md) — ROZBIEŻNE, słusznie.
- 1, 3, 8: przyjęte uczciwie (R03 pozostaje NIE ZWERYFIKOWANO; propozycja R28 wycofana).
Zarzutów do NAPRAWY (FAIL) brak: wszystkie przyjęte i naprawione lub oddane z dowodem.

## Kryterium binarne
25 z 30 pozycji rozstrzygniętych z regułą/ścieżką i werdyktem (próg >=25 spełniony, bez zapasu). Uwaga: część werdyktów to BRAK TEKSTU z wynikiem wyszukiwania zamiast dosłownego cytatu (z natury — nie ma czego cytować). Inwentarz tekstów i testy strażnicze wskazane (raport operatora sekcje 1, 5).

## UWAGI-DLA-ORKIESTRATORA
- Raport 10-operator-claude.md zawiera nadal stare, przestarzałe wiersze rundy 1 (R02, R14, R22, R24, R28 itd.); obowiązująca tabela jest w 30-obrona-claude.md sekcja 2 — przy temacie poprawek używać jej.
- Temat poprawek: P1 R08 (zapis przed bitwą vs blokada w ataku AI), R19 (zerwanie umów po 5 turach); P2 R01/R02/R04/R07/R10/R15/R17/R24/R27/R28. Wartości R01/R04 potwierdzić przy publikacji; autosave (R28) ujednolicić po odczycie fsa-autosave.ts.
- Teksty bundla edytować w docs/ i regenerować `node gra/tools/bundle-wiki-for-game.cjs` (nie npm run build).
- R03, R16, R26, R29, R30 zostają NIE ZWERYFIKOWANO — kandydaci do osobnej rundy.

RUNDY: 3/5 (operator, obrona, FC) — ostatni werdykt: PASS-WITH-NOTES
NASTĘPNY KROK: integracja orkiestratora (dokumentacja runu), potem temat poprawek tekstów.
DEPLOY/PUSH: NIE WYKONANO
