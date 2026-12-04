# R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1
GOAL: zmierzyć, czy wybór najsłabszej kwalifikującej się jednostki na garnizon miasta AI osłabia obronę miast AI (wynik do decyzji właściciela).
ZMIANY/COMMIT: kandydat 487df1b36 (baza dc4149b70). `git merge-base --is-ancestor dc4149b70 487df1b36` = TAK. `git diff --stat`: 9 plików, +880, wszystkie w allowliście (gra/tools/ai-garrison-measure-run.cjs, gra/tools/ai-garrison-strength-measure.cjs, runs/<ID>/**); zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza, rust-port. Runner = kopia ai-economy-measure-run.cjs różniąca się 2 liniami (difficulty 'trudny').

TESTY (własne, na 487df1b36, po npm ci --ignore-scripts):
- tsc --noEmit: exit 0 (0 błędów)
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6 pass/0 fail — zgodne z punktami odniesienia.
- Ponowne przeliczenie z surowej tabeli (evidence/garrison-table-s*.json.gz, suma cityMultiOnHex i onHexWeaker): 1337 t21-30 94/124=75,8%, t31-40 143/160=89,4%, t41-50 75/83=90,4%, t51-60 55/58=94,8%; 4242 t21-30 79/120=65,8%, t31-40 113/136=83,1%, t41-47 47/63=74,6%. Zgodne z raportem obrony co do znaku po znaku.
- Nie powtarzałem pomiaru live w Chromium (pełna powtórka = godziny; migawki poza repo w /tmp, nie dostępne): NIE ZMIERZONO przeze mnie; weryfikacja ograniczona do spójności evidence z raportem i kodu narzędzi.

OCENA ZARZUTÓW (bez etykiet ról):
1. Brak próby pomiaru — NAPRAWIONE: pomiar live wykonany, tabela ziarno x tura x właściciel z surowym JSON gz w evidence; kryterium binarne spełnione.
2. Mutacja — ODDALONE w zakresie utraty miast: dispatch dopuszcza NIE ZMIERZONO, gdy hak nie pozwala; brak haka najazdu jest uzasadniony. Wariant „najsilniejsza na heksie" policzony statycznie.
3. Poziomy maksymalne — NAPRAWIONE z uwagami: Trudny (najwyższa opcja) i koszty wysoki (potwierdzone w migawce) ustawione; Trudny niezapisany w migawce (potwierdzenie ścieżką kodu); civ gracza = Rzymianie (hardcode, nie Egipt); suwak puli Pracy nie dotyczy garnizonu i nieustawiony.
4. Decyzja zamiast założenia — NAPRAWIONE: próg ISTOTNE (>=25% miast-tur z >=2 jednostkami w t21-60) zapisany jawnie jako założenie.

UWAGI MERYTORYCZNE:
- Werdykt ISTOTNE dotyczy wyłącznie składu garnizonu i jest w dużej mierze skutkiem samej reguły (przy >=2 jednostkach na heksie reguła z definicji zostawia najsłabszą), więc wysoki odsetek jest oczekiwany, nie odkryciem. Wpływ na utratę miast i przewagę gracza: NIE ZMIERZONO. Do decyzji właściciela nie wystarcza — potrzebny osobny temat (symulacja najazdu).
- Zasięg: ziarno 4242 tylko t1-47 (awarie Chromium przy loadSlot), 1337 t1-60. Sumy po miasto-turach, nie po unikalnych miastach.
- Kolumna „okolica <=3 heksy" to górne ograniczenie (cudze armie), nie wynik.

BLOKADY: brak blokad dla werdyktu; luki: symulacja najazdu, 4242 t48-60, Egipt, suwak Pracy (wszystko NIE ZMIERZONO).
RUNDY: 2/5 (r1 BLOCK, r2 obrona; FC PASS-WITH-NOTES).
NASTĘPNY KROK: integracja orkiestratora (tylko dokumentacja i narzędzia pomiarowe, bez deployu — zmiana nie dotyka gra/src); decyzja właściciela o zamierzoności wg zasad ABC dopiero po ewentualnym pomiarze skutku w walce.
DEPLOY/PUSH: NIE WYKONANO
