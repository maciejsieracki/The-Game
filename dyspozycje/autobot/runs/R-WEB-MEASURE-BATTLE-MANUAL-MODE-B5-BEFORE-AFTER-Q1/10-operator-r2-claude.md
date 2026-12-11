STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyc, jak B5 zmienia bitwe reczna wzgledem bazy (tury, rozkazy, wynik, straty, brak dublowania ruchow przez komputer); >=6 ziaren, >=2 sklady. Runda 2: odtworzyc anomalie "obronca bez strat" i rozstrzygnac, czy to blad gry czy artefakt harnessu.
ZMIANY/COMMIT: kod gry bez zmian. Zmiany tylko w runs/<ID>/ (harness HP/obrazenia w pomiary/bm-entry.ts i bm-measure.cjs, analyze-k4.cjs, dowody/r2-*). Kopie poza repo: /home/user/vb-manr2-cand (ed46bfefe, gra/ z git archive), /home/user/vb-manr2-base (1a571aee1). Wartosci: patrz commit tej rundy (SHA w polu sha odpowiedzi orkiestratora).
TESTY:
- Harness HP/obrazenia (krok 1): DZIALA. Cios = jedno wywolanie _singleBlow; trafienie = dmg>0, chybienie = dmg 0. Rejestrowane: ciosy, trafienia, obrazenia, zabici po obu stronach, HP i stan kazdej jednostki na koncu bitwy (endHp, bez snapshotu poczatku rundy). Wynik: cand shim0 (6 ziaren, move; 6 ziaren attack — identyczne), base shim1 (6 ziaren x 2 tryby). Surowe JSON: dowody/r2-cand-shim0.json, dowody/r2-base-shim1.json. Tabela: dowody/r2-k4-tabela.md (liczby z analyze-k4.cjs na surowych rekordach).
- Naglowek K4 poprawiony (wygrana atakujacego / obroncy / limit) i zgodny z kodem analizy.
- Pageerror: 0 w przebiegach r2 (pole errors pusta we wszystkich rekordach).
- Kontrola AUTO (krok 3): NIE ZMIERZONO (nie wykonano w tej rundzie).
- Kopia baza + tylko B5 (krok 4, ebfb05805 vs ce03de1b3): NIE ZMIERZONO.
- Poziom maksymalny (krok 5): NIE ZMIERZONO jako suwak gry. Pomiar uzywa speed=8 (mnoznik zegara harnessu, nie indeks suwaka 9) i trudnosci AI domyslnej. Maksimum nie zostalo ustawione; zasada testowania na maksimum NIE SPELNIONA.
- Tsc / bramki referencyjne: NIE URUCHOMIONO (gra/ bez zmian).

WYNIKI (kandydat ed46bfefe, shim=0, lustro Hastati 6 vs Hastati 6, cap 40, ziarna 1-6; baza 1a571aee1, shim=1, te same skladow i ziarna):

| wersja | tryb | wygrana atak/obr/limit | tury sr. | ciosy gracza | trafienia gracza | obrazenia gracza | zabici przez gracza | ciosy komputera | trafienia komputera | obrazenia komputera | zabici przez komputer | HP obroncy koniec (sr., max 228) | zywi atak/obr koniec |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| kandydat | move | 0/6/0 | 27.2 | 44.7 | 18.5 | 55.5 | 0.0 | 137.3 | 55.2 | 221.5 | 5.0 | 172.5 | 0.0 / 6.0 |
| kandydat | attack | 0/6/0 | 27.2 | 44.7 | 18.5 | 55.5 | 0.0 | 137.3 | 55.2 | 221.5 | 5.0 | 172.5 | 0.0 / 6.0 |
| baza (shim1) | move | 0/6/0 | 35.5 | 83.8 | 33.5 | 96.0 | 0.0 | 88.3 | 35.8 | 121.5 | 0.0 | 132.0 | 0.0 / 4.7 |
| baza (shim1) | attack | 4/2/0 | 29.2 | 138.3 | 55.3 | 189.0 | 3.7 | 86.7 | 34.8 | 104.7 | 0.0 | 45.3 | 3.5 / 2.0 |

WNIOSEK ROBOCZY (bez rozstrzygniecia BLAD GRY vs ARTEFAKT do czasu kontroli AUTO i sladu kodu):
1. Anomalia "obronca bez strat" NIE jest artefaktem liczenia zywych. Harness z HP pokazuje, ze obrażenia docieraja: na kandydacie gracz zadaje 55,5 obrazen, komputer 221,5, a obronca konczy z 172 z 228 HP. Wynik "0 zabitych obroncow" wynika z tego, ze 55 obrazen rozklada sie na 6 jednostek po ~38 HP.
2. Przyczyna ilosciowa: na kandydacie jednostki gracza wykonuja srednio 44,7 ciosow na bitwe, baza w trybie attack 138,3 (ok. 3x wiecej). Komputer na kandydacie zadaje 137 ciosow, o ~50% wiecej niz baza. Jednostki gracza gina zanim zadadza 13 trafien potrzebnych na zabicie obroncy (kandydat: 5 z 6 jednostek gracza ginie, 0 obroncow).
3. Sladu z bledem gry: w sekwencji ciosow (ziarno 1, tryb attack) jednostka gracza po trafieniu/chybieniu znika z ciosow na 1–3 rundy, co zgadza sie z regula jednego ciosu na ture i ruchu po ciosie (BATTLEREG/FULLMOVE, _fullMoveRuleActive, _continueAfterStrike). Czy to zamierzone dla gracza, czy regresja B-serii, NIE ROZSTRZYGNIETE tym pomiarem.
4. Tryby move i attack daja na kandydacie identyczne wyniki (te same liczby ciosow i HP) dla wszystkich 6 ziaren, bo jednostki zaczynaja w zasiegu uderzenia. Rozkaz marszu nie zmienia przebiegu.
5. Kierunek dla gry (jezyk gry): na kandydacie reczna bitwa lustrzana jest dla gracza wyraznie trudniejsza niz w bazie (0/6 zwyciestw gracza wobec 4/6 w bazie przy atakach). Komputer gra wiecej ciosow, gracz mniej. To jest pomiar tej konkretnej bitwy, nie dowod na uczciwosc komputera w ogole.

BLOKADY:
- Kontrola AUTO (ta sama bitwa w AUTO na obu wersjach) — NIE WYKONANO w tej rundzie.
- Rozdzielenie efektu B5 od reszty B2–B6 (ebfb05805 vs ce03de1b3) — NIE WYKONANO.
- Poziom maksymalny jako suwak gry (indeks 9) i trudnosc AI — NIE USTAWIONO.
- Zrodlo mechanizmu (plik:linia) dla skrocenia zycia jednostek gracza — NIE ZIDENTYFIKOWANE; wymaga prześledzenia _performPlayerOrder / _continueAfterStrike na kandydacie w osobnej rundzie.
- Sesja nie dokonczyla pelnego zakresu rundy 2 (krok 2 czesciowo, kroki 3–5 nie). Zgodnie z dispatchem nie odkladam zakresu na osobna runde bez powodu: blokada to czas/limit przebiegow w tej sesji (kazdy przebieg 6 ziaren x 2 tryby ~25 min).

RUNDY: 2/5 (Operator HAIKU). Poprzednia runda r1: FC FAIL (50-final-control-claude.md).
NASTEPNY KROK: runda 3 z tym samym ID: (a) prześledzic ciosy jednostek gracza na kandydacie (ziarno 1, attack): dlaczego jednostka gracza przestaje bic po 1–3 rundach — dane z dowody/r2-cand-shim0.json (pole blows, side=atk); (b) kontrola AUTO na obu wersjach tego samego ustawienia; (c) baza + tylko B5 (ebfb05805 vs ce03de1b3); (d) poziom maksymalny ustawic w harnessie wg suwaka predkosci (indeks 9) i trudnosci AI maksymalnej.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Kopie vb-manr2-cand i vb-manr2-base usuniete po pomiarze (kolejna runda odtwarza je z git archive). Logi i JSON w dowody/r2-*.
- Wzmianka: Chromium uruchomiony tylko jeden naraz; harness dziala z /usr/bin/google-chrome bez zmian w repo.
