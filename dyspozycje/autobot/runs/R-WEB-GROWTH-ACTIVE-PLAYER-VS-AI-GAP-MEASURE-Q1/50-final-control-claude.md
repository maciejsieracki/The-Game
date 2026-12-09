STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: zmierzyć lukę wzrostu miast gracz–AI dla gracza AKTYWNEGO przy tej samej wielkości miasta i podać, ile luki zostaje po odjęciu zamierzonych przewag AI i pasywności.
ZMIANY/COMMIT: kandydat 406a20fc1; baza 3c9f209c8c69dcc83c1c9e6a99e970c7e5035b6d jest przodkiem (merge-base --is-ancestor: tak). git diff --name-only 3c9f209c8..406a20fc1 = 28 plików, WSZYSTKIE pod dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/ (raporty 10 i 30, pomiary-r3/: setup, tabele .md, narzędzia, surowe .json.gz). Zero zmian w gra/. Allowlista zachowana.
TESTY (własne, na 406a20fc1, w gra/ po npm ci):
- npx tsc --noEmit: 0 błędów
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (zgodne z punktami odniesienia R-PROC-AUTOBOT §6)
- Przeliczenie analyze3.py na surowych danych z repo: B +12,93 (144/16053), N +5,74 (186/3897), C (3 ziarna pełna lista, bez 4242) +7,78, C = 3 ziarna pełne + 4242 lean: +8,25 (358/15907), rozstęp ziaren +7,13…+9,57, pop 5+ +9,05 (n 36) — zgodne z nagłówkiem raportu co do setnych.
- okresy-T16-T17.md przeczytany: C +4,37/+9,36, racja −0,46/+1,78; N −2,93/+7,25; zgodne z raportem.
- Arytmetyka obrony: 2,63×1,5=3,95 (84% z 4,68; 31% z 12,93); 1,13×1,5=1,70 — poprawna.
OCENA ZARZUTÓW (po odpowiedziach obrony):
1 (kultura/religia 0,097 pp/pkt) — ODDAL: tekst raportu oznacza wartość jako oszacowanie GÓRNE, niezgodne ze składnikiem szczęścia (+1,31), „18%” opisane jako udział całej luki. Poprawione, brak przypisania jako wyniku.
2 (P1 mianownik) — ODDAL: poprawne mianowniki (84% zamknięcia B→C, 31% luki B), jawne NIE ZMIERZONO udziału samego zapasu.
3 (P3 przypisanie) — ODDAL: sformułowane jako wyjaśnienie konkurencyjne nierozdzielone; skok racji występuje także w B i N.
4 (etykieta „Pozostała luka”) — ODDAL: rozróżnione T5–T40 (+1,70 po tempie) i T17–T40 (+1,78 przed tempem).
5 (fazy, niezależność par) — ODDAL: dodany podział na fazy (C/B 55% i 61%), zastrzeżenie o efektywnym n; liczby fazowe sprawdzone.
6 (niejednorodność serii C) — ODDAL: zastrzeżenie przy nagłówku. Uwaga: sama lista pełna (3 ziarna) daje +7,78 (ok. 60% B), więc „ok. 64%” to wartość z serii mieszanej; wniosek jakościowy bez zmian.
7 (odstępstwa od maksimum: koszt jednostek normalny itd.) — ODDAL: odstępstwa opisane z powodem (harness nie kończy tury przy koszcie „wysoki”), kierunek wpływu NIE ZMIERZONO, wynik warunkowy.
Żaden zarzut nie wymaga NAPRAW (FAIL): brak błędu w danych i arytmetyce; braki jawnie oznaczone jako NIE ZMIERZONO.
BLOKADY: brak technicznych.
NOTATKI (PASS-WITH-NOTES):
- „ok. 64%” to wynik serii mieszanej (4242 na liście lean); wniosek nie jest izolacją czynników (zapas, kultura AI, darmowe wojsko AI nie rozdzielone).
- NIE ZMIERZONO: koszt jednostek „wysoki”; seria C na pełnej liście z czwartym ziarnem; izolowane efekty czynników; N dla ziaren 42/4242.
- Surowe dane i narzędzia w repo (ok. 3 MB gz); kopia gra/ i dist poza repo do usunięcia przez orkiestratora.
RUNDY: Final Control runda 1 (po 3 rundach operatora/obrony), limit 5
NASTĘPNY KROK: integracja orkiestratora (dokumentacja/pomiar, bez deployu gry); pytania P1–P3 do turnieju C-018 z zastrzeżeniami powyżej.
UWAGI-DLA-ORKIESTRATORA: pytania P1–P3 formułować jako górne oszacowania / wyjaśnienia konkurencyjne, bez przypisań procentowych.
DEPLOY/PUSH: NIE WYKONANO
