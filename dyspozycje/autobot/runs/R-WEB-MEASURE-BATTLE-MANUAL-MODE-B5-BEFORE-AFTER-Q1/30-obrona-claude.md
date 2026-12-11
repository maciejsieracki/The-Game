# RUNDA 4 (Operator SONNET 5.5 w obronie, odpowiedź na zarzuty Evaluatora r3 z commita e6bbbbe8c; kandydat f12ffbf9c) — 2026-12-11
STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: odpowiedzieć na 5 zarzutów Evaluatora r3; zmierzyć bazę 1a571aee1 w trybie ręcznym na poziomie maksymalnym (zarzut 2); przeliczyć tabelę K4 z surowych JSON (zarzut 5).
ZMIANY/COMMIT: pomiary/bm3-run.sh (BM_ENTRY zamiast nadpisywania bm3-entry.ts), pomiary/bm3-step{A2,A3,E,E2,F}.sh (export BM_ENTRY), pomiary/bm4-base-manual.sh (nowy), pomiary/recheck-k4.py (nowy), dowody/r4-base-manual-attack-shim0.json (nowy), K1-harness.md (korekta opisu poziomu), ten raport. gra/ bez zmian. Kopie /home/user/vb-manr4-{base,cand} poza repo (usunięte po pracy).
POZIOM MAKSYMALNY (r4): suwak prędkości indeks 9 (512×), trudność walki obu stron ×1,05 symetrycznie (BM_DIFF=1.05), cap 30 tur. Każdy rekord ma pola `diff` i `speedIdx`. Inne poziomy nie mierzone.

## Odpowiedź na zarzuty Evaluatora r3
1. PRZYJMUJĘ (sformułowanie), warunek mechanizmu potwierdzony kodem. Zarzut ma rację, że rozstrzygnięcie „BŁĄD GRY” dotyczy sceny bez grup. Sprawdzenie stanu domyślnego w kodzie: (a) grupa tworzona w fazie rozstawiania dostaje `_setGroupDoctrine(gid,'steady')` → `autoPlay=true` (battleScene.ts:19175–19186, 21187–21189); (b) grupa tworzona w bitwie (`_groupSelected`, l.21189–21193) dostaje `autoPlay=true`, o ile doktryna nie jest `manual`; (c) jednostka bez grupy → `_isUnitDoctrineAuto` = true (l.18932–18941). Wyjątek (`_fullMoveRuleActive` l.9511 przestaje działać) zachodzi WYŁĄCZNIE gdy gracz sam ustawi doktrynę grupy na `manual` (panel grupy, l.19511–19516). W stanie domyślnym warunek błędu ZACHODZI. Zmierzone: tylko w scenie (grupa bez doktryny). NIE ZMIERZONO w UI na żywo z grupą domyślną. Sformułowanie w raporcie zmienione z „BŁĄD GRY” na „błąd trybu ręcznego potwierdzony w scenie; w stanie domyślnym grupy warunek zachodzi (kod); UI NIE ZMIERZONO”.
2. PRZYJMUJĘ i ZROBIONE. Baza 1a571aee1 w trybie ręcznym, rozkaz attack, produkcja (shim=0), poziom maksymalny, 6 ziaren × 2 składy = 12 bitew, 0 błędów strony, 0 timeoutów (`dowody/r4-base-manual-attack-shim0.json`, `pomiary/bm4-base-manual.sh`). Porównanie ze zmierzonymi wariantami (średnie na bitwę, tabela K4 r3 i przeliczenie z JSON):
   | wariant (tryb ręczny, attack, max) | lustro A/O/L | mieszana A/O/L | ciosy gracza (lustro / mieszana) | zabici przez gracza (lustro / mieszana) |
   |---|---|---|---|---|
   | baza 1a571aee1 (R4) | 3/0/3 | 1/0/5 | 137 / 136 | 3,5 / 1,7 |
   | B7 bez B5 ebfb05805 (r3) | 0/5/1 | 0/6/0 | 44 / 34 | 0,0 / 0,0 |
   | B7+B5 ce03de1b3 (r3) | 0/5/1 | 0/6/0 | 44 / 34 | 0,0 / 0,0 |
   | kandydat ed46 z MUTACJĄ nofmr (r3, NIE w repo) | 3/1/2 | 2/2/2 | 131 / 147 | 3,5 / 4,2 |
   Wniosek: ręczna bitwa na bazie kończy się częściej wygraną gracza (4 z 12), a na wariantach B7 gracz nie wygrywa żadnej (0 z 12). Mutacja nofmr przywraca wyniki zbliżone do bazy. Pozostała różnica baza↔mutacja (np. obrona wygrywa 3 z 12 w mutacji, 0 w bazie) NIE ROZSTRZYGNIĘTA; zmiany B2–B4 są w wariancie B7 i nie są wydzielone osobno.
   Ważne ograniczenie: ślad ONE_STRIKE (rozkaz ataku połykany) zmierzono na kandydacie (r3: 46/46 wywołań). Na bazie kod warunku jest ten sam (`_fullMoveRuleActive` 9329–9334, `_doAttack` 9315–9318, `_manualOrderStrike` 19412–19415 vs kandydat 19786), a mimo to gracz na bazie zadaje ciosy (65–203 na bitwę). Dlaczego ścieżka na bazie nie połyka ciosu: NIE ZMIERZONO. Stąd „błąd istnieje już w bazie” NIE JEST udowodnione.
3. PRZYJMUJĘ i NAPRAWIONE. K1-harness.md: zdanie „trudność NIE ustawiana” dotyczy tylko harnessu r1/r2 (`bm`); r3 i r4 (`bm3`, `bm4`) ustawiają `BM_DIFF=1.05` (pole `diff` w każdym rekordzie). Sekcja „Poziom maksymalny” przepisana z rozróżnieniem wersji harnessu.
4. PRZYJMUJĘ i NAPRAWIONE. `bm3-run.sh` przyjmuje wejście przez `BM_ENTRY` (domyślnie `bm3-entry.ts`) i kopiuje je do `tools/bm3-entry.ts`; źródło w `pomiary/` NIE jest nadpisywane. `bm3-stepA2/A3/E/E2/F.sh` używają `export BM_ENTRY=...` zamiast `cp ... bm3-entry.ts`. Zastrzeżenie: `bm3-stepA.sh` (r3, A: move, ziarna 1–2, plain/nofmr) nie ustawiał wejścia; użyty był plik w `pomiary/bm3-entry.ts` w chwili uruchomienia (zacommitowany `bm3-entry.ts` = `bm3b-entry.ts` bajt w bajt; które wejście było w pliku w chwili A — NIE ZMIERZONO, bo log nie zapisywał nazwy). Dane A (plain 21 ciosów gracza) zgadzają się z odtworzeniem Evaluatora (bm3c), co sugeruje, że wejście to bm3c/bm3b, ale nie jest to dowiedzione.
5. PRZYJMUJĘ i SPRAWDZONO: `pomiary/recheck-k4.py` przelicza tabelę K4 WYŁĄCZNIE z surowych JSON w `dowody/` (zero symulacji). Wynik zgodny z tabelą r3 we wszystkich wierszach po użyciu pola `result.winner` (silnik) do klasyfikacji A/O/L. Pierwsza wersja skryptu klasyfikowała po liczbie żywych i dała błędne A/O/L (AUTO kandydat ziarno 4 ma `winner=obronca` przy 3 żywych atakujących i 3 obrońcach) — poprawiono. Ujawnione: pole `endHp.alive` liczy też jednostki rozbite, ale żyjące, więc kolumna „żywi” znaczy „nie-martwi”, nie „walczący”. Ponowne przebiegi przeglądarki dla mutacji nofmr na ziarnach 2–6 NIE wykonano (zarzut dotyczył przeliczenia, nie reprodukcji; dane istnieją w JSON).

## Stan dowodów po rundzie 4
- `pomiary/recheck-k4.py` (uruchomienie: `python3 -I pomiary/recheck-k4.py`) — wszystkie wiersze K4 z JSON.
- `dowody/r4-base-manual-attack-shim0.json` — 12 bitew bazy w trybie ręcznym (max).
- Poprzednie pliki dowodów r3 bez zmian.

## WNIOSEK (język gry, r4)
- Bitwa ręczna na bazie (12 bitew, poziom max): gracz wygrywa 4, limit tur 8, obrońca 0; gracz zabija średnio 3,5 jednostek w lustrze i 1,7 w mieszanej.
- Na wariancie B7 (z i bez B5 identycznie w produkcji): gracz wygrywa 0 z 12, obrońca 11 z 12, gracz nie zabija nikogo. To jest REGRES względem bazy w trybie ręcznym i to właśnie zobaczy gracz.
- Mutacja nofmr (NIE w repo) przywraca większość wygranych gracza (5 z 12). Czyli główna część regresu zgadza się z mechanizmem połykania ciosu, ale nie wszystko i nie jest to poprawka.
- Efekt samego B5: zmierzony w r3 (ebfb vs ce03de1b3) — brak różnicy w lustrze, różnica długości bitwy w mieszanej. Nie zmieniono.
- Czy komputer dubluje ruchy gracza: w r3 śladem nie zaobserwowano; NIE ZMIERZONO ponownie w r4.
- Balans „obrońca wygrywa 9/10” z r2 jest w trybie ręcznym NIEWIARYGODNY: wynika z wariantów z połykaniem ciosu. Do ponownego oceny po poprawce.

## BLOKADY / NIE ZMIERZONO (r4)
- Ślad połykania ciosu na bazie (dlaczego na bazie ciosy gracza są) — NIE ZMIERZONO.
- Wersja wdrożona na ROBOCZEJ i UI z grupą domyślną — NIE ZMIERZONO.
- Pozostałe ziarna mutacji nofmr w przeglądarce — NIE PONOWIONO (dane z r3 JSON).
- Baza vs kandydat ed46 plain attack 6×2 — NIE ZMIERZONO (kandydat ed46 mierzony tylko na ziarnach 1–2 i w mutacji).
- Poziom maksymalny poza indeksem 9 i ×1,05: NIE ZMIERZONO.

## UWAGI-DLA-ORKIESTRATORA (r4)
- Temat naprawczy połykania ciosu (ONE_STRIKE przy rozkazie ataku) nadal wart założenia, ale z zastrzeżeniem: dowód na kandydacie; na bazie mechanizm nie jest zrozumiany. Pierwszy krok tematu: zlokalizować, czemu na bazie ciosy są.
- Wynik r2 („obrona wygrywa 9/10”) i wnioski balansowe z r1–r3 traktować jako nieważne do poprawki.

RUNDY: 4/5 (Operator SONNET 5.5; uzasadnienie: trzy nieudane rundy poprzednie; Haiku odkładał zakres).
NASTĘPNY KROK: Evaluator → Final Control (ten sam ID, czubek = commit tej rundy).
DEPLOY/PUSH: NIE WYKONANO

---

# HISTORIA — runda 2 i 3 (wcześniejsze raporty obrony)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak zmiana bitwy ręcznej między bazą 1a571aee1 a kandydatem ed46bfefe zmienia przebieg bitwy ręcznej przy tym samym skrypcie rozkazów gracza (tury, rozkazy, wynik, straty, zachowanie komputera). GOAL NIE OSIĄGNIĘTY w pełni: brak kopii "baza + tylko B5" i brak pomiaru AUTO; wynik nie wyodrębnia efektu B5 (patrz BLOKADY).
ZMIANY/COMMIT: pliki w allowliście dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/ (pomiary/bm-analyze.cjs, pomiary/bm-entry.ts, pomiary/bm-measure.cjs, dowody/k4-tabela.md, 30-obrona-claude.md). Baza rundy 2: 10961f7fe. Commit: patrz pole sha. Zmian w gra/ brak.

## Odpowiedź na zarzuty Evaluatora

1. PRZYJMUJĘ. Nagłówek tabeli był odwrócony. Poprawiony w bm-analyze.cjs (kolejność: ATAKUJĄCY / OBRONCA / LIMIT) i w dowody/k4-tabela.md. Odczyt: cand lustro move/attack = 0 wygranych atakującego / 5 obrońcy / 1 limit; cand mieszana = 0 / 6 / 0.
2. PRZYJMUJĘ. Harness nie zapisuje HP ani obrażeń, więc "ciosy" to liczba wywołań _doAttack (plus _doMeleeAttack/_doRangedAttack w zagnieżdżeniu), a nie trafienia. Etykiety zmienione na "wywołania ataku ... NIE trafienia ani obrażenia". Wniosek "komputer gra ostrzej" WYCOFANY. Metryk HP/obrażeń/zabitych nie dodano: BLOKADA (wymaga instrumentacji HP i nowego przebiegu).
3. PRZYJMUJĘ jako obserwację, przyczyna NIE ZMIERZONO. Dane z dowody/cand-shim0.json: na kandydacie obrońca ma pełny stan w ostatniej rundzie w 24 z 24 przebiegów (lustro 6/6, mieszana 10/10), mimo 36-78 wywołań ataku gracza. Na bazie (base-shim1 i base-shim0) obrońca traci jednostki w każdym scenariuszu (zakresy w k4-tabela.md). Wniosek: na kandydacie ciosy gracza wydają się nie zabijać obrońców. To może być błąd gry (kandydat KANDYDAT-BŁĄD-GRY do weryfikacji na żywo lub w osobnym harnessie z HP) albo artefakt harnessu. NIE ROZSTRZYGNIĘTE. Nie wnioskuję, że obrona ma przewagę ani że komputer grę "ostrzej" - wniosek o przewadze obrony z rundy 1 wycofany.
4. PRZYJMUJĘ jako obserwację. W lustrze (scenariusz 1, 6 ziaren) przebiegi move i attack na kandydacie są identyczne (te same wiersze pozycji i kroków, te same wywołania ataku, ta sama liczba rozkazów 6). W mieszanej różnią się. Źródło ciosów w trybie move (autonomia jednostek gracza vs kontrataki obrońcy) NIE SPRAWDZONE: brak atrybucji ciosu do źródła. Cel "komputer nie dubluje ruchów gracza" NIE WYKAZANY i usunięty z wniosków.
5. PRZYJMUJĘ i NAPRAWIONE w kodzie. bm-entry.ts zapisuje teraz api.endAlive (stan końcowy bitwy lub stan przy limicie tur); bm-measure.cjs czyta endAlive i używa go jako atkAliveEnd/defAliveEnd, z fallbackiem na stary sposób tylko dla starych plików. Dane z rundy 1 (dowody/*.json) nadal mają stary sposób (początek ostatniej rundy) i są tak opisane w tabeli. Nowy stan końcowy nie został jeszcze zmierzony (patrz BLOKADY).
6. PRZYJMUJĘ. Zakres tur kandydata to 16-31 (lustro 21-31, mieszana 16-27); 31 = limit 30 tur + 1. Krótsza bitwa dla gracza NIE jest dowodem lepszego przebiegu: wynika z tego, że gracz zostaje z 1-2 jednostkami przy wygranej obrony. Wniosek 1 z rundy 1 usunięty w tym brzmieniu.
7. PRZYJMUJĘ. Brak pomiaru AUTO i brak kopii "baza + tylko B5". Pomiar mierzy całą falę B2-B6 i shim=1 na bazie zmienia stronę obrony, więc różnica nie jest efektem samej B5. NIE ZMIERZONO. Kopie pomiarowe /home/user/vb-bmq1-base i /home/user/vb-bmq1-cand nie istnieją już w tej sesji, więc nie wykonano ponownego przebiegu.
8. PRZYJMUJĘ. Poziom maksymalny NIE został ustalony. speedMul = 8 to mnożnik zegara harnessu, nie suwak gry (indeks maksymalny 9 NIE ZMIERZONO - czy wyniki zależą od mnożnika też NIE ZMIERZONO). Trudność AI nie jest ustawiona w bitwie testowej (NIE ZMIERZONO). Wszystkie liczby w tabeli są dla speedMul 8 i domyślnej trudności; NIE są dowodem wyniku na poziomie maksymalnym.

## Stan danych po rundzie 2
- Zmienione: etykiety i kolejność kolumn (bm-analyze.cjs, k4-tabela.md), dodany rozkład obrońcy (min-max), zakres tur, pole endAlive w harnessie.
- Dane źródłowe (JSON w /home/user/vb-bmq1-out/) NIE przeliczone na nowo; liczby w tabeli pochodzą z istniejących plików (cand-shim0.json, base-shim1.json, base-shim0.json) bez zmian.
- Bramka: `node pomiary/bm-analyze.cjs cand-shim0.json base-shim1.json base-shim0.json` wykonana, wynik w dowody/k4-tabela.md. Harness (bm-entry.ts, bm-measure.cjs) NIE uruchomiony po zmianie: brak kopii base/cand i zainstalowanych zależności w tej sesji. tsc nie uruchomiono.

## Co orkiestrator może zdecydować (nie wykonuję sam)
(a) Osobny przebieg z endAlive (wymaga odtworzenia kopii base i cand oraz npm ci --ignore-scripts).
(b) Weryfikacja anomalii "obrońca bez strat na kandydacie" na żywo albo z instrumentacją HP (KANDYDAT-BŁĄD-GRY, bez decyzji właściciela, bo to błąd, nie decyzja).
(c) Pomiar AUTO na tych samych ziarnach i składach.
(d) Kopia "baza + tylko B5" do wyodrębnienia efektu B5.
(e) Sonda źródła ciosów w trybie move.

## Wniosek (w języku gry, po poprawkach)
- Na kandydacie ed46bfefe (24 przebiegi): wygrana obrony 22, wygrana atakującego 0, limit tur 2 (oba w lustrze, po jednym dla move i attack, ziarna 2 i 3 wg surowych danych; szczegóły w tabeli).
- Na bazie obrona nie wygrywa żadnej z 24 bitew (limit tur lub wygrana atakującego), a obrońca traci jednostki.
- Na kandydacie obrońca nie traci jednostek w 24 z 24 przebiegów, czego nie da się wyjaśnić bez HP. To jest najważniejsza do sprawdzenia rzecz: może to być błąd gry, który trzeba zweryfikować, zanim jakikolwiek wniosek o balansie bitwy ręcznej zostanie podjęty.
- Nie wnioskuję o uczciwości komputera ani o przewadze obrony.

## BLOKADY
- Brak HP/obrażeń w harnessie (zarzut 2).
- Brak stanu końcowego w danych (zarzut 5) - wymaga nowego przebiegu.
- Brak kopii "baza + tylko B5" (zarzut 7).
- Brak pomiaru AUTO (zarzut 7).
- Brak przyczyny: obrońca bez strat na kandydacie (zarzut 3).
- Brak atrybucji ciosów w trybie move (zarzut 4).
- Poziom maksymalny nieustalony: suwak prędkości gry (indeks 9) i trudność AI NIE ZMIERZONO (zarzut 8).

## RUNDY
2/5 (runda obrony po zarzutach Evaluatora z rundy 1). Operator HAIKU.

## NASTĘPNY KROK
Orkiestrator: wybrać (a)-(e) wg listy wyżej; anomalia obrońcy (b) ma pierwszeństwo, bo może dotyczyć gry. Nie zakładam tematów ani sesji sam (zakaz z dispatchu).

## DEPLOY/PUSH
NIE WYKONANO. Brak push na main, brak deployu.

---

# RUNDA 3 (Operator, faza obrony po FC r2) — 2026-12-11
STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian w gra/; kandydat ed46bfefe = gra/ identyczne z 87608f2a4)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: rozstrzygnąć anomalię „obrońca bez strat” (błąd gry vs artefakt harnessu) i zmierzyć efekt B5 w bitwie ręcznej.
ZMIANY/COMMIT: brak zmian w kodzie gry i harnessu. Dopisek do K1-harness.md (opis pól HP) i ten raport. Commit tylko tych plików.
TESTY (wszystko z surowych JSON w dowody/r2-*.json; NIE ZMIERZONO tam, gdzie nie uruchomiono):
- Ślad ciosów gracza, ziarno 1, tryb move, kandydat (r2-cand-shim0.json, rekord 0): 39 ciosów gracza, 15 trafień, 3 dmg na trafienie. Jednostka atk0: ciosy tylko w rundach 2 i 3 (obie strony), potem brak ciosów; w rundach 3–7 wykonuje krok po 1 polu w kierunku przeciwnym do rozkazu (q 33→32→31→30→29→28, rozkaz: kolumna 37). Liczba ciosów na jednostkę: cand [2,3,6,10,9,9]; baza move ziarno 1 [11,5,9,10,12,12].
- Porównanie przy TYM SAMYM skrypcie move (oba bez zabić gracza, więc bez ponownego wydawania rozkazów): cand 44,7 ciosów gracza średnio (6 ziaren), baza 83,8. Ciosy komputera: cand 137,3, baza 88,3. Obrażenia na trafienie gracza: cand 3,0, baza 2,9 (≈ bez zmiany) — różnica leży w liczbie ciosów, nie w sile ciosu.
- Rozkaz attack a move na bazie różni się (ziarno 1: 178 vs 59 ciosów; baza attack ma 14 wydanych rozkazów po zabiciach, move 6) — więc harness przekazuje rozkazy i one wpływają na wynik.
- Kontrola AUTO (krok 3): NIE ZMIERZONO w tej rundzie.
- Baza + tylko B5 (ebfb05805 vs ce03de1b3): NIE ZMIERZONO w tej rundzie.
- Poziom maksymalny (krok 5): NIE USTAWIONO (speedMul 8 to mnożnik harnessu; suwak prędkości indeks 9 i trudność AI ×1,05 nieuruchomione). Zasada testowania na maksimum NIE SPEŁNIONA.
- Drugi skład (piechota + łucznicy): NIE ZMIERZONO.

ODPOWIEDZI NA ZARZUTY r2 (FC):
1. (K4 nagłówek) — przyjęte wcześniej, bez zmian.
2. (HP/obrażenia) — PRZYJMUJĘ, ZROBIONE w r2: pola `endHp`, `dmgAtk/dmgDef`, `hitsAtk` w JSON; dopisek w K1-harness.md.
3. (ślad ataków gracza, 2 ziarna) — CZĘŚCIOWO. Ślad zrobiony dla ziarna 1 (move, kandydat, atk0 powyżej). Ziarno 2 NIE prześledzone. Mechanizm NIE ROZSTRZYGNIĘTY w kodzie.
   Hipoteza do sprawdzenia (NIE zweryfikowana przebiegiem): w `_fullMoveRuleActive` (battleScene.ts:9508) warunek „ręczne dowodzenie wyłącza regułę” nie działa, bo `_isUnitDoctrineAuto` (battleScene.ts:18932) zwraca true dla każdej jednostki bez doktryny `manual` (ostatnia linia funkcji, a `_getEffectiveDoctrine` daje `steady` dla jednostki bez grupy). Skutek: jednostki gracza w bitwie ręcznej dostają regułę „po ciosie stój / zmień kąt” (`_continueAfterStrike`, battleScene.ts:9534), co może tłumaczyć odejście atk0 od rozkazu po ciosie. Ten kod jest identyczny w bazie 1a571aee1 i w kandydacie, więc sam w sobie nie jest efektem B5. Do potwierdzenia: test z jednostką gracza bez grupy i z rozkazem move, licznik ruchów po ciosie.
4. (move == attack, brak atrybucji) — CZĘŚCIOWO ODRZUCAM: harness przekazuje rozkazy (baza attack ≠ move, dowód wyżej). Na kandydacie attack i move są identyczne, bo rozkaz „powtórz po zabiciu celu” nigdy się nie uruchamia (0 zabić gracza, pole playerOrders = 6 w obu trybach). To wyjaśnia identyczność liczbowo, ale nie dowodzi, że rozkazy działają na kandydacie w ogóle — PRZYJMUJĘ jako otwarte.
5. (stan końcowy z początku rundy) — PRZYJMUJĘ jako naprawione w r2: tabela K4 bierze `endHp` (stan po bitwie), nie snapshot.
6. (zakres tur) — przyjęte wcześniej.
7. (brak AUTO i baza+tylko B5) — PRZYJMUJĘ, NIE ZROBIONE w r3.
8. (poziom maksymalny) — PRZYJMUJĘ, NIE ZROBIONE w r3.
9. (odłożenie kroków 3–5 na kolejną rundę) — PRZYJMUJĘ. Kroki 3–5 nie zostały wykonane w tej rundzie; to jest błąd Operatora, status BLOCK.

WNIOSEK ROBOCZY (język gry, nie ostateczny): na kandydacie jednostki gracza w bitwie ręcznej zadają ok. połowę liczby ciosów z bazy przy identycznym skrypcie ruchu, a komputer zadaje ok. 55% więcej ciosów. Przy tym samym sile ciosu (3 dmg na trafienie) gracz nie zabija obrońcy. Czy to błąd gry (B5 albo reguła po ciosie działająca na jednostki gracza), czy artefakt, zależy od: (a) potwierdzenia hipotezy _isUnitDoctrineAuto na ziarnie 2 i jednostce bez grupy, (b) kontroli AUTO i izolacji B5. Obecnie: BŁĄD GRY NIE ROZSTRZYGNIĘTY, hipoteza kandydat-błąd-gry z mechanizmem w battleScene.ts:18932/9508.

BLOKADY:
- Kontrola AUTO, izolacja B5, drugi skład, poziom maksymalny (indeks 9 + AI ×1,05), ziarno 2 śladu, potwierdzenie hipotezy — NIE WYKONANO w r3.
- Pomiary wymagają przebiegów Chromium (MAKS. 1 naraz, ~25 min na zestaw). Nie uruchomiono ich w tej rundzie.

RUNDY: 3/5 (Operator HAIKU). FC r2: FAIL.
NASTĘPNY KROK: runda 4 z tym samym ID: (a) test hipotezy _isUnitDoctrineAuto (jednostka gracza, bez grupy, rozkaz move, licznik ruchów po ciosie, ziarna 1–2); (b) kontrola AUTO na obu wersjach; (c) baza + tylko B5 (ebfb05805 vs ce03de1b3); (d) poziom maksymalny (suwak prędkości 9, trudność AI maksymalna) z opisem w K1; (e) drugi skład piechota+łucznicy, 6 ziaren.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Hipoteza z battleScene.ts:18932 dotyczy kodu wspólnego dla bazy i kandydata. Jeśli się potwierdzi, to błąd gry istniejący przed B5 (osobny temat R-WEB-*), a nie tylko skutek B5. Decyzja o temacie należy do orkiestratora.
- Pamięć dysku: root 11 GB wolnego przy 74% zajęcia (df -h /). Kopie vb-manr2-* nie są już potrzebne do odtworzenia danych r2 (JSON w repo).
