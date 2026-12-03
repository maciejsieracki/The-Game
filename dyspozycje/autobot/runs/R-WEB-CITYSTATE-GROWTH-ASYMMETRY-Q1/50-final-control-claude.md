# R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 — Final Control (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (analiza JSON i kodu; kandydat nie zmienia gra/src, gra/data, gra/tools)
TEMAT: R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1
GOAL: rozstrzygnąć przyczynę różnic wzrostu miast-państw przy graczu-Egipcjaninie vs Grekach.
ZMIANY/COMMIT: kandydat ce60e29c127b16f344eb55888ba75b2fded99470 (baza 4aadd3f019be81610f315391e6a8477006969167). Ten raport: runs/R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1/50-final-control-claude.md.

## Weryfikacja formalna
- `git merge-base --is-ancestor 4aadd3f01 ce60e29c1`: OK (kandydat potomkiem bazy).
- `git diff --stat 4aadd3f01..ce60e29c1`: 4 pliki, 741 wstawień, 0 usunięć; wyłącznie runs/R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1/ (10-operator-claude.md, 30-obrona-claude.md, evidence/analiza-tabel-tura.py, evidence/tabela-tura-po-turze.md). Allowlista zachowana; brak zmian w gra/, WERSJE.md, gra-robocza/, rust-port/.
- Bramki kodu (tsc, 5 bramek referencyjnych, testy tematu): NIE URUCHOMIONE — diff dokumentacyjny, kod identyczny z bazą, w worktree brak gra/node_modules, a uruchomienie nie zmieniłoby wyniku. NIE_ZMIERZONO (świadomie, z powodu zerowej zmiany kodu).

## Weryfikacja merytoryczna (własna, z surowych danych)
- JSON (R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1/evidence/run-{egipt,grecy}-4242.json) odczytany osobno: egipt T10 3+2+3, T20 6+6+6, T30 6+6+10 (Teby/Heliopolis/Abydos, ownerId 9-11, pozycje (58,30),(58,35),(63,35)); grecy T10 3+2+2, T20 5+5+5, T30 5+5+6 (Sparta/Korynt/Teby, te same pozycje). Tabela Operatora dla seeda 4242 zgodna co do liczby.
- Ustawienia z JSON: gameDifficulty hard, csDifficulty hard, ration 6, pracaPercent 100, wzrostLudnosciPace wysoki, kosztJednostekPace niski. Główne runy NIE są na maksimum (kosztJednostekPace niski; brak barbarzyńców/kultury w settings); maksimum (civTypesCount 14, trudne, wysoki koszt) mają tylko 2 runy po 20 tur, seed 4242. Obrona to uczciwie przyznała.
- Kod na kandydacie: main.ts:12020 (`rivalCivId = isSecondFounder ? ... : _menuCivId`), :12090 (`aiOwnerCivMap.set(ownerId, rivalCivId)`), :44217 (`for (const [oid, civ] of aiOwnerCivMap) ownerCivMap.set(oid, civ)`), :45962 (`ownerCivByOwnerId: ownerCivMap`) — cytaty zgodne. :21353 to mapa gracza (poprawione przez obronę). :12094 `civAiProfilMapy(...)` istnieje.
- Dane: population-growth-civ-bonuses.json egipt [2,3,4], grecy [1,2,3]; civ-matrix.json lud_limit_populacji egipt 2 / grecy 1 (blok egipt od l. 1175, grecy od l. 670); cityPopulationCap (economy.ts) = próg budowli + delta macierzy (-1..2), spichlerzProgLudnosci 8, akweduktProgLudnosci 5 — zgodne z opisem obrony.

## Ocena zarzutów Evaluatora (po odpowiedziach obrony)
1. Limit +1 nie tłumaczy +4/+5; era-bonus vs limit jako hipoteza: ZARZUT SŁUSZNY, obrona przyjęła i cofnęła wniosek "ten sam mechanizm". Pop 10 = Spichlerz (8) + 2 pozostaje hipotezą (budowle CS nie są w dumpie). ODDAL (uwaga): udział składowych NIE_ZMIERZONO.
2. Brak odczytu civ właściciela CS: ZARZUT SŁUSZNY. Obrona uzupełniła dowodem kodowym (12020/12090), nie odczytem w grze. Przypisanie jest jednoznaczne w kodzie, więc dla ustalenia mechanizmu wystarcza; w grze NIE_ZMIERZONO. ODDAL.
3. Brak tabeli tura po turze: ZAŁATWIONE przez obronę (evidence/tabela-tura-po-turze.md, skrypt odtwarzalny). Pola z dispatchu nieobecne w dumpie (wiek, pola w zasięgu, budowle, szczęście) NIE_ZMIERZONO — ODDAL.
4. (b) pola/teren: ZARZUT SŁUSZNY; obrona cofnęła "wykluczone" na NIE_ZMIERZONO. Zamknięte uczciwie.
5. (d) losowość / 3 powtórzenia RNG: ZARZUT SŁUSZNY; niewykonane, "mała" cofnięta na NIE_ZMIERZONO, nieweryfikowalne odwołanie do poprzedniego FC usunięte. ODDAL.
6. Poziom pomiarów: ZARZUT SŁUSZNY; obrona podała realne ustawienia i przyznała, że główne runy nie są maksimum, a max to tylko seed 4242 / 20 tur. Wynik max (T20 egipt 18 vs grecy 16, +2) jest jedynym pomiarem na maksimum — kierunek zgodny, skala mniejsza niż w runach głównych (+6/+7). Seed 1337 na maksimum NIE_ZMIERZONO. ODDAL.
7. Cytat kodu: ZAŁATWIONE (poprawione, zweryfikowane powyżej).
8. Brak własnego Chromium: kryterium binarne dopuszcza analizę JSON; zarzut częściowo słuszny (brak świeżego dowodu), ale bez wpływu na ustalenie mechanizmu. ODDAL.

Żaden zarzut nie wymaga naprawy kodu ani zmiany tego, co raport faktycznie twierdzi po obronie: wnioski są teraz zgodne z danymi i oznaczone NIE_ZMIERZONO tam, gdzie nie zmierzono.

## Rozstrzygnięcie tematu (stan po obronie, uczciwie)
- POTWIERDZONE kodem: miasta-państwa "tego samego typu" dostają cywilizację gracza (aiOwnerCivMap) i wzrost/limit populacji czytają premie tej cywilizacji (egipt: premia epokowa +1 pkt/turę i limit populacji +1 względem grecy). Zależność od cywilizacji gracza JEST realna i jest kandydatem balansu / decyzją właściciela (nie naprawiano).
- POTWIERDZONE liczbowo: różnica sum CS w runach głównych seed 4242 T30 22 vs 16, seed 1337 22 vs 15; na maksimum T20 18 vs 16 (seed 4242).
- NIEROZSTRZYGNIĘTE (NIE_ZMIERZONO): udział składowych (era / limit / Spichlerz / żywność-pola), budowle CS, pola w zasięgu, cywilizacja CS odczytana w grze, rozrzut RNG, maksimum seed 1337 i 30 tur. Plateau P1 (6 vs 5) w runach głównych NIE jest limitem (sufit 7/6 nieosiągnięty).

## BLOKADY
Brak blokad procesowych/infrastrukturalnych. Merytorycznie otwarte: patrz lista NIEROZSTRZYGNIĘTE.

## RUNDY
1/5 (FC po Operatorze, Evaluatorze, Obronie). Werdykt FC: PASS-WITH-NOTES.

## NASTĘPNY KROK
Integracja dokumentacyjna po decyzji orkiestratora (4 pliki w runs/, bez deployu — brak zmian gry). Orkiestrator decyduje: (A) runda 2 z hakiem odczytu (cywilizacja CS, rozbicie składowych wzrostu, budowle CS, pola, maksimum seed 1337, 3 powtórzenia RNG) albo (B) od razu pytanie ABC do właściciela o dziedziczenie premii wzrostu przez miasta-państwa — pytanie redaguje orkiestrator wg ZASAD ABC (język skutków dla gry; bez nazw plików).

## UWAGI-DLA-ORKIESTRATORA
- Kandydat poza zakresem: profil AI CS zależny od cywilizacji (main.ts:12094, civ-ai-data.ts:64) może wpływać na budowę Spichlerza — niezbadane.
- Dwie ścieżki rivalCivId przy isSecondFounder (main.ts:12020) — niezbadane.
- Nie dotykano gra/; bramki kodu nie uruchamiano (brak node_modules, brak zmian kodu).

DEPLOY/PUSH: NIE WYKONANO
