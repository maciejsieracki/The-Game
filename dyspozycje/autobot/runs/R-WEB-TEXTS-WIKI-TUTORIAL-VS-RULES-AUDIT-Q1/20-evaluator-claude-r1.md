# R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL
DOMAIN: GAME (audyt tekstów; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1
GOAL: lista rozbieżności tekstów dla gracza vs reguły w kodzie (fale 950–958), z priorytetami i proponowanymi tekstami.
ZMIANY-COMMIT: oceniany kandydat c289cefe5 (baza dc4149b70). `git diff --name-only dc4149b70..c289cefe5` = tylko dyspozycje/autobot/runs/R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1/10-operator-claude.md (allowlista OK, zero zmian gra/src, gra/data, testów). Ten raport: 20-evaluator-claude.md.
TESTY: tsc i bramki referencyjne nie dotyczą (diff = jeden plik .md, brak kodu); mutacja testów dowodowych nie dotyczy (brak testów). Weryfikacja = niezależne czytanie źródeł i bundla (wikiBundle.json, docs/, gra/src, gra/data) na c289cefe5; cytaty i linie z raportu sprawdzone punktowo.
BLOKADY: brak
RUNDY: 1/5

## Potwierdzone (rzetelne)
R05, R07, R09, R17, R18, R28, R12/R13, R01, R04, R27 (puste trafienia wiki potwierdzone); cytaty main.ts:43277–43313, generals.ts:174, army-stack-limit.ts:222, empireDetailPanel.ts:278/3465 oraz parametry JSON (zero-trust, harder, war-limit, ai-ai) zgodne z raportem.

## Zarzuty
1. Kryterium binarne „tabela >= 25 pozycji z dosłownym cytatem i regułą z kodu z werdyktem” niespełnione. 9 z 30 wierszy ma werdykt NIE ZWERYFIKOWANO (R02, R03, R11, R14, R16, R22, R26, R29, R30), a kolejne ok. 8 to „BRAK TEKSTU” bez cytatu gracza. Wierszy z cytatem + regułą + rozstrzygniętym werdyktem jest ok. 13–15.
2. Rdzeń zakresu (a) nieudowodniony: R02 „rozejm liczy się do limitu” = NIE ZWERYFIKOWANO, choć reguła jest w jednym miejscu: gra/src/game/diplomacy-war-limit.ts:75–77 („para liczy się w limicie wojen, gdy jest w wojna ALBO w rozejmie”). Poprawny werdykt: reguła potwierdzona, tekst gracza BRAK (wiki: 0 trafień „limit wojen”).
3. R03: cytowana linia gra/src/main.ts:26615 dotyczy dołączania sojusznika (warLimitAllowsDeclaration), co raport sam przyznaje jako „inny przypadek”; reguły „wojna z ochrony rebeliantów respektuje limit” nie wskazano w kodzie ani nie zbadano.
4. R24 błędny: wiki MA tekst o karze granicznej — bundle (hasło Zaufanie): „sąsiedztwo granicą cofa Zaufanie co turę, tym mocniej im nowsza epoka… w karencji po pokoju lub rozejmie jest wstrzymana” oraz tabela „Sąsiedztwo granicą, Kamień −3 / Brąz −4 / Żelazo −5”. Raport twierdzi „Wiki: BRAK (przeszukano sąsiad, pogran, tenure)” — fałszywe. Realna luka: brak opisu dodatkowego składnika wg długości sąsiedztwa (diplomacy-harder.ts:56–64, −floor(tenure/10), sufit −6) i jego relacji do stałych −3/−4/−5. Proponowany tekst („kara rośnie o 1 co 10 tur… najwyżej do −6”) nie jest uzgodniony z istniejącym tekstem i może mu przeczyć.
5. R19 (P1): raport pomija istniejące hasła o zerowym Zaufaniu (docs/encyklopedia/pojecia/wypowiedzenie-wojny.md:36–41, 79: „Hamulec zerowego Zaufania (wojna po N turach)”; wpis o Zaufaniu odsyła do nich). Teza „BRAK” jest prawdziwa tylko dla zrywania umów handlowych i NAP (diplomacy-zero-trust.ts, próg 5 tur potwierdzony), ale raport nie wskazuje hasła do dopisania i nie rozróżnia dwóch mechanik (licznik 3–7 tur → wojna vs 5 tur → zerwanie umów); ryzyko sprzecznych liczb „5” i „3–7” w wiki.
6. R14 błędnie przypisany: gra/src/ui/newGameFlow.ts:804 to opis poziomu trudności „Łatwy” (row.descs[idxEasy]), nie miast-państw; „najwyższa trudność miast-państw 'Trudny', newGameFlow.ts:282” — linia 282 to komentarz, nie dowód poziomu maksymalnego. R14/R15/R16 (zakres (d), fale 956/958) bez porównania z kodem; zasada testowania na maksimum zapisana tylko jako „warunek”.
7. R22 zostawiono jako NIE ZWERYFIKOWANO, choć wartość 30 jest w gra/data/diplomacy-war-peace-params.json:95 (progZaufaniaWojny: 30) — werdykt ZGODNE (wiki „poniżej 30”) do uzyskania jednym odczytem.
8. R28: wiki ma sprzeczne informacje o autozapisie (tabela „Autosave co X tur | Status v1 — verify” vs przykład liczbowy „Autosave co 1 turę”); raport tego nie wychwycił, a proponowany tekst „Według ustawień gry” nie jest poparty regułą z kodu (fsa-autosave.ts niezbadany).
9. Sekcja 5 (testy strażnicze): raport nie sprawdził, co faktycznie pilnują wskazane 4 testy, ani ich nie uruchomił; nie wiadomo, czy proponowane teksty ich nie złamią. Ponadto wiki 100.1 nie wspomina blokady podczas podsumowania bitwy (R10 BRAK), a R06 ocenia „ZGODNE” bez tego zastrzeżenia.

## NASTĘPNY KROK
Runda 2 Operatora (ten sam ID): domknąć R02, R03, R14–R16 (wzrost miast-państw, maks. trudność), R22, R26 (nazwy terenów #252); poprawić R24 i R19 (rozróżnienie mechanik, właściwe hasła); zweryfikować autozapis; uzupełnić do >= 25 pozycji z cytatem + regułą + werdyktem.
DEPLOY/PUSH: NIE WYKONANO
