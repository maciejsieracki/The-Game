STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: niezalezna ocena kandydata 87608f2a4 (runda 2) wzgledem bazy af68cf665.
ZMIANY-COMMIT: allowlista OK (git diff --name-only af68cf665..87608f2a4: wylacznie runs/<ID>/**, zero zmian w gra/ i testach). Brak oslabionych testow (brak testow w diffie).
TESTY:
- Odtworzono tabele K4: node pomiary/analyze-k4.cjs na dowody/r2-cand-shim0.json + r2-base-shim1.json daje liczby identyczne z dowody/r2-k4-tabela.md (np. cand: 0/6/0, tury 27.2, ciosy gracza 44.7, HP obroncy 172.5; base attack 4/2/0, 29.2, 138.3). Arytmetyka OK.
- Harness HP/obrazenia (bm-entry.ts: wrapper _singleBlow, endHpSnapshot) odczytany: logicznie poprawny, dane endHp sa stanem koncowym.
- tsc / 5 bramek referencyjnych: nie dotyczy (gra/ bez zmian; operator tez nie uruchomil — zgodne z zakresem pomiaru).
- Wlasna mutacja: nie dotyczy (brak testow dowodowych w repo; to pomiar). Zamiast tego sprawdzono, czy wniosek operatora wynika z danych — patrz zarzuty.
ZARZUTY:
1. Krok (2) dispatchu NIEWYKONANY: brak jednoznacznego wniosku BLAD GRY (plik:linia, funkcja) / ARTEFAKT HARNESSU. Raport sam pisze „NIE ROZSTRZYGNIETE” i „NIE ZIDENTYFIKOWANE”; brak sladu kazdego ataku gracza (cel, hitPct, rzut, zasieg, blokada) na 2 ziarnach, choc pole blows w JSON istnieje. To glowne zadanie rundy.
2. Krok (3) kontrola AUTO: NIE WYKONANO (operator sam przyznaje). Bez niej nie da sie ocenic, czy brak strat obroncow to wada trybu recznego.
3. Krok (4) ebfb05805 vs ce03de1b3 (efekt samego B5): NIE WYKONANO. Porownanie kandydat(shim0) vs baza(shim1) miesza B5 z B2–B6 i z roznica shima (K1-harness.md l.26 przyznaje mieszanie czynnikow); wniosek „B5 czyni bitwe trudniejsza” nie jest wiec wyodrebniony.
4. Krok (5) poziom maksymalny: NIE USTAWIONY (speed=8 to mnoznik zegara, nie indeks suwaka 9; trudnosc AI ×1,05 nieustawiona). Narusza stala zasade testowania na maksimum.
5. Skladow tylko jeden (scen = lustro Hastati 6 vs 6); wymagane >=2 (piechota+lucznicy) — drugi sklad nigdy nie zmierzony w r2.
6. Tryby move i attack na kandydacie daja IDENTYCZNE liczby we wszystkich 6 ziarnach (ciosy, HP, rundy) — operator tlumaczy to startem w zasiegu, ale nie wykazal, ze rozkaz gracza w ogole wplywa na przebieg; to moze oznaczac, ze rozkazy gracza nie sa wydawane/nie maja efektu (mozliwy artefakt harnessu) — niezweryfikowane, a przy tym podważa porownanie „ręczna kandydat” vs baza attack.
7. Wniosek roboczy nr 5 („0/6 vs 4/6 zwyciestw gracza, gracz ma trudniej”) porownuje rozne konfiguracje (shim0 vs shim1) i jest wnioskiem w jezyku gry bez uzasadnienia przyczyny; KONCOWY WNIOSEK (krok 6) nie istnieje. Teza „ok. 3x mniej ciosow gracza” nie ma wyjasnienia mechanizmu (ciosy/ture), jedynie hipoteze o regule jednego ciosu (pkt 3 raportu) bez dowodu z kodu.
8. K1-harness.md nie zaktualizowany w r2 (brak opisu rozszerzenia HP/obrazen, bm-run.sh/bm-sweep.sh bez zmian) — dispatch wymaga opisu harnessu w K1.
9. Status operatora BLOCK z powodem „czas/limit przebiegow” — dispatch zakazuje odkladania zakresu na osobna runde; kroki 3–5 odlozone na r3.
ZALETY (nie zarzuty): krok (1) wykonany poprawnie (HP, obrazenia, trafienia osobno od ciosow, stan koncowy, naglowek K4 poprawiony); anomalia „obronca bez strat” rzeczywiscie wyjasniona ilosciowo jako artefakt liczenia zywych (obrazenia dochodza: 55 dmg rozlozone na 6 jednostek, HP konc. 172/228).
BLOKADY: brak infrastrukturalnych po stronie Evaluatora.
RUNDY: 2/5
NASTEPNY KROK: zwrot do Operatora (to samo ID) — kroki 2–6 dispatchu r2.
DEPLOY/PUSH: NIE WYKONANO
