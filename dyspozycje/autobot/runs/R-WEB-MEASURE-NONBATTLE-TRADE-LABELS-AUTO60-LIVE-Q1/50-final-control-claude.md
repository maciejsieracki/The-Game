# R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1 — Final Control (runda 4/5)

STATUS: FAIL (pomiar niekompletny; zadanie wraca do Operatora w zwężonym zakresie, patrz NASTĘPNY KROK)
DOMAIN: GAME (pomiar; gra/ nietknięta)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: baza 12af28608 vs kandydat gry 26724737a: AUTO 60 tur (handel, sojusze, wojny) + etykiety live (P2) + zapis/wczytanie z rudą żelaza (P3), na maksimum ustawień.
ZMIANY/COMMIT: oceniany d0afa9def15f1cbe1585925f2ff046bf0251d015 (potomek 9184d153c; baza gałęzi f9d97307d = origin/main). Dwa commity pomiarowe dotykają wyłącznie runs/<ID>/** (13 plików, +4083). git diff f9d97307d..d0afa9def dla gra/, gra-robocza/, docs/ jest PUSTY: gra/ nietknięta, allowlista zachowana.
UWAGA SHA: kandydat gry 26724737a NIE jest przodkiem d0afa9def (merge-base --is-ancestor = kod 1). Commit pomiarowy to osobna linia; kod kandydata jest tylko w bundlu /home/user/vb-cand. Bramki tsc i 5 referencyjnych oraz testy tematu: NIE URUCHOMIONO (zero zmian kodu gry względem main).

## Ocena zarzutów

1. P2 (render live) niewykonany: POTWIERDZONE (brak PNG, raport: NIE ZMIERZONO). Główny cel tematu. FAIL.
2. P3 (zapis→wczytanie z rudą żelaza) niewykonany: POTWIERDZONE.
3. Brak liczników handlu i umów: POTWIERDZONE (summary.json: aiOffersRejectAttempts=0, brak tabeli handlu). Hak w gra/ zakazany w temacie, więc to osobny temat. Nagłówek operatora PASS-WITH-NOTES jest zawyżony.
4. Ustawienia nie na maksimum: POTWIERDZONE z surowych plików: oba summary.json mają diplomacyWarLevel="latwa" (mimo --diplo trudna) i mapSizeArg="Standardowy". Przyczynę podaną przez obronę (hook startGame ignoruje te pola) przyjmuję, ale pomiar nie spełnia zasady testowania na maksimum. Trudność AI hard i koszt jednostek wysoki potwierdzone.
5. Jedno ziarno (4242), jedna próba, brak mediany tury: POTWIERDZONE (wallSec 392 vs 353 s to pojedyncza próba, bez wniosku).
6. Weryfikacja bundli: twierdzenie operatora o niewykonalności nietrafne wg obrony (vb-base „Wybrzeże lub morze”, vb-cand „Płytkie morze lub morze”); sam bundli nie sprawdzałem (katalogi spoza repo): NIE ZWERYFIKOWANO przeze mnie. Skrypty: bash -n 2/2 OK, node --check analiza.cjs OK.
7. SHA: w obronie rozdzielone, w raporcie operatora nadal mylące.

## Co jest wiarygodne

P1, ziarno 4242, 60 tur, mapa Standardowy, dyplomacja łatwa (nie trudna): baza i kandydat dały identyczną analizę (JSON różni się tylko nazwą katalogu): wojny AI↔AI 3 start / max 2, t40: 2, t60: 1; wojny z graczem 1/1; sojusz AI↔AI 1 (para 4-7, t56); wojna epoki 1. Wniosek wąski: brak różnicy w sojuszach i wojnach dla tej konfiguracji. To NIE jest werdykt „bez regresji” dla handlu ani etykiet.

TESTY: własne: is-ancestor (kod 1), diff gra/docs puste, bash -n 2/2 OK, node --check OK, porównanie summary/analiza baza vs kandydat; tsc i bramki NIE URUCHOMIONO.
BLOKADY: P2, P3, liczniki handlu/umów, ziarno 7, maksimum (dyplomacja trudna, mapa Duży, suwak Pracy 100%) wymagają haka w gra/ lub osobnego harnessu live.
RUNDY: 4/5
NASTĘPNY KROK: Operator, runda 5 (ostatnia), zakres zwężony i wykonalny bez gra/: (a) P2 krótkim skryptem Playwright na bundlu kandydata: lista ofert Sól/Koń/Żelazo ×N (także ×0), Ruda miedzi i Ruda żelaza jako osobne pozycje, etykieta „Ruda żelaza”, „Polarny”, ≤2 PNG; (b) P3 zapis→wczytanie z ofertą rudy żelaza; (c) P1 opisać jako tylko 4242/łatwa/Standardowy. Liczniki handlu i maksimum ustawień: osobny temat z hakiem w gra/ (decyzja orkiestratora). Brak P2/P3 w rundzie 5 = LIMIT-5-EXCEEDED z DECISION_REQUIRED.
DEPLOY/PUSH: NIE WYKONANO
