# R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL
DOMAIN: GAME (teksty dla gracza)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: niezależna ocena kandydata ddcbf5391fc7b03aff140d5ed994e5ac237f48ff (baza f6ba2c06b0731bad03494814077c2c5c17ae175f): zgodność poprawionych tekstów z kodem, bramki, allowlista.
ZMIANY/COMMIT: ten raport (tylko plik 20-evaluator-claude.md); kandydat oceniany bez zmian.
TESTY (własne, surowe wyniki, w worktree na ddcbf5391f):
- allowlista: 7 plików (10-walka.md, 12-dyplomacja.md, 17-zaawansowane.md, encyklopedia/pojecia/zaufanie.md, gra/src/data/wikiBundle.json, gra/tools/wiki-rules-text-guard-test.cjs, runs/.../10-operator-claude.md) — wszystkie w allowliście; zero zmian gra/src poza wikiBundle.json; git diff --check czysto.
- wiki-rules-text-guard-test: kandydat GREEN (17 fraz PASS, 2 zakazane nieobecne, 0 FAIL); na bundlu bazy f6ba2c06b RED (19 FAIL) -> czerwony przed / zielony po potwierdzone.
- własna mutacja (usunięcie „umowę handlową** i **pakt o nieagresji**” oraz „po **3–7** turach” z bundla kandydata): RED, 2 FAIL (dokładnie te dwie frazy).
- regeneracja bundla: node tools/bundle-wiki-for-game.cjs na kandydacie -> git status czysty (bundle spójny ze źródłami).
- tsc --noEmit: exit 0.
- civpedia-glod-karencja-tekst-guard-test 8 PASS/0 FAIL; civpedia-okno-laski-zapis-tekst-guard-test 10 PASS/0 FAIL; diplo-trust-war-n6-cleanup-test 17 pass/0 fail; polish-language-audit-q1-guard-test 7623 ok/0 fail oraz (runda 2, UI) 5456 ok/0 fail.
- bramki referencyjne: logic-test 213/213; tech-tree-test 20 pass/0 fail; research-test 33/33 ALL GREEN; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass/0 fail.
- Pomiary w grze: nie dotyczy (zmiana tekstowa; zasada maksymalnego poziomu bez zastosowania).
- Zweryfikowane z kodu jako ZGODNE: R08/R07 (main.ts:43302-43305 komunikat i warunek aiTurnAwaitingBattle||aiCmdResume), R10 (main.ts:43277-43281), R19 (diplomacy-zero-trust-params.json: próg 5, aktywna; diplomacy-zero-trust.ts:103 handel+NAP, sojusz/pokój nietknięte; 3–7 tur wg wypowiedzenie-wojny.md:70), R01/R02 (diplomacy-war-limit-params.json 1/1; isWarForLimit liczy rozejm), R17 (generals.ts:175-194, teksty co do znaku), R24 (diplomacy-harder.ts napieciePenaltyZaTure/karaGranicaZNapieciem, params 10/1/6; karencja), R15 (population-growth-v85.ts growthCivMapForSameTypeRivals), R27 domyślnie wyłączona i klawisz nic nie robi gdy wyłączona (fog-reveal-key-f.ts), R28 autozapis domyślnie 1 tura, rotacja 10 (main.ts:43439-43444, 43404).
BLOKADY: brak.
RUNDY: 1/5

## ZARZUTY (numerowane)

1. docs/PORADNIK-GRACZA/10-walka.md:416 — nowy nagłówek „## 61. Generał i pełne pole stolicy” DUPLIKUJE numer istniejącego „## 61. Macierz typów i countery” (10-walka.md:195); ostatni istniejący numer to „## 65. Powrót z bitwy” (:358). Dowód: grep '^## ' pokazuje 61 (l.195), 62, 63, 64, 65, potem 61 (l.416). Odsyłacze „§61” w poradniku/wiki stają się niejednoznaczne. Poprawka: następny wolny numer (§66) albo dopisek do §65.
2. docs/PORADNIK-GRACZA/17-zaawansowane.md §100.5 — „W zaawansowanych opcjach nowej gry jest opcja ‘Odkrywanie mapy klawiszem F (tryb testowy)’” jest NIEZGODNE z kodem: opcja fog_reveal_key_f jest w GŁÓWNEJ siatce kroku 4 (gra/src/ui/newGameFlow.ts:2157, w renderSettingRows), a nie w oknie „Zaawansowane opcje” (advancedSettingRows, newGameFlow.ts:1855+, nie zawiera tego klucza; komentarz :2025). Etykieta zgodna (data/ui-params.json:318). Operator nie opisał tej rozbieżności. Poprawka: „W ustawieniach nowej gry (krok z opcjami świata)”.
3. docs/PORADNIK-GRACZA/12-dyplomacja.md §81.2 „Limit sojuszy: komputer może mieć najwyżej 2 sojusze z innymi komputerami naraz” — niedokładne wobec kodu: liczenie limitu obejmuje także sojusze z GRACZEM (gra/src/game/ai-ai-alliance-limit.ts:11-12 i :46-56; main.ts:26187 liczoneStrony = {ME()} ∪ AI; gracz sam limitem nie jest ograniczany). Tekst sugeruje, że sojusz z graczem się nie liczy. Poprawka (np.): „komputer może mieć naraz najwyżej 2 sojusze (z komputerami lub z tobą); limit dotyczy komputera, nie ciebie”. Severity: niska, ale jest to dokładnie pozycja R04 oznaczona w dispatchu „do potwierdzenia z kodu”.

UWAGI-DLA-ORKIESTRATORA (nie zarzuty):
- Pozycje R03/R16/R26/R29/R30 pozostały NIE ZWERYFIKOWANE przez Operatora (dispatch pkt 4 dopuszcza adnotację); nie sprawdzałem ich ponownie.
- Hinty UI miast-państw (newGameFlow.ts:804, 1821-1822; część R14) poza allowlistą — poprawny wybór, kandydat na osobny temat.
- Tekst o 5 turach zerowego zaufania opisuje stan main; licznik nie jest zapisywany (Q58 w toku) — poprawnie nie opisano tego jako zasady.

NASTĘPNY KROK: runda 2 Operatora naprawia zarzuty 1–3 (wyłącznie teksty + regeneracja bundla + ewentualne dopisanie fraz do strażnika), ponowne bramki.
DEPLOY/PUSH: NIE WYKONANO
